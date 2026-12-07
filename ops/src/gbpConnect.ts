/* „Mit Google verbinden" (12/2026): Der Kunde verbindet NACH der Bestellung im Kunden-Dashboard sein Google-Konto.
 * RapidRemove wird dann per Google Business Profile API automatisch Inhaber und Hauptinhaber des bestellten Profils.
 * Der bisherige Weg (Anfrage über Google → Kunde klickt in der Google-Mail „Antworten" → Inhaberschaft übertragen) bleibt als Fallback.
 *
 *   POST /cust/gbp/start   { token, orderId, ret }   → { url }: Google-Anmeldung (Scope business.manage, OHNE Refresh-Token)
 *   GET  /gbp/callback     ?code&state               → Profil suchen → einladen → annehmen → übertragen → Kunden-Token widerrufen → zurück ins Dashboard
 *   POST /cust/gbp/cands   { token, sid }            → Profil nicht eindeutig gefunden: Auswahlliste (nur Name + Adresse)
 *   POST /cust/gbp/pick    { token, sid, location }  → Kunde hat das richtige Profil gewählt → wie oben
 *   GET  /admin/gbp/auth   ?token=ADMIN_TOKEN        → einmalig: office@simplesolution.at verbinden (Refresh-Token verschlüsselt in der DB)
 *   GET  /admin/gbp/status ?token=ADMIN_TOKEN        → ist alles eingerichtet?
 *
 *   POST /admin/gbp/info   { token }                 → Schalter + Einrichtungsstand (Admin → Einstellungen)
 *   POST /admin/gbp/toggle { token, on }             → Hauptschalter an/aus
 *
 * Env: GBP_CLIENT_ID, GBP_CLIENT_SECRET (OAuth-Client Typ „Webanwendung"), GBP_TARGET_ACCOUNT (accounts/… = Standortgruppe, in die übertragen wird;
 *      07.12.2026: „Kunden 2"). Ein/aus über den Admin-Schalter (gbpFlag.ts). Redirect-URI bei Google: {OPS_PUBLIC_URL}/gbp/callback
 *
 * Datenschutz: Der Kunden-Token lebt nur für diesen einen Ablauf (max. 15 Min., AES-verschlüsselt), wird danach bei Google widerrufen und gelöscht.
 * Gespeichert wird am Auftrag nur das Ergebnis (Profil-ID, Name, Status). Gelöscht wird NICHTS automatisch – die Löschung macht weiter das Team. */
import type { FastifyInstance } from "fastify";
import crypto from "node:crypto";
import { pool, setOrderRawField, insertEvent } from "./db";
import { customerSessionInfo } from "./customers";
import { notifyTeam } from "./notify";
import { encPwScoped, decPwScoped } from "./pwCrypt";
import { isTestEmail } from "./testAccounts";
import { DASH_URL, isDashReturnUrl } from "./dashUrl";
import { gbpConfigured, gbpEnabledFor, gbpSwitch, setGbpSwitch, GBP_SERVICES } from "./gbpFlag";

const SCOPE = "https://www.googleapis.com/auth/business.manage";
const AM = "https://mybusinessaccountmanagement.googleapis.com/v1";
const BI = "https://mybusinessbusinessinformation.googleapis.com/v1";
const TTL_MIN = 15;
const SITE_URL = (process.env.SITE_URL || "https://www.rapid-remove.com").replace(/\/+$/, "");
const OPS_PUBLIC = () => (process.env.OPS_PUBLIC_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? "https://" + process.env.RAILWAY_PUBLIC_DOMAIN : "")).replace(/\/+$/, "");
const REDIRECT = () => OPS_PUBLIC() + "/gbp/callback";
const TARGET = () => String(process.env.GBP_TARGET_ACCOUNT || "").trim();
const clip = (v: unknown, n: number) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
const ADMIN_MSG = (m: string) => `<!doctype html><meta charset="utf-8"><p style="font:16px system-ui;padding:24px">${m.replace(/[<>&]/g, "")}</p>`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/* ---------- Tabellen ---------- */
let ready: Promise<void> | null = null;
function ensure(): Promise<void> {
  if (!pool) return Promise.resolve();
  if (!ready) ready = (async () => {
    await pool!.query(`CREATE TABLE IF NOT EXISTS gbp_sessions (
      sid text PRIMARY KEY, kind text NOT NULL, order_id text, email text, ret text, tok_enc text, cands jsonb,
      status text NOT NULL DEFAULT 'started', created_at timestamptz NOT NULL DEFAULT now(), used_at timestamptz)`);
    await pool!.query(`CREATE TABLE IF NOT EXISTS gbp_settings (key text PRIMARY KEY, val text, updated_at timestamptz NOT NULL DEFAULT now())`);
    // Abgelaufene Abläufe: Token-Reste löschen (Datensparsamkeit).
    await pool!.query(`UPDATE gbp_sessions SET tok_enc=NULL, cands=NULL WHERE created_at < now() - interval '${TTL_MIN} minutes' AND (tok_enc IS NOT NULL OR cands IS NOT NULL)`);
  })().catch((e) => { ready = null; throw e; });
  return ready;
}

/* ---------- Google OAuth ---------- */
function authUrl(state: string, offline: boolean, hint?: string): string {
  const p = new URLSearchParams({
    client_id: String(process.env.GBP_CLIENT_ID || ""), redirect_uri: REDIRECT(), response_type: "code", scope: SCOPE, state,
    access_type: offline ? "offline" : "online", prompt: offline ? "consent select_account" : "select_account", include_granted_scopes: "false",
  });
  if (hint) p.set("login_hint", hint);
  return "https://accounts.google.com/o/oauth2/v2/auth?" + p.toString();
}
async function tokenCall(body: Record<string, string>): Promise<{ access_token?: string; refresh_token?: string; error?: string; error_description?: string }> {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: String(process.env.GBP_CLIENT_ID || ""), client_secret: String(process.env.GBP_CLIENT_SECRET || ""), ...body }).toString(),
  });
  return (await r.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; error?: string };
}
async function revoke(tok: string): Promise<void> {
  await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: tok }).toString() }).catch(() => {});
}

/** Eigenes Konto (office@…): Access-Token aus dem gespeicherten Refresh-Token, ~50 Min. gecacht. */
let ours: { tok: string; exp: number } | null = null;
async function ourToken(): Promise<string | null> {
  if (ours && ours.exp > Date.now()) return ours.tok;
  await ensure();
  const row = pool ? (await pool.query(`SELECT val FROM gbp_settings WHERE key='refresh'`).catch(() => ({ rows: [] }))).rows[0] : null;
  const rt = decPwScoped("gbp", row?.val);
  if (!rt) return null;
  const t = await tokenCall({ grant_type: "refresh_token", refresh_token: rt });
  if (!t.access_token) return null;
  ours = { tok: t.access_token, exp: Date.now() + 50 * 60_000 };
  return ours.tok;
}

/* ---------- Business Profile API ---------- */
type GRes = { ok: boolean; status: number; j: Record<string, unknown> };
async function g(method: "GET" | "POST", url: string, tok: string, body?: unknown): Promise<GRes> {
  try {
    const r = await fetch(url, { method, headers: { Authorization: "Bearer " + tok, ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: r.ok, status: r.status, j };
  } catch (e) { return { ok: false, status: 0, j: { error: { message: String((e as Error)?.message || e) } } }; }
}
const gErr = (r: GRes) => { const e = r.j.error as { status?: string; message?: string } | undefined; return `${r.status} ${e?.status || ""} ${clip(e?.message, 200)}`.trim(); };

type Cand = { location: string; title: string; addr: string; placeId: string };
const addrOf = (a: Record<string, unknown> | undefined) => (a ? [...((a.addressLines as string[]) || []), [a.postalCode, a.locality].filter(Boolean).join(" ")].filter(Boolean).join(", ") : "");

/** Alle Profile, die der Kunde mit diesem Google-Konto verwaltet (gedeckelt, Agenturkonten können riesig sein). */
async function custLocations(tok: string): Promise<{ cands: Cand[]; err?: string }> {
  const cands: Cand[] = [];
  let pt = "", accs: string[] = [];
  for (let i = 0; i < 5; i++) {
    const r = await g("GET", `${AM}/accounts?pageSize=20${pt ? "&pageToken=" + encodeURIComponent(pt) : ""}`, tok);
    if (!r.ok) return { cands, err: "accounts " + gErr(r) };
    accs = accs.concat(((r.j.accounts as { name: string }[]) || []).map((a) => a.name));
    pt = String(r.j.nextPageToken || ""); if (!pt) break;
  }
  for (const acc of accs.slice(0, 40)) {
    let lp = "";
    for (let i = 0; i < 5 && cands.length < 500; i++) {
      const r = await g("GET", `${BI}/${acc}/locations?readMask=name,title,storefrontAddress,metadata&pageSize=100${lp ? "&pageToken=" + encodeURIComponent(lp) : ""}`, tok);
      if (!r.ok) break;
      for (const l of (r.j.locations as Record<string, unknown>[]) || []) {
        const loc = String(l.name || "");
        if (!/^locations\/\d+$/.test(loc) || cands.some((c) => c.location === loc)) continue;
        cands.push({ location: loc, title: clip(l.title, 200), addr: clip(addrOf(l.storefrontAddress as Record<string, unknown>), 200), placeId: String((l.metadata as { placeId?: string } | undefined)?.placeId || "") });
      }
      lp = String(r.j.nextPageToken || ""); if (!lp) break;
    }
  }
  return { cands };
}

type Outcome = { status: "primary" | "owner" | "not_owner" | "error"; steps: string[]; reason?: string };

/** Einladen (Kunden-Token) → annehmen (eigenes Konto) → übertragen → prüfen. Ändert sonst nichts am Profil. */
async function takeOver(custTok: string, c: Cand): Promise<Outcome> {
  const target = TARGET(), steps: string[] = [];
  const mine = await ourToken();
  if (!mine) return { status: "error", steps, reason: "RapidRemove-Konto nicht verbunden (/admin/gbp/auth)" };
  // 1) Standortgruppe als Inhaber einladen – nur ein Inhaber des Profils darf das.
  const inv = await g("POST", `${AM}/${c.location}/admins`, custTok, { account: target, role: "OWNER" });
  if (inv.ok) steps.push("Einladung als Inhaber verschickt");
  else if (inv.status === 409 || /ALREADY_EXISTS/.test(gErr(inv))) steps.push("War schon eingeladen/Admin");
  else if (inv.status === 403 || inv.status === 400 || inv.status === 404) return { status: "not_owner", steps, reason: "Einladen abgelehnt: " + gErr(inv) };
  else return { status: "error", steps, reason: "Einladen: " + gErr(inv) };
  // 2) Einladung mit dem eigenen Konto annehmen (kann ein paar Sekunden dauern, bis sie sichtbar ist).
  let accepted = false;
  for (let i = 0; i < 4 && !accepted; i++) {
    if (i) await sleep(1500);
    const li = await g("GET", `${AM}/${target}/invitations`, mine);
    if (!li.ok) { steps.push("Einladungen lesen: " + gErr(li)); continue; }
    const hit = ((li.j.invitations as Record<string, unknown>[]) || []).find((x) => {
      const t = (x.targetLocation || {}) as { placeId?: string; locationName?: string };
      return (c.placeId && t.placeId === c.placeId) || (!!t.locationName && t.locationName === c.title);
    });
    if (!hit) continue;
    const ac = await g("POST", `${AM}/${hit.name}:accept`, mine, {});
    if (ac.ok) { accepted = true; steps.push("Einladung angenommen"); } else steps.push("Annehmen: " + gErr(ac));
  }
  const roleNow = async (): Promise<string> => {
    const ad = await g("GET", `${AM}/${c.location}/admins`, mine);
    const me = ((ad.j.admins as { account?: string; role?: string; pendingInvitation?: boolean }[]) || []).find((a) => a.account === target);
    return me && !me.pendingInvitation ? String(me.role || "") : "";
  };
  let role = await roleNow();
  if (!role) return { status: "error", steps, reason: accepted ? "Rolle nach dem Annehmen nicht sichtbar" : "Einladung nicht gefunden/angenommen" };
  steps.push("Rolle jetzt: " + role);
  if (role === "PRIMARY_OWNER") return { status: "primary", steps };
  // 3) Übertragen → Zielgruppe wird Hauptinhaber. Aufruf mit dem Token des Inhabers (Kunde), Fallback eigenes Konto.
  for (const [who, tk] of [["Kunde", custTok], ["RapidRemove", mine]] as const) {
    const tr = await g("POST", `${AM}/${c.location}:transfer`, tk, { destinationAccount: target });
    if (tr.ok) { steps.push(`Übertragen (${who})`); break; }
    steps.push(`Übertragen (${who}) fehlgeschlagen: ${gErr(tr)}`);
  }
  await sleep(1000);
  role = (await roleNow()) || role;
  steps.push("Rolle danach: " + role);
  return { status: role === "PRIMARY_OWNER" ? "primary" : "owner", steps };
}

/* ---------- Ablauf ---------- */
type Sess = { sid: string; kind: string; order_id: string | null; email: string | null; ret: string | null; tok_enc: string | null; cands: Cand[] | null; status: string; created_at: string; used_at: string | null };
async function getSess(sid: string): Promise<Sess | null> {
  if (!pool || !/^[A-Za-z0-9_-]{20,80}$/.test(sid)) return null;
  const r = await pool.query(`SELECT * FROM gbp_sessions WHERE sid=$1 AND created_at > now() - interval '${TTL_MIN} minutes'`, [sid]).catch(() => ({ rows: [] }));
  return (r.rows[0] as Sess) || null;
}
const backTo = (s: Pick<Sess, "ret" | "order_id"> | null, res: string, extra: Record<string, string> = {}) => {
  const base = s?.ret && isDashReturnUrl(s.ret) ? s.ret : DASH_URL;
  const u = new URL(base);
  u.searchParams.set("gbp", res);
  if (s?.order_id) u.searchParams.set("o", s.order_id);
  for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v);
  return u.toString();
};

async function loadOrder(id: string) {
  if (!pool) return null;
  return (await pool.query(`SELECT id, email, name, status, service, profile, company, raw FROM orders WHERE id=$1`, [id]).catch(() => ({ rows: [] }))).rows[0] as
    { id: string; email: string; name: string; status: string; service: string; profile: string; company: string; raw: Record<string, unknown> } | undefined;
}

/** Übernahme durchführen, Ergebnis am Auftrag speichern, Team informieren, Kunden-Token widerrufen. */
async function finish(app: FastifyInstance, s: Sess, custTok: string, c: Cand): Promise<string> {
  const o = await loadOrder(String(s.order_id));
  let out: Outcome;
  try { out = await takeOver(custTok, c); }
  catch (e) { out = { status: "error", steps: [], reason: String((e as Error)?.message || e).slice(0, 200) }; }
  await revoke(custTok);
  await pool!.query(`UPDATE gbp_sessions SET tok_enc=NULL, cands=NULL, status=$2, used_at=now() WHERE sid=$1`, [s.sid, out.status]).catch(() => {});
  const at = new Date().toISOString();
  const email = String(o?.email || s.email || "");
  const test = isTestEmail(email);
  if (o) {
    await setOrderRawField(o.id, "gbpConnect", { status: out.status, at, location: c.location, title: c.title, placeId: c.placeId || null, reason: out.reason || null });
    const titles: Record<Outcome["status"], string> = {
      primary: "Mit Google verbunden – RapidRemove ist Hauptinhaber",
      owner: "Mit Google verbunden – RapidRemove ist Inhaber (Hauptinhaberschaft noch offen)",
      not_owner: "Mit Google verbunden – Kunde ist kein Inhaber dieses Profils",
      error: "Mit Google verbinden fehlgeschlagen",
    };
    await insertEvent({ orderId: o.id, email, type: "note", auto: true, title: titles[out.status], detail: [`${c.title} · ${c.location}`, ...out.steps, out.reason || ""].filter(Boolean).join(" · ").slice(0, 1500) }).catch(() => {});
  }
  if (out.status !== "not_owner") {
    const t = out.status === "primary" ? "Inhaberschaft per Google erhalten ✓" : out.status === "owner" ? "Inhaber per Google – Hauptinhaber noch manuell" : "Mit Google verbinden fehlgeschlagen";
    void notifyTeam(`${test ? "TEST · " : ""}${t}`, `${o?.name || email} · ${o?.id || ""} · ${c.title}`, `${SITE_URL}/admin?order=${encodeURIComponent(String(o?.id || ""))}`, { kind: "customer" });
  }
  app.log.info({ orderId: o?.id, status: out.status, steps: out.steps, reason: out.reason }, "GBP-Verbindung");
  return out.status === "primary" || out.status === "owner" ? "ok" : out.status === "not_owner" ? "noowner" : "error";
}

const hits = new Map<string, number[]>();
const limited = (k: string, n: number) => { const now = Date.now(); const a = (hits.get(k) || []).filter((x) => now - x < 3600_000); if (a.length >= n) { hits.set(k, a); return true; } a.push(now); hits.set(k, a); return false; };

/** Darf dieser Auftrag verbunden werden? */
function connectable(o: Awaited<ReturnType<typeof loadOrder>>, email: string): boolean {
  if (!o || String(o.email || "").toLowerCase() !== email) return false;
  if (o.status === "storniert" || o.status === "done" || !GBP_SERVICES.includes(String(o.service || "remove"))) return false;
  const g0 = (o.raw?.gbpConnect || {}) as { status?: string };
  return g0.status !== "primary" && g0.status !== "owner";
}

export function registerGbpConnect(app: FastifyInstance, adminToken: string): void {
  const isAdmin = (t: unknown) => !!adminToken && String(t || "") === adminToken;

  app.post("/cust/gbp/start", async (req, reply) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const s = await customerSessionInfo(b.token).catch(() => null);
    if (!s || !pool) return reply.code(401).send({ ok: false, error: "session" });
    if (s.imp) return reply.code(403).send({ ok: false, error: "admin_view" });
    const email = s.email.toLowerCase();
    if (!(await gbpEnabledFor(email)) || !OPS_PUBLIC()) return reply.code(403).send({ ok: false, error: "disabled" });
    if (limited("gs:" + email, 20)) return reply.code(429).send({ ok: false, error: "rate" });
    await ensure();
    const o = await loadOrder(clip(b.orderId, 40));
    if (!connectable(o, email)) return reply.code(409).send({ ok: false, error: "not_connectable" });
    const sid = crypto.randomBytes(24).toString("base64url");
    const ret = clip(b.ret, 300);
    await pool.query(`INSERT INTO gbp_sessions (sid, kind, order_id, email, ret) VALUES ($1,'cust',$2,$3,$4)`, [sid, o!.id, email, isDashReturnUrl(ret) ? ret : null]);
    await insertEvent({ orderId: o!.id, email, type: "note", auto: true, title: "Kunde startet „Mit Google verbinden“", detail: "Dashboard" }).catch(() => {});
    return { ok: true, url: authUrl(sid, false, email) };
  });

  app.get("/gbp/callback", async (req, reply) => {
    const q = (req.query || {}) as Record<string, string>;
    await ensure().catch(() => {});
    const s = await getSess(clip(q.state, 80));
    if (!s || s.used_at || s.status !== "started") return reply.redirect(backTo(s, "expired"));
    if (q.error || !q.code) {
      await pool!.query(`UPDATE gbp_sessions SET status='denied', used_at=now() WHERE sid=$1`, [s.sid]).catch(() => {});
      if (s.kind === "admin") return reply.type("text/html").send(ADMIN_MSG("Verbindung abgebrochen."));
      return reply.redirect(backTo(s, "cancel"));
    }
    const t = await tokenCall({ grant_type: "authorization_code", code: q.code, redirect_uri: REDIRECT() });
    if (!t.access_token) {
      app.log.error({ err: t.error, desc: t.error_description }, "GBP: Code-Tausch fehlgeschlagen");
      await pool!.query(`UPDATE gbp_sessions SET status='error', used_at=now() WHERE sid=$1`, [s.sid]).catch(() => {});
      if (s.kind === "admin") return reply.type("text/html").send(ADMIN_MSG("Anmeldung fehlgeschlagen: " + clip(t.error, 80)));
      return reply.redirect(backTo(s, "error"));
    }
    // Einmalig: eigenes Konto verbinden.
    if (s.kind === "admin") {
      if (!t.refresh_token) return reply.type("text/html").send(ADMIN_MSG("Google hat kein Refresh-Token geliefert. Bitte unter myaccount.google.com/permissions den Zugriff der App entfernen und erneut verbinden."));
      await pool!.query(`INSERT INTO gbp_settings (key, val, updated_at) VALUES ('refresh',$1, now()) ON CONFLICT (key) DO UPDATE SET val=EXCLUDED.val, updated_at=now()`, [encPwScoped("gbp", t.refresh_token)]);
      await pool!.query(`UPDATE gbp_sessions SET status='done', used_at=now() WHERE sid=$1`, [s.sid]).catch(() => {});
      ours = null;
      return reply.type("text/html").send(ADMIN_MSG("RapidRemove-Konto verbunden ✓ – du kannst das Fenster schließen."));
    }
    const o = await loadOrder(String(s.order_id));
    if (!connectable(o, String(s.email || ""))) { await revoke(t.access_token); return reply.redirect(backTo(s, "expired")); }
    const { cands, err } = await custLocations(t.access_token);
    if (err) app.log.warn({ err, orderId: s.order_id }, "GBP: Profile des Kunden lesen");
    const want = String(o!.raw?.placeId || "");
    const match = want ? cands.filter((c) => c.placeId === want) : [];
    if (match.length === 1) return reply.redirect(backTo(s, await finish(app, s, t.access_token, match[0])));
    if (!cands.length) {
      await revoke(t.access_token);
      await pool!.query(`UPDATE gbp_sessions SET status='none', used_at=now() WHERE sid=$1`, [s.sid]).catch(() => {});
      await insertEvent({ orderId: o!.id, email: o!.email, type: "note", auto: true, title: "Mit Google verbunden – keine Profile in diesem Google-Konto", detail: err || "" }).catch(() => {});
      return reply.redirect(backTo(s, "none"));
    }
    // Nicht eindeutig: Kunde wählt (Token bleibt max. 15 Min. verschlüsselt liegen).
    await pool!.query(`UPDATE gbp_sessions SET status='pick', tok_enc=$2, cands=$3 WHERE sid=$1`, [s.sid, encPwScoped("gbp-c", t.access_token), JSON.stringify(cands.slice(0, 200))]);
    return reply.redirect(backTo(s, "pick", { sid: s.sid }));
  });

  app.post("/cust/gbp/cands", async (req, reply) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const si = await customerSessionInfo(b.token).catch(() => null);
    if (!si || !pool) return reply.code(401).send({ ok: false, error: "session" });
    const s = await getSess(clip(b.sid, 80));
    if (!s || s.status !== "pick" || s.email !== si.email.toLowerCase()) return reply.code(404).send({ ok: false, error: "expired" });
    return { ok: true, orderId: s.order_id, cands: (s.cands || []).map((c) => ({ location: c.location, title: c.title, addr: c.addr })) };
  });

  app.post("/cust/gbp/pick", async (req, reply) => {
    const b = (req.body || {}) as Record<string, unknown>;
    const si = await customerSessionInfo(b.token).catch(() => null);
    if (!si || !pool) return reply.code(401).send({ ok: false, error: "session" });
    if (si.imp) return reply.code(403).send({ ok: false, error: "admin_view" });
    const s = await getSess(clip(b.sid, 80));
    if (!s || s.status !== "pick" || s.email !== si.email.toLowerCase()) return reply.code(404).send({ ok: false, error: "expired" });
    const tok = decPwScoped("gbp-c", s.tok_enc);
    if (!tok) return reply.code(404).send({ ok: false, error: "expired" });
    if (b.location === "none") {
      await revoke(tok);
      await pool.query(`UPDATE gbp_sessions SET status='none', tok_enc=NULL, cands=NULL, used_at=now() WHERE sid=$1`, [s.sid]).catch(() => {});
      return { ok: true, result: "none" };
    }
    const c = (s.cands || []).find((x) => x.location === clip(b.location, 60));
    if (!c) return reply.code(400).send({ ok: false, error: "location" });
    // Doppelklick-Schutz: Ablauf sofort als benutzt markieren.
    const lock = await pool.query(`UPDATE gbp_sessions SET status='working' WHERE sid=$1 AND status='pick' RETURNING sid`, [s.sid]);
    if (!lock.rowCount) return reply.code(409).send({ ok: false, error: "busy" });
    const o = await loadOrder(String(s.order_id));
    if (!connectable(o, si.email.toLowerCase())) { await revoke(tok); return reply.code(409).send({ ok: false, error: "not_connectable" }); }
    await insertEvent({ orderId: o!.id, email: o!.email, type: "note", auto: true, title: "Kunde wählt Profil (Mit Google verbinden)", detail: `${c.title} · ${c.addr} · ${c.location}${o!.raw?.placeId ? " · bestellt: " + o!.raw.placeId : ""}` }).catch(() => {});
    return { ok: true, result: await finish(app, s, tok, c) };
  });

  // Einmalig (und nach Ablauf im Testmodus alle 7 Tage): RapidRemove-Konto verbinden. Mit office@simplesolution.at anmelden.
  app.get("/admin/gbp/auth", async (req, reply) => {
    const q = (req.query || {}) as Record<string, string>;
    if (!isAdmin(q.token)) return reply.code(401).send({ ok: false, error: "unauthorized" });
    if (!gbpConfigured() || !OPS_PUBLIC()) return reply.code(400).send({ ok: false, error: "GBP_CLIENT_ID / GBP_CLIENT_SECRET / GBP_TARGET_ACCOUNT / OPS_PUBLIC_URL fehlen" });
    await ensure();
    const sid = crypto.randomBytes(24).toString("base64url");
    await pool!.query(`INSERT INTO gbp_sessions (sid, kind) VALUES ($1,'admin')`, [sid]);
    return reply.redirect(authUrl(sid, true, "office@simplesolution.at"));
  });

  /** Einrichtungsstand für Admin + Status-Seite. */
  const info = async () => {
    const tok = await ourToken().catch(() => null);
    let groupName: string | null = null, groupErr: string | null = null;
    if (tok && TARGET()) { const r = await g("GET", `${AM}/${TARGET()}`, tok); if (r.ok) groupName = String(r.j.accountName || ""); else groupErr = gErr(r); }
    const last = pool ? (await pool.query(`SELECT order_id, status, created_at FROM gbp_sessions WHERE kind='cust' ORDER BY created_at DESC LIMIT 10`).catch(() => ({ rows: [] }))).rows : [];
    const stats = pool ? (await pool.query(`SELECT raw->'gbpConnect'->>'status' AS s, count(*)::int AS n FROM orders WHERE raw ? 'gbpConnect' GROUP BY 1`).catch(() => ({ rows: [] }))).rows : [];
    return { on: await gbpSwitch(), configured: gbpConfigured(), redirectUri: REDIRECT(), target: TARGET(), ourAccount: !!tok, groupName, groupErr, last, stats };
  };

  app.post("/admin/gbp/info", async (req, reply) => {
    const b = (req.body || {}) as Record<string, unknown>;
    if (!isAdmin(b.token)) return reply.code(401).send({ ok: false, error: "unauthorized" });
    await ensure().catch(() => {});
    return { ok: true, ...(await info()) };
  });

  app.post("/admin/gbp/toggle", async (req, reply) => {
    const b = (req.body || {}) as Record<string, unknown>;
    if (!isAdmin(b.token)) return reply.code(401).send({ ok: false, error: "unauthorized" });
    const on = b.on === true;
    if (on && !gbpConfigured()) return reply.code(400).send({ ok: false, error: "Noch nicht eingerichtet (GBP_CLIENT_ID / GBP_CLIENT_SECRET / GBP_TARGET_ACCOUNT in Railway)" });
    if (on && !(await ourToken().catch(() => null))) return reply.code(400).send({ ok: false, error: "RapidRemove-Konto noch nicht verbunden – zuerst „Google-Konto verbinden“" });
    await setGbpSwitch(on);
    app.log.info({ on }, "GBP-Schalter geändert");
    return { ok: true, ...(await info()) };
  });

  app.get("/admin/gbp/status", async (req, reply) => {
    const q = (req.query || {}) as Record<string, string>;
    if (!isAdmin(q.token)) return reply.code(401).send({ ok: false, error: "unauthorized" });
    await ensure().catch(() => {});
    return { ok: true, ...(await info()) };
  });
}
