/* Neues Admin — Datenmodell-Helfer über den bestehenden echten Bestellungen (fetchAdminData).
   Status-Buckets wie im alten Admin: Neu · In Bearbeitung · Zahlung offen · Inkasso · Gelöscht · Storniert. */
import { ASSIGNEES } from "@/components/admin/AdminAssign";
import { asset } from "@/lib/base";
import { expressDueMs } from "@/lib/pricing";

export const OPEN = ["new", "work", "nopm", "pay", "inkasso"];
export const CLOSED = ["deleted", "cancel"];
export const ST = {
  new: { l: "Neu", img: "new" },
  work: { l: "In Bearbeitung", img: "work" },
  nopm: { l: "Pending", img: "nopm" }, // wartet auf den Kunden: Gründe, Zahlungsart oder Inhaber-Nachweis fehlt
  pay: { l: "Zahlung offen", img: "pay" },
  inkasso: { l: "Inkasso", img: "inkasso" },
  deleted: { l: "Gelöscht" },
  cancel: { l: "Storniert" },
};
export const IMG = (k) => asset(`/assets/admin/${k}.webp`);

const INKASSO_MS = 30 * 24 * 3600 * 1000;
const OFFEN_PAY = ["pending", "sent", "mahnung", "failed"];

/** Bucket eines Auftrags (deckungsgleich mit den Reitern im alten Admin). */
export function bucket(o, now = Date.now()) {
  if (o.status === "storniert") return "cancel";
  // Bezahlt = abgeschlossen, auch wenn der Status nie von „Neu"/„In Bearbeitung" umgestellt wurde (07.10.2026).
  // Bewertungen mit noch offenen Partner-Aufgaben holt bucketsOf trotzdem zurück nach „In Bearbeitung".
  if (["paid", "refunded"].includes(o.pay)) return "deleted";
  if (o.status === "new") return "new";
  if (o.status === "done") {
    if (["paid", "refunded"].includes(o.pay)) return "deleted";
    if (o.pay === "inkasso") return "inkasso"; // im Admin an Inkasso übergeben
    if (o.doneAt && now - new Date(o.doneAt).getTime() > INKASSO_MS) return "inkasso";
    if (OFFEN_PAY.includes(o.pay)) return "pay";
    return "deleted";
  }
  return "work"; // progress & alles Übrige, was noch läuft
}
/** „Offen" exakt wie im bisherigen Admin: nicht storniert und nicht bezahlt. */
export const isOffen = (o) => o.status !== "storniert" && o.pay !== "paid";
/** Status-Kachel ↔ Auftrag, Zählweise wie im bisherigen Admin („Zahlung offen" enthält auch Inkasso-Fälle).
 *  `b` darf ein einzelner Bucket oder eine Liste sein (Bewertungs-Aufträge stehen u. U. in zwei Kacheln). */
export const inTile = (k, b) => (Array.isArray(b) ? b.some((x) => inTile(k, x)) : k === "pay" ? b === "pay" || b === "inkasso" : b === k);

/* ---- Einzelbewertungen: Status je Bewertung aus den Partner-Aufgaben ----
 * Der Auftrags-Status allein (new/progress/done) sagt bei Bewertungen wenig: der Partner arbeitet
 * jede Bewertung einzeln ab, gelöschte Bewertungen werden einzeln fällig. Deshalb leiten wir die
 * Kacheln aus den Partner-Aufgaben + raw-Feldern ab – dieselbe Logik wie das Kunden-Dashboard
 * (ops/src/customers.ts › orderView), damit Admin und Kunde dieselben Zahlen sehen. */
const REVIEW_BASE = 179, REVIEW_OLD_SURCHARGE = 50, REVIEW_NOTEXT_PRICE = 300; // Preismodell 1 (Bestandsaufträge ohne lp)
// Preismodell 2 (16.10.2026): Listenpreis je Bewertung (lp 199/250 seit 05.11.2026; davor 179, 16.–22.10.: 99) + Express (+100, nur wenn in 30 Std. gelöscht) – wie ops/src/reviewsPricing.ts.
const PRICE_V2_OTHER = 250, EXPRESS_FEE = 100;
const lpOf = (it) => { const v = Number(it && it.lp); return v === 199 || v === 249 || v === 309 || v === 500 || v === 179 || v === 99 || v === 250 ? v : 0; /* 199/249/309 neu (Land × Branche ab 06.11.2026), 179 + 99 Bestand, 250 */ };
// Express eingehalten? Gelöscht bis zur Kunden-Zusage (30 Std.; Start Fr 12:00–So → Di 24:00 Wien) – wie ops/src/reviewsPricing.ts.
export const expressOk = (t) => !!(t && t.express && t.express.at && t.removed) && new Date(t.removed).getTime() <= (t.express.custDue ? new Date(t.express.custDue).getTime() : expressDueMs(new Date(t.express.at).getTime()));
const reviewDiscountPct = (n) => (n >= 10 ? 30 : n >= 5 ? 15 : n >= 3 ? 10 : 0);
export const rvKey = (it) => it.url || ((it.name || "") + "|" + (it.text || ""));

/* ---- Label „Neu" (02.01.2027): neue Bestellung ODER Nachbestellung, bis der Auftrag im Admin geöffnet wurde ----
 * Gespeichert wird „gesehen bis" am Auftrag (raw.adminSeenAt) → gilt auf allen Geräten. Ältere Aufträge: nie „Neu". */
const FRESH_SINCE = Date.parse("2027-01-02T00:00:00+01:00");
const ms = (v) => (v ? new Date(v).getTime() || 0 : 0);
/** Wann wurde diese Bewertung beauftragt? Nachbestellung → deren Zeitpunkt, sonst Eingang des Auftrags. */
export const itemOrderedAt = (o, key) => (o.reviewsAdded || []).reduce((t, a) => (a && Array.isArray(a.keys) && a.keys.includes(key) ? Math.max(t, ms(a.at)) : t), ms(o.createdAt));
/** Letzte Beauftragung: Eingang des Auftrags oder letzte Nachbestellung. */
export const lastOrderAt = (o) => (o.reviewsAdded || []).reduce((t, a) => Math.max(t, ms(a && a.at)), ms(o.createdAt));
export const isFreshAt = (o, at) => o.status !== "storniert" && at >= FRESH_SINCE && at > ms(o.adminSeenAt);
export const isFresh = (o) => isFreshAt(o, lastOrderAt(o));
/** Angenommene Bewertungen (null = keine Startbestätigung). Nachbestellte kamen danach dazu und gelten nicht als abgelehnt. */
export const acceptedKeys = (o) => (o && o.reviewsAccepted ? new Set([...o.reviewsAccepted.map(rvKey), ...(o.reviewsAdded || []).flatMap((a) => (a && a.keys) || [])]) : null);

/** null bei Profil-Aufträgen bzw. wenn (noch) nichts beim Partner liegt. */
export function revState(o, tasks) {
  if (!o || o.service !== "reviews") return null;
  const items = o.reviewItems || [];
  const pt = (tasks || []).filter((t) => t.status !== "cancelled");
  const billed = new Set([...(o.reviewsRemovedAll || []), ...(o.reviewsRemoved || [])].map(rvKey));
  const asked = o.reviewsPayReq || {}; // per Sammel-Mail automatisch zur Zahlung aufgefordert → zählt wie abgerechnet
  if (!pt.length && !billed.size) return null;
  const byKey = new Map(pt.map((t) => [t.itemKey, t]));
  const pays = o.reviewsPayments || [];
  const paidKeys = new Set(o.reviewsPaidKeys || []);
  const keyedInv = pays.filter((p) => p.kind === "invoice" && p.keys && p.keys.length);
  const legacyInv = pays.filter((p) => p.kind === "invoice" && !(p.keys && p.keys.length));
  const dec = o.reviewsSwDecision || {};
  const swSet = new Set((o.reviewsSoftware || []).map(rvKey));
  const isPaid = (k) => {
    if (paidKeys.has(k) || keyedInv.some((p) => p.paid && p.keys.includes(k))) return true;
    if (keyedInv.some((p) => !p.paid && p.keys.includes(k))) return false;
    if (!billed.has(k)) return false; // vom Partner gelöscht, noch nicht abgerechnet
    if (legacyInv.length) return legacyInv.every((p) => !!p.paid);
    return o.pay === "paid";
  };
  const prepaid = (k) => (dec[k] && dec[k].d === "accepted") || pays.some((p) => (p.kind === "software" || p.kind === "deposit") && p.paid && (!(p.keys && p.keys.length) || p.keys.includes(k)));
  // Wie im Backend: Mengen- oder Chat-Rabatt (der höhere); PayPal/Wise −10 % kommt ZUSÄTZLICH dazu (payPct).
  const payPct = o.payPref === "wise" || o.payPref === "paypal" ? (o.payPct || 10) : 0; // Altbestand 10 %, ab 25.11.2026 12,5 %
  const chatPct = payPct ? 0 : Math.max(0, Math.min(10, Math.round(Number(o.chatPct) || 0)));
  const pct = Math.max(reviewDiscountPct(items.length), chatPct);
  const c = { removed: 0, open: 0, working: 0, waiting: 0, software: 0, notPossible: 0, free: 0 };
  const accKeys = acceptedKeys(o);
  const unpaid = [];
  let started = o.status !== "new";
  for (const it of items) {
    const k = rvKey(it); const t = byKey.get(k); const s = t ? t.status : null;
    if (o.reviewsTooOld && o.reviewsTooOld[k] && !billed.has(k) && s !== "removed") { c.notPossible++; continue; } // automatisch storniert (zu alt)
    if (s && s !== "new") started = true;
    if (billed.has(k) || s === "removed") {
      c.removed++;
      const lp = lpOf(it);
      const special = lp === PRICE_V2_OTHER ? false : lp ? swSet.has(k) : !!it.nt || swSet.has(k);
      if (!(special && prepaid(k) && !lp) && !isPaid(k)) {
        unpaid.push({ k, special, lp, xOk: lp === PRICE_V2_OTHER && !!it.x && expressOk(t), cp: Number(it.cp) > 0 ? Number(it.cp) : 0, old: !!it.old && !it.nt, billed: billed.has(k) || !!asked[k] || keyedInv.some((p) => p.keys.includes(k)), asked: asked[k] || null, at: t && t.removed ? new Date(t.removed).getTime() : null });
      }
    } else if (s === "working") { c.open++; c.working++; }
    else if (s === "new") { c.open++; c.waiting++; }
    else if (s === "software") c.software++;
    else if (s === "not_possible") c.notPossible++;
    // 06.11.2026: Weiterleitung an den Partner abgedreht → Bewertung ohne (aktive) Partner-Aufgabe, nicht abgerechnet = noch offen.
    else if (!s && (!accKeys || accKeys.has(k))) c.free++;
  }
  // Rechnung wie im Backend (quoteReviews „rest"): Mengenrabatt nach Gesamtanzahl, Spezialverfahren voll (rabattiert).
  // Individueller Preis (cp) zählt fest, ohne Rabatt.
  const normal = unpaid.filter((u) => !u.special && !u.cp);
  const sub = normal.reduce((s, u) => s + (u.lp || (u.old ? REVIEW_BASE + REVIEW_OLD_SURCHARGE : REVIEW_BASE)), 0);
  // Spezialverfahren: Modell 1 → 300 rabattiert; Modell 2 (Frisch-Preis-Bewertungen (179er; Bestand 99er) mit Zustimmung zur Software) → 250 fix.
  const unpaidRaw = Math.round((sub * (100 - pct)) / 100) + unpaid.filter((u) => u.special && !u.cp).reduce((s, u) => s + (u.lp ? PRICE_V2_OTHER : Math.round((REVIEW_NOTEXT_PRICE * (100 - pct)) / 100)), 0)
    + unpaid.filter((u) => u.cp).reduce((s, u) => s + u.cp, 0);
  const xAmt = unpaid.filter((u) => u.xOk && !u.cp).length * EXPRESS_FEE; // Express ohne Rabatt
  const unpaidAmt = (payPct ? Math.round((unpaidRaw * (100 - payPct)) / 100) : unpaidRaw) + xAmt;
  const ats = unpaid.map((u) => u.at).filter(Boolean);
  return {
    // Nenner für „x/y gelöscht": was beim Partner liegt (bzw. abgerechnet wurde) – nicht reviewsAccepted,
    // das kann bei später nachgereichten Bewertungen kleiner sein als die tatsächlich bearbeiteten.
    total: (Math.max(pt.length, c.removed) + c.free) || items.length,
    ...c, started, pct,
    unpaidN: unpaid.length, unpaidAmt, unbilledN: unpaid.filter((u) => !u.billed).length, unpaidKeys: unpaid.map((u) => u.k),
    unpaidSince: ats.length ? Math.min(...ats) : null,
    askedAt: unpaid.map((u) => u.asked).filter(Boolean).sort()[0] || null, // erste automatische Zahlungsaufforderung
  };
}

/** Worauf ein Auftrag beim Kunden wartet (leer = auf nichts). */
export function pendingWhy(o) {
  if (!o || o.status === "storniert") return [];
  const out = [];
  if (o.reasons && o.reasons.status === "pending") out.push("Gründe fehlen");
  if (o.payGate || o.pgStale) out.push("Zahlungsart fehlt");
  if (o.prepay && o.prepay.status === "pending") out.push("Vorauszahlung " + (o.prepay.method === "wise" ? "Wise" : "PayPal") + " offen");
  if (o.rights && o.rights.status === "pending") out.push("Entscheidung Keine Rechte offen");
  if (o.verify && (o.verify.status === "pending" || o.verify.status === "rejected")) out.push(o.verify.status === "rejected" ? "Nachweis abgelehnt" : "Nachweis fehlt");
  return out;
}
/** Ganzer Auftrag steht still, bis der Kunde etwas tut. */
const vWhole = (o) => o.verify && (o.verify.status === "pending" || o.verify.status === "rejected")
  && (!Array.isArray(o.verify.keys) || (o.reviewItems || []).every((it) => o.verify.keys.includes(rvKey(it)))); // ohne keys bzw. nur 4–5 ★ bestellt → ganzer Auftrag wartet
const pendingWhole = (o) => o && o.status !== "storniert" && ((o.prepay && o.prepay.status === "pending") || (o.rights && o.rights.status === "pending") || (o.reasons && o.reasons.status === "pending" && !Array.isArray(o.reasons.keys)) || (o.payGate && !o.payGate.keys) || (o.pgStale && !o.pgStale.keys) || vWhole(o));

/** Alle Kacheln, in denen ein Auftrag steht. Bewertungen: „In Bearbeitung", solange beim Partner noch etwas offen ist,
 *  und zusätzlich „Zahlung offen", sobald eine gelöschte Bewertung noch nicht bezahlt ist. */
export function bucketsOf(o, now = Date.now(), tasks) {
  const base = bucket(o, now);
  if (base === "cancel") return [base];
  // Pending = wartet auf den Kunden (Zahlungsart nicht hinterlegt oder Inhaber-Nachweis nicht hochgeladen/abgelehnt).
  // Ganzer Auftrag blockiert → nur „Pending"; nur Nachbestellung blockiert → zusätzlich zu den übrigen Kacheln.
  if (pendingWhole(o)) return ["nopm"];
  if (pendingWhy(o).length) { const b = bucketsOf({ ...o, pgStale: null, payGate: null, verify: null, reasons: null, rights: null, prepay: null }, now, tasks); return b.includes("nopm") ? b : [...b, "nopm"]; }
  const r = revState(o, tasks);
  if (!r) return [base];
  if (!r.started && base === "new") return ["new"];
  const out = [];
  if (r.open || r.software || (r.free && o.status !== "storniert")) out.push("work");
  if (r.unpaidN) out.push(o.pay === "inkasso" || (r.unpaidSince && now - r.unpaidSince > INKASSO_MS) ? "inkasso" : "pay");
  if (out.length) return out;
  if (r.removed) return ["deleted"]; // alles gelöscht und bezahlt
  return [base === "new" ? "work" : base];
}
/** Haupt-Bucket für Detail/Aktionen: offene Zahlung vor laufender Arbeit. */
export const mainBucket = (bs) => bs.find((b) => b === "inkasso" || b === "pay") || bs[0];
export const isOpenB = (bs) => bs.some((b) => OPEN.includes(b));
export const typeOf = (o) => (o.service === "reviews" ? "reviews" : "profile");

/** Laufzeit in Minuten: Neu/In Bearbeitung seit Eingang, Zahlung/Inkasso seit Löschung. */
export function ageMin(o, b, now = Date.now()) {
  const from = (b === "pay" || b === "inkasso" || b === "deleted") && o.doneAt ? o.doneAt : o.createdAt;
  const t = from ? new Date(from).getTime() : now;
  return Math.max(0, Math.round((now - t) / 60000));
}
export const fmtAge = (m) => (m < 60 ? `${m} Min` : m < 1440 ? `${Math.floor(m / 60)} Std${m % 60 ? " " + (m % 60) + " Min" : ""}` : `${Math.floor(m / 1440)} T ${Math.floor((m % 1440) / 60)} Std`);
export const isLate = (b, m) => (b === "new" || b === "work") && m >= 2880;

export const cur = (o) => (o.country === "US" ? "$" : "€");
export function money(n, c = "€") {
  const v = Number(n) || 0;
  const d = Number.isInteger(v) ? 0 : 2; // 809.1 → 809.10
  return c === "$" ? "$" + v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: 2 }) : v.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: 2 }) + " €";
}
/** Was der Kunde bei Profil-Aufträgen insgesamt (einmalig) zahlt: Löschung + Express + Lebenslanger Schutz.
 *  Monatliche Abos laufen separat (Abo-Hinweis). Bewertungen: Bestellwert wie gehabt. */
export function orderParts(o) {
  const c = cur(o);
  const parts = [];
  if (o.amount) parts.push([o.service === "reviews" ? "Bewertungen" : "Löschung", Number(o.amount) || 0]);
  if (o.service !== "reviews") {
    if (o.express && Number(o.expressAmount)) parts.push(["Express", Number(o.expressAmount)]);
    if (o.protection === "lifetime" && Number(o.protAmount)) parts.push(["Lifetime", Number(o.protAmount)]);
    // Abo: die erste Periode wird mit der Löschung abgerechnet (erste Rechnung / Zahlungslink inkl. Schutz) → gehört zur Gesamtsumme.
    else if (["monthly", "monitor", "yearly"].includes(o.protection) && Number(o.protAmount)) parts.push([o.protection === "yearly" ? "Schutz 1. Jahr" : "Schutz 1. Monat", Number(o.protAmount)]);
  }
  return { parts, total: parts.reduce((s, x) => s + x[1], 0), c };
}
export const orderTotal = (o) => orderParts(o).total;
export const orderMoney = (o) => { const t = orderTotal(o); return t ? money(t, cur(o)) : "—"; };

const COLORS = ["#7c3aed", "#db2777", "#16a34a", "#c2410c", "#0891b2", "#be123c", "#9333ea", "#ca8a04"];
export function avatarOf(o) {
  const n = (o.name || o.company || o.email || "?").trim();
  const ini = n.split(/\s+/).slice(0, 2).map((x) => x[0] || "").join("").toUpperCase() || "?";
  let h = 0; for (const ch of String(o.id || n)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { ini, color: COLORS[h % COLORS.length] };
}

export const STAFF = Object.values(ASSIGNEES).map((a) => ({ ...a, src: asset(a.img) }));
export const staffOf = (id) => STAFF.find((s) => s.id === id) || null;

export const SERVICE_L = {
  remove: "Profil entfernen", reset: "Profil + Neustart", express: "Express-Löschung",
  deindex: "Presse auslisten", orm: "Reputations-Audit", reviews: "Einzelne Bewertungen löschen",
};

/** PayPal-Angebot für Vorlagen (wie im alten Admin). */
export function computeOffer(o) {
  const c = cur(o);
  const oneTimeReg = (Number(o.amount) || 0) + (o.express && o.expressAmount ? Number(o.expressAmount) : 0) + (o.protection === "lifetime" && o.protAmount ? Number(o.protAmount) : 0);
  const oneTimePP = Math.round(oneTimeReg * (100 - (o.payPct || 10))) / 100; // Altbestand 10 %, ab 25.11.2026 12,5 %
  const isSub = o.protection === "monthly" || o.protection === "monitor" || o.protection === "yearly";
  const yearly = o.protection === "yearly";
  const monthly = isSub && o.protAmount ? (yearly ? Math.round((Number(o.protAmount) / 12) * 100) / 100 : Number(o.protAmount)) : 0; // Jahresabo: Monatsanteil (Anzeige)
  // Monatsabo per PayPal/Wise: ein Jahr zum Preis von 10 Monaten. Jahresabo (299) ist schon der Jahrespreis → kein weiterer Abschlag.
  const subReg = yearly ? Number(o.protAmount) || 0 : Math.round(monthly * 12 * 100) / 100, subPP = yearly ? Number(o.protAmount) || 0 : Math.round(monthly * 10 * 100) / 100;
  const regTotal = Math.round((oneTimeReg + subReg) * 100) / 100, ppTotal = Math.round((oneTimePP + subPP) * 100) / 100;
  const m = (n) => money(n, c);
  return { regular: m(regTotal), paypal: m(ppTotal), savings: m(Math.round((regTotal - ppTotal) * 100) / 100), sub: isSub && !yearly ? { monthly: m(monthly), regular: m(subReg), paypal: m(subPP) } : null, regNum: regTotal, ppNum: ppTotal, monthlySub: isSub && !yearly, pct: o.payPct || 10 }; // Jahresabo: keine „12 zum Preis von 10"-Zeile
}

/** Vorlagen-Nutzung (gleicher Speicher wie das alte Admin → „Am häufigsten“ bleibt konsistent). */
const TPL_USAGE_KEY = "rr_tpl_usage";
export function readTplUsage() { try { return JSON.parse(localStorage.getItem(TPL_USAGE_KEY) || "{}") || {}; } catch (e) { return {}; } }
export function bumpTplUsage(key) { try { const u = readTplUsage(); u[key] = (u[key] || 0) + 1; localStorage.setItem(TPL_USAGE_KEY, JSON.stringify(u)); } catch (e) {} }
export const STORNO_KEYS = ["storno", "kundenstorno", "rechtestorno", "scamstorno", "keine-rueckmeldung", "storno-presse", "kundenstorno-presse", "keine-rueckmeldung-presse", "scamstorno-presse"];
/* Vorlagen, die das System automatisch verschickt (⚡ im Sheet). */
export const AUTO_KEYS = ["auftragsbestaetigung", "auftragsbestaetigung-reviews", "zahlungsbestaetigung", "neues-abo", "abo-deaktiviert", "paypal-erinnerung", "profil-wiedererschienen", "presse-eingang"];

/** Schutz-Abo des Auftrags (gebucht bei der Bestellung): monatlich/Überwachung = laufendes Abo, lifetime = einmalig. */
export function aboOf(o) {
  const p = o && o.protection;
  if (!p || p === "none") return null;
  const c = cur(o), amt = Number(o.protAmount) || 0;
  if (p === "lifetime") return { kind: p, short: "Lifetime", label: "Lebenslanger Schutz", price: amt ? money(amt, c) + " einmalig" : "", recurring: false };
  return { kind: p, short: p === "yearly" ? "Jahresabo" : "Abo", label: p === "monitor" ? "Schutz-Abo + tägliche Überwachung" : p === "yearly" ? "Schutz-Jahresabo (inkl. Monitoring)" : "Schutz-Abo", price: amt ? money(amt, c) + (p === "yearly" ? " / Jahr" : " / Monat") : "", next: amt ? "danach " + money(amt, c) + (p === "yearly" ? " / Jahr" : " / Monat") : "", recurring: true };
}

/** Kunde will mit Wise/PayPal zahlen (Rabatt-Abfrage bzw. Fragebogen) → 10 % Rabatt. Wie payPrefName im alten Admin. */
export function payPrefOf(o) {
  if (!o) return null;
  if (o.payPref === "wise") return "Wise";
  if (o.payPref === "paypal" || o.paypal) return "PayPal";
  return null;
}
