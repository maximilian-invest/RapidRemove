/* Admin → Quellen (18.12.2026): kompakte Kanal-Auswertung.
 * Prüfungen (checks, je Firma zusammengefasst) und Aufträge (orders) je Herkunftskanal, Conversion
 * Prüfung → Auftrag, bezahlte Aufträge + Umsatz. Last-Touch und First-Touch in einer Antwort (Umschalten
 * ohne Nachladen). Herkunft wird bei jedem Aufruf aus den Rohdaten abgeleitet (sourceOfRecord) – Altdaten,
 * z. B. ChatGPT-Fälle aus der Zeit vor der KI-Erkennung, zählen damit direkt richtig.
 * Ohne Test-Konten (notTestSql); Prüfungen, die zu einer Testbestellung gehören, ebenfalls nicht. */
import type { FastifyInstance } from "fastify";
import { pool, dbReady } from "./db";
import { notTestSql } from "./testAccounts";
import { sourceOfRecord, AI_KINDS, type Src } from "./attribution";

const INTERNAL = ["admin", "dashboard", "chat"];
const MIN_CONV = 5; // „Bester Kanal nach Conversion" erst ab so vielen geprüften Firmen

type Row = {
  key: string; kind: string; label: string; internal: boolean; subs: { label: string; n: number }[];
  checks: number; checksConv: number; orders: number; paid: number; revenue: number;
  checkShare: number; orderShare: number; conv: number | null;
};
type Touch = "last" | "first";

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0);

/** Gruppierung: KI und Organisch je Label (ChatGPT/Perplexity …, Google/Suchmaschine), UTM + Verweise je Art mit Top-Unterquellen. */
function groupOf(s: Src | null): { key: string; kind: string; label: string; sub: string } {
  if (!s) return { key: "unknown", kind: "unknown", label: "Unbekannt", sub: "" };
  if (s.kind === "ai" || s.kind === "organic") return { key: s.kind + ":" + s.label, kind: s.kind, label: s.label, sub: "" };
  if (s.kind === "utm") return { key: "utm", kind: "utm", label: "UTM (Sonstige)", sub: s.label };
  if (s.kind === "referral") return { key: "referral", kind: "referral", label: "Verweise", sub: s.label.replace(/^Verweis:\s*/, "") };
  return { key: s.kind, kind: s.kind, label: s.label, sub: "" };
}

type Rec = Record<string, unknown>;
function srcOf(r: Rec, touch: Touch): Src | null {
  const aff = r.aff ? String(r.aff) : "";
  if (touch === "first" && r.af != null) return sourceOfRecord({ attribution: r.af, source: r.source_first || undefined, affiliate: aff });
  // Last-Touch – und First-Touch bei Altdaten ohne eigenen First-Touch (damals war `attribution` der einzige Touch).
  const internal = INTERNAL.includes(String(r.source || ""));
  return sourceOfRecord({
    attribution: r.a, utm_source: r.utm_source, utm_medium: r.utm_medium, referrer: r.referrer, click_id: r.click_id,
    source: touch === "first" && !internal ? (r.source_first || r.source) : r.source, affiliate: aff,
  });
}

function build(orders: Rec[], firms: Rec[], touch: Touch) {
  const by = new Map<string, Row & { subMap: Map<string, number> }>();
  const get = (g: ReturnType<typeof groupOf>) => {
    let x = by.get(g.key);
    if (!x) { x = { key: g.key, kind: g.kind, label: g.label, internal: INTERNAL.includes(g.kind), subs: [], subMap: new Map(), checks: 0, checksConv: 0, orders: 0, paid: 0, revenue: 0, checkShare: 0, orderShare: 0, conv: null }; by.set(g.key, x); }
    if (g.sub) x.subMap.set(g.sub, (x.subMap.get(g.sub) || 0) + 1);
    return x;
  };
  const self: Record<string, number> = {};
  let directOrders = 0, aiOrders = 0, aiChecks = 0, extOrders = 0, selfAiHidden = 0;
  for (const c of firms) {
    const x = get(groupOf(srcOf(c, touch)));
    x.checks++; if (c.conv) x.checksConv++;
    if (AI_KINDS.includes(x.kind)) aiChecks++;
  }
  for (const o of orders) {
    const s = srcOf(o, touch);
    const x = get(groupOf(s));
    x.orders++;
    if (o.pay === "paid") { x.paid++; x.revenue += Number(o.amount) || 0; }
    if (!x.internal) extOrders++;
    if (AI_KINDS.includes(x.kind)) aiOrders++;
    else if (o.self === "ai") selfAiHidden++; // technisch nicht als KI erkannt, Kunde sagt aber „ChatGPT / KI"
    if (x.kind === "direct" || x.kind === "unknown") { directOrders++; const k = o.self ? String(o.self) : "none"; self[k] = (self[k] || 0) + 1; }
  }
  const nC = firms.length, nO = orders.length;
  const rows: Row[] = [...by.values()].map(({ subMap, ...r }) => ({
    ...r, revenue: Math.round(r.revenue),
    subs: [...subMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([label, n]) => ({ label, n })),
    checkShare: pct(r.checks, nC), orderShare: pct(r.orders, nO),
    conv: r.checks ? pct(r.checksConv, r.checks) : null,
  })).sort((a, b) => Number(a.internal) - Number(b.internal) || b.orders - a.orders || b.checks - a.checks);
  const ext = rows.filter((r) => !r.internal && r.kind !== "unknown");
  const top = (f: (r: Row) => number, list = ext) => { const l = list.filter((r) => f(r) > 0).sort((a, b) => f(b) - f(a)); return l.length ? l[0] : null; };
  const bestC = top((r) => r.conv || 0, ext.filter((r) => r.checks >= MIN_CONV));
  return {
    rows,
    kpi: {
      // Zeilen-Schlüssel; die Zahlen dazu stehen in rows.
      bestOrders: top((r) => r.orders)?.key || null,
      bestRevenue: top((r) => r.revenue)?.key || null,
      bestConv: bestC ? bestC.key : null,
      minConv: MIN_CONV,
      ai: { orders: aiOrders, orderShare: pct(aiOrders, extOrders), checks: aiChecks, checkShare: pct(aiChecks, nC), selfHidden: selfAiHidden },
    },
    self: { directOrders, answers: self },
  };
}

export function registerSourcesReport(app: FastifyInstance, isAdmin: (b: Record<string, unknown>) => boolean) {
  app.post("/admin/sources", async (req, reply) => {
    const b = (req.body || {}) as Record<string, unknown>;
    if (!isAdmin(b)) return reply.code(401).send({ ok: false, error: "unauthorized" });
    if (!pool || !dbReady()) return reply.code(503).send({ ok: false, error: "keine DB" });
    const days = [7, 30, 90].includes(Number(b.days)) ? Number(b.days) : 0; // 0 = Gesamt
    const since = (col: string) => (days ? `AND ${col} > now() - ($1::int * interval '1 day')` : "");
    const args = days ? [days] : [];
    const [o, c] = await Promise.all([
      pool.query(
        `SELECT o.id, o.status, o.pay, o.amount, o.source, o.source_first, o.utm_source, o.utm_medium, o.referrer,
                o.self_reported_source AS self, o.raw->'attribution' AS a, o.raw->'attributionFirst' AS af,
                NULLIF(COALESCE(o.raw->>'affiliate', o.raw->>'fprRef'), '') AS aff
           FROM orders o WHERE ${notTestSql("o.email")} ${since("o.created_at")}`, args),
      pool.query(
        `SELECT c.id, c.created_at, c.profile, c.place_id, c.email, c.status, c.order_id, c.source, c.source_first,
                c.utm_source, c.utm_medium, c.referrer, c.click_id, c.attribution AS a, c.attribution_first AS af
           FROM checks c
          WHERE ${notTestSql("c.email")} ${since("c.created_at")}
            AND NOT EXISTS (SELECT 1 FROM orders t WHERE (t.id = c.order_id OR t.check_id = c.id) AND NOT ${notTestSql("t.email")})
          ORDER BY c.created_at DESC`, args),
    ]);
    // Geprüfte FIRMEN: Mehrfach-Prüfungen derselben Firma (Place-ID, sonst Name/E-Mail) zählen einmal.
    // Vertreter = die beauftragte Prüfung, sonst die jüngste.
    const firms = new Map<string, Rec>();
    for (const r of c.rows as Rec[]) {
      const key = String(r.place_id || "").trim() || String(r.profile || "").trim().toLowerCase() || String(r.email || "").trim().toLowerCase() || String(r.id);
      const conv = !!r.order_id || r.status === "konvertiert";
      const cur = firms.get(key);
      if (!cur) firms.set(key, { ...r, conv, n: 1 });
      else { cur.n = Number(cur.n) + 1; if (conv && !cur.conv) firms.set(key, { ...r, conv, n: cur.n }); }
    }
    const fl = [...firms.values()];
    const orders = o.rows as Rec[];
    const paid = orders.filter((x) => x.pay === "paid");
    return {
      ok: true, days,
      totals: {
        firms: fl.length, checks: c.rows.length, firmsConv: fl.filter((x) => x.conv).length,
        orders: orders.length, paid: paid.length, revenue: Math.round(paid.reduce((s, x) => s + (Number(x.amount) || 0), 0)),
        selfAnswered: orders.filter((x) => x.self).length,
      },
      last: build(orders, fl, "last"),
      first: build(orders, fl, "first"),
    };
  });
}
