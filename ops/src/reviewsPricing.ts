/* Einzelbewertungs-Produkt: Preislogik (synchron mit src/lib/pricing.js der Website).
 * 179 je Bewertung (€ und $), +50 für Bewertungen älter als 4 Wochen,
 * Mengenrabatt: ab 3 −10 %, ab 5 −15 %, ab 10 −30 %. */
export const REVIEW_BASE = 179;
export const REVIEW_OLD_SURCHARGE = 50;
export const reviewDiscountPct = (n: number) => (n >= 10 ? 30 : n >= 5 ? 15 : n >= 3 ? 10 : 0);

/** Reine Sternebewertungen ohne Text: Spezialverfahren (Software), Festpreis, kein Altersaufschlag.
 *  Zahlung: voller Betrag im Voraus bei Annahme (99 % Erfolg, sonst Erstattung nach spätestens 14 Tagen)
 *  → in der Abrechnung nach der Löschung (mode "rest") kostet sie nichts mehr. */
export const REVIEW_NOTEXT_PRICE = 300;
export const REVIEW_NOTEXT_HALF = REVIEW_NOTEXT_PRICE / 2; // alt (50/50), nur noch für Bestandsfälle

/* ---- Preismodell 2 (16.10.2026, Maximilian): nur noch ZWEI Preise je Bewertung, gleicher Zahlenwert in € und $ ----
 *  179 = frisch: höchstens 28 Tage alt UND mit Text (16.–22.10.2026 bestellt: 99 – siehe PRICE_V2_FRESH_LEGACY)
 *  250 = alles andere (älter, ohne Text, Software) – der Kunde sieht keinen eigenen Software-Preis mehr.
 *  Intern bleibt die Einstufung std/legal/sw (Partnerpreis!). Neue Bewertungen bekommen bei der Bestellung lp (Listenpreis)
 *  festgeschrieben; Bestandsaufträge ohne lp laufen unverändert nach Preismodell 1 (179/+50/300).
 *  Mengenrabatt gilt auf lp wie bisher. Express (+100 je Bewertung, nur 250er): x = bestellt; abgerechnet nur, wenn die
 *  Bewertung innerhalb von EXPRESS_CUSTOMER_H Stunden ab Express-Start gelöscht wurde (xOk) – sonst entfällt der Aufschlag. */
/* Preisänderung (23.10.2026, Maximilian): frisch wieder 179 (€ und $). Bereits bestellte Bewertungen behalten ihr
 *  festgeschriebenes lp = 99 und werden beim Einzug (autopay, Ersatz-Zahlungslinks) weiter mit 99 abgerechnet. */
/* Preisänderung (05.11.2026, Maximilian): frisch 179 → 199 (€ und $). Bestellt bis 05.11.2026 behalten ihr lp = 179. */
export const PRICE_V2_FRESH = 199;
/** Alter Frisch-Preis (bestellt 16.–22.10.2026): nur noch für gespeicherte lp von Bestandsaufträgen gültig, nie für neue Bestellungen. */
export const PRICE_V2_FRESH_LEGACY = 99;
/** Frisch-Preis 23.10.–05.11.2026: nur noch für gespeicherte lp von Bestandsaufträgen. */
export const PRICE_V2_FRESH_LEGACY2 = 179;
/** Alle früheren Frisch-Preise, die als gespeichertes lp weiter gelten. */
export const PRICE_V2_FRESH_LEGACIES: readonly number[] = [PRICE_V2_FRESH_LEGACY2, PRICE_V2_FRESH_LEGACY];
export const PRICE_V2_OTHER = 250;
/* Preis nach Land × Branche (06.11.2026, Maximilian) – nur Einzelbewertungen, nur NEUKUNDEN:
 *  Land des Google-Profils: USA, Kanada, UK, Australien, Schweiz, Norwegen, Dänemark, Schweden, Japan → 249, sonst 199.
 *  Premium-Branche (industry.ts: Gastro, Hotel, Ärzte/Kliniken, Anwälte, Immobilien, Autohäuser, Finanz/Versicherung) → +25 %,
 *  auf eine Zahl mit 9 am Ende gerundet: 199 → 249, 249 → 309. Gleicher Zahlenwert in € und $.
 *  Bestandskunden (E-Mail hat schon einen Auftrag oder ein Kundenkonto) zahlen weiter PRICE_V2_FRESH (199) – Server entscheidet.
 *  Der gewählte Preis wird je Bewertung als lp festgeschrieben (wie bisher) → Abrechnung, Dashboard, Admin unverändert. */
export const REVIEW_HIGH_COUNTRIES: readonly string[] = ["US", "CA", "GB", "AU", "CH", "NO", "DK", "SE", "JP"];
export const REVIEW_HIGH_PRICE = 249;
/** USA (03.12.2026, Maximilian): pauschal 500 je gelöschter Bewertung (auch Premium-Branchen), nur Neukunden. */
export const REVIEW_US_PRICE = 500;
export const PREMIUM_PCT = 25;
/** Auf die nächste Zahl mit 9 am Ende runden (248,75 → 249, 311,25 → 309). */
export const round9 = (v: number): number => Math.round((v + 1) / 10) * 10 - 1;
/** Frisch-Preis je Bewertung für Neukunden: 199 / 249 / 309, USA 500. */
export function freshPriceFor(country: string | null | undefined, premium: boolean): number {
  if (String(country || "").toUpperCase() === "US") return REVIEW_US_PRICE;
  const base = REVIEW_HIGH_COUNTRIES.includes(String(country || "").toUpperCase()) ? REVIEW_HIGH_PRICE : PRICE_V2_FRESH;
  return premium ? round9((base * (100 + PREMIUM_PCT)) / 100) : base;
}
/** Alle Frisch-Listenpreise für neue Bestellungen (Basis, Land, Premium, Land+Premium). */
export const PRICE_V2_FRESH_TIERS: readonly number[] = [...new Set([PRICE_V2_FRESH, freshPriceFor("CA", false), freshPriceFor("AT", true), freshPriceFor("CA", true), REVIEW_US_PRICE])];

/* ---- Profil-Löschung nach Branche (06.11.2026, Maximilian) – synchron mit src/lib/pricing.js ----
 *  Premium-Branche (industry.ts) +25 %, auf 9 gerundet: Löschung 450 € → 559 €, $495 → $619; Löschen + Neustart 850 € → 1.059 €, $950 → $1.189.
 *  Kein Länderaufschlag (Währung wie bisher: USD = "US", sonst EUR). Bestandskunden: alter Preis. Express +149 bleibt gleich.
 *  orders.amount = NUR die Leistung (ohne Express); Express steht in raw.expressAmount (so rechnen Autopay, Admin, Dashboard). */
export type ProfileService = "remove" | "reset";
export const PROFILE_BASE: Record<ProfileService, { eur: number; usd: number }> = { remove: { eur: 450, usd: 495 }, reset: { eur: 850, usd: 950 } };
export const PROFILE_EXPRESS_FEE = 149;
/** Schutz-Preise (06.11.2026): monatlich 29,90 bzw. jährlich 299 (beide inkl. Monitoring), lebenslang 990; „monitor" 69,90 nur Bestand.
 *  Netto, gleicher Zahlenwert in € und $. Laufende Abos behalten ihren alten Preis (Stripe-Preis je Abo). */
export const PROTECTION_PRICES: Record<string, number> = { monthly: 29.9, yearly: 299, lifetime: 990, monitor: 69.9 };
export const protectionInterval = (prot: string): "month" | "year" | "once" => (prot === "yearly" ? "year" : prot === "lifetime" ? "once" : "month");
/** Großprofil (16.12.2026, Maximilian): Profile mit MEHR als 500 Bewertungen sind bei Google oft sehr schwer zu löschen → eigener
 *  Festpreis für alle (auch Bestandskunden, kein Branchenaufschlag), kein Express, keine PayPal/Wise-Vorauszahlung. Bis 500: alles wie bisher.
 *  Anzahl kommt vom Server (Google Places userRatingCount). Synchron mit src/lib/pricing.js. */
export const BIG_PROFILE_MIN = 501;
export const PROFILE_BIG: Record<ProfileService, { eur: number; usd: number }> = { remove: { eur: 1990, usd: 2190 }, reset: { eur: 2490, usd: 2690 } };
export const isBigProfile = (reviews: unknown): boolean => Number(reviews) >= BIG_PROFILE_MIN;
export function profilePriceFor(service: string, cur: string, premium: boolean, big = false): number {
  const svc = (service === "reset" ? "reset" : "remove") as ProfileService, c = cur === "usd" ? "usd" : "eur";
  if (big) return PROFILE_BIG[svc][c];
  const b = PROFILE_BASE[svc][c];
  return premium ? round9((b * (100 + PREMIUM_PCT)) / 100) : b;
}
/* ---- Black Friday (28.11.2026, Maximilian): −25 % auf alles Einmalige bis So. 29.11.2026 23:59 Wiener Zeit ----
 *  Gilt für NEUE Bestellungen in diesem Zeitraum: Profil-Löschung/Neustart (orders.amount) und Einzelbewertungen (cp je Bewertung).
 *  Express-Aufschlag und Schutz bleiben beim normalen Preis (Zahlungslink-Erkennung hängt an 149 / 990).
 *  PayPal/Wise-Vorauszahlung ist bis Mo. 30.11.2026 20:00 Wiener Zeit ausgesetzt (Rabatte nicht stapeln). Synchron mit src/lib/pricing.js. */
export const BF_PCT = 25;
export const BF_END_MS = Date.parse("2026-11-29T22:59:59Z");      // So. 29.11.2026 23:59:59 Wien (MEZ = UTC+1)
export const PP_PAUSE_END_MS = Date.parse("2026-11-30T19:00:00Z"); // Mo. 30.11.2026 20:00 Wien
export const bfActive = (now = Date.now()): boolean => now <= BF_END_MS;
export const ppPaused = (now = Date.now()): boolean => now <= PP_PAUSE_END_MS;
export const bfPrice = (v: number): number => Math.round((Number(v) || 0) * (100 - BF_PCT) / 100);
/** Alle Listenpreise der Profil-Leistungen (Standard + Premium + Großprofil, € und $). */
export const PROFILE_LIST_PRICES: readonly number[] = [...new Set((["remove", "reset"] as const).flatMap((s) => (["eur", "usd"] as const).flatMap((c) => [profilePriceFor(s, c, false), profilePriceFor(s, c, true), profilePriceFor(s, c, false, true)])))];
/** Black-Friday-Preise der Profil-Leistungen (Listenpreis −25 %, gerundet) – bleiben dauerhaft „bekannt“, damit Zahlungslinks/Erkennung
 *  auch für spätere Mahnungen dieser Aufträge funktionieren. */
export const PROFILE_PROMO_PRICES: readonly number[] = PROFILE_LIST_PRICES.map(bfPrice);
export const PROFILE_KNOWN_PRICES: readonly number[] = [...PROFILE_LIST_PRICES, ...PROFILE_PROMO_PRICES];
/** Einmalbetrag einer Profil-Bestellung (Leistung + Express). Ältere Bestellungen speicherten amount schon INKL. Express
 *  (Wizard bis 06.11.2026) → dann nicht doppelt zählen. */
export function profileOneTime(amount: number, express: boolean, expressAmount: number): number {
  const a = Number(amount) || 0, x = express ? Number(expressAmount) || 0 : 0;
  if (!x) return a;
  if (!PROFILE_KNOWN_PRICES.includes(a) && PROFILE_KNOWN_PRICES.includes(Math.round((a - x) * 100) / 100)) return a; // Altbestand: Express schon drin
  return Math.round((a + x) * 100) / 100;
}
/* Pause (05.11.2026, Maximilian): Bewertungen älter als 4 Wochen und ohne Text (= alle 250er, damit auch Express) werden
 *  für den Rest von 2026 NICHT mehr neu angenommen – Kunden sehen „Wieder verfügbar ab Januar 2027".
 *  Bestandsaufträge (schon gespeicherte 250er) laufen unverändert weiter. Admin darf weiterhin manuell anlegen. */
export const REVIEWS_OTHER_PAUSED = true;
/** Neue Bewertung nicht bestellbar (Pause)? old/nt/sw oder days ≥ 28 (= Google zeigt „vor 4 Wochen"). */
export const isPausedReview = (it: { old?: boolean; nt?: boolean; sw?: boolean; days?: number | null } | null | undefined): boolean => {
  if (!REVIEWS_OTHER_PAUSED || !it) return false;
  const d = Number(it.days);
  return !!(it.old || it.nt || it.sw) || (it.days !== null && it.days !== undefined && Number.isFinite(d) && d >= 28);
};
export const EXPRESS_FEE = 100;
export const EXPRESS_CUSTOMER_H = 30; // Zusage an den Kunden (Start Mo 0:00 – Fr 12:00 Wiener Zeit)
export const EXPRESS_PARTNER_BUFFER_H = 6; // Partner hat immer 6 Std. weniger als dem Kunden zugesagt
/** @deprecated nur noch für Altstellen – Partner-Frist kommt aus expressPartnerDue(). */
export const EXPRESS_PARTNER_H = EXPRESS_CUSTOMER_H - EXPRESS_PARTNER_BUFFER_H;
/* Express-Frist (Entscheidung Maximilian 17.10.2026): Express am Wochenende nicht verfügbar.
 *  Start Mo 0:00 – Fr 12:00 (Wiener Zeit) → Kunde: gelöscht innerhalb von 30 Std.
 *  Start Fr 12:00 – So 24:00 → Kunde: „sicher gelöscht bis Dienstag 24:00“ (= Mittwoch 0:00 Wiener Zeit).
 *  Partner bekommt immer 6 Std. weniger. Start = Aufgabe beim Partner angelegt (partner_tasks.express_at). */
const VIE = "Europe/Vienna";
const vieFmt = new Intl.DateTimeFormat("en-US", { timeZone: VIE, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short" });
const WD: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
function vieParts(ms: number) {
  const o: Record<string, string> = {};
  for (const x of vieFmt.formatToParts(new Date(ms))) o[x.type] = x.value;
  return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, s: +o.second, wd: WD[o.weekday] ?? 0 };
}
const vieOffset = (ms: number) => { const p = vieParts(ms); return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000; };
/** Wiener Ortszeit → UTC-Millisekunden (Sommer-/Winterzeit korrekt). */
function vieToUtc(y: number, m: number, d: number, h = 0, mi = 0): number {
  const guess = Date.UTC(y, m - 1, d, h, mi);
  let t = guess - vieOffset(guess);
  t = guess - vieOffset(t);
  return t;
}
/** Wochenend-Regel aktiv? (Start Fr ab 12:00 bis So 24:00, Wiener Zeit) */
/* Express-Zeitfenster (07.12.2026, Maximilian): Express (Profil + Bewertungen) Zeitfenster (Wiener Zeit) – derzeit 0–24, also rund um die Uhr; Versprechen 6–12 h.
   Synchron mit src/lib/pricing.js. Außerhalb ignorieren /order, Nachbestellungen und der Chat einen Express-Wunsch. */
export const EXPRESS_OPEN_FROM = 0;
export const EXPRESS_OPEN_TO = 24; // 07.12.2026 13:40: Express (6–12 h) wieder rund um die Uhr – Zeitfenster ruht
export function expressHoursOpen(ms: number = Date.now()): boolean { const h = vieParts(ms).h; return h >= EXPRESS_OPEN_FROM && h < EXPRESS_OPEN_TO; }
export function expressWeekend(startMs: number): boolean {
  const p = vieParts(startMs);
  return p.wd === 6 || p.wd === 0 || (p.wd === 5 && p.h >= 12);
}
/** Zusage an den Kunden: gelöscht bis … (UTC-Millisekunden). */
export function expressCustomerDueMs(startMs: number): number {
  if (!expressWeekend(startMs)) return startMs + EXPRESS_CUSTOMER_H * 3600_000;
  const p = vieParts(startMs);
  const toWed = (3 - p.wd + 7) % 7; // Fr → 5, Sa → 4, So → 3 Tage bis Mittwoch 0:00 (= Dienstag 24:00)
  return vieToUtc(p.y, p.m, p.d + toWed, 0, 0);
}
/** Frist beim Partner = Kunden-Zusage − 6 Std. */
export const expressPartnerDueMs = (startMs: number): number => expressCustomerDueMs(startMs) - EXPRESS_PARTNER_BUFFER_H * 3600_000;
const isoOrNull = (v: string | null | undefined, f: (ms: number) => number) => { const a = Date.parse(String(v || "")); return Number.isFinite(a) ? new Date(f(a)).toISOString() : null; };
export const expressCustomerDue = (startIso: string | null | undefined) => isoOrNull(startIso, expressCustomerDueMs);
export const expressPartnerDue = (startIso: string | null | undefined) => isoOrNull(startIso, expressPartnerDueMs);
/** fresh = Frisch-Preis dieses Auftrags (Land × Branche, siehe freshPriceFor); Standard 199. */
export const listPriceV2 = (it: { old?: boolean; nt?: boolean; sw?: boolean; text?: string | null; rating?: number | null; days?: number | null }, fresh: number = PRICE_V2_FRESH): number => {
  const days = Number(it.days);
  const old = it.old === true || (Number.isFinite(days) && it.days !== null && it.days !== undefined && days >= 28);
  return it.nt || it.sw || old ? PRICE_V2_OTHER : (PRICE_V2_FRESH_TIERS.includes(fresh) ? fresh : PRICE_V2_FRESH);
};
/** Frisch-Preis (199/249/309/500 neu, 179/99 Bestand)? */
export const isFreshLp = (v: number): boolean => PRICE_V2_FRESH_TIERS.includes(v) || PRICE_V2_FRESH_LEGACIES.includes(v);
/** Listenpreis einer gespeicherten Bewertung (0 = Bestandsauftrag, Preismodell 1). 99/179 bleiben für Bestandsaufträge gültig. */
export const lpOf = (it: { lp?: unknown } | null | undefined): number => { const v = Number(it?.lp); return isFreshLp(v) || v === PRICE_V2_OTHER ? v : 0; };
/** Express-Zusage eingehalten? (gelöscht bis zur Kunden-Frist: 30 Std. bzw. Di 24:00 bei Wochenend-Start) */
export function expressMet(startIso: string | null | undefined, removedIso: string | null | undefined): boolean {
  const a = Date.parse(String(startIso || "")), b = Date.parse(String(removedIso || ""));
  return Number.isFinite(a) && Number.isFinite(b) && b >= a - 60_000 && b <= expressCustomerDueMs(a);
}

/** cp = individueller Nettopreis je Bewertung (im Admin festgelegt): ersetzt Grundpreis, Altersaufschlag und Mengenrabatt.
 *  Genau dieser Betrag wird bei Löschung in Rechnung gestellt (netto, allfällige USt obendrauf – AGB 6.1). */
/** due = Software-Fall NICHT vorab bezahlt (seit 10/2026 Standard: Abbuchung erst bei Erfolg) → zählt auch in „rest" voll. */
export type PricedItem = { old?: boolean; nt?: boolean; sw?: boolean; cp?: number; due?: boolean; lp?: number; x?: boolean; xOk?: boolean };
export const cpOf = (it: { cp?: unknown } | null | undefined): number => { const v = Number(it?.cp); return Number.isFinite(v) && v > 0 && v < 100000 ? Math.round(v * 100) / 100 : 0; };

/** Verfahren je Bewertung (Partner-Regel, 10/2026):
 *  - "sw"    Software, voller Betrag im Voraus: ohne Text (alle Länder) und älter als 4 Wochen mit Text aus den USA
 *            → Google entfernt die in der Regel nicht von Hand.
 *  - "legal" Rechtliche Meldung: älter als 4 Wochen mit Text, andere Länder → 90 %+ Erfolg, Zahlung nach Löschung;
 *            was danach bleibt, geht nur noch per Software (Partner setzt „software" → Angebot im Dashboard).
 *  - "std"   bis 4 Wochen alt, mit Text → Zahlung nach Löschung. */
export type ReviewMethod = "sw" | "legal" | "std";
export const isSwItem = (it: PricedItem | null | undefined) => !!it && (!!it.nt || !!it.sw);
export function reviewMethod(it: { old?: boolean; nt?: boolean; sw?: boolean; text?: string; days?: number }, country: string): ReviewMethod {
  if (it.nt || it.sw) return "sw";
  const old = it.old === true || (Number.isFinite(Number(it.days)) && Number(it.days) >= 28);
  if (!old) return "std";
  return String(country || "").toUpperCase() === "US" ? "sw" : "legal";
}

/** Betrag in der Währung der Bestellung ("$179" / "179 €", Cent nur wenn nötig). */
export const fmtReviewMoney = (v: number, cur: string) => {
  const o = { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 };
  return cur === "usd" ? `$${v.toLocaleString("en-US", o)}` : `${v.toLocaleString("de-DE", o)} €`;
};

/** rateBasis: Anzahl, nach der sich der Mengenrabatt richtet (Standard: items.length).
 *  Bei Einzelabrechnung pro Bewertung = Anzahl der beauftragten Bewertungen → der
 *  Rabatt wird anteilig auf jede einzeln abgerechnete Bewertung verteilt. */
/** mode "rest": Abrechnung nach der Löschung → Bewertungen ohne Text sind schon voll bezahlt (0). */
/** Chat-Rabatt (Website-Chat, max. 10 %) – gilt NICHT zusätzlich zu PayPal/Wise: dann zählt nur PayPal/Wise (payPctOf).
 *  Zum Mengenrabatt: der höhere zählt (minPct in quoteReviews). */
export function chatPctOf(raw: unknown): number {
  const r = (raw || {}) as Record<string, unknown>;
  if (r.payPref === "wise" || r.payPref === "paypal") return 0;
  return Math.max(0, Math.min(10, Math.round(Number(r.chatPct) || 0)));
}
/** PayPal/Wise-Rabatt in Prozent (seit 25.11.2026 12,5 % + Vorauszahlung, vorher 10 %). */
export const PAY_DISC_PCT = 12.5;
/** PayPal/Wise gewählt → Rabatt ZUSÄTZLICH zum Mengenrabatt (09.10.2026, mit Maximilian: Rabatte addieren).
 *  Aufträge vor dem 25.11.2026 behalten ihre 10 % (raw.payPct fehlt → 10). */
export function payPctOf(raw: unknown): number {
  const r = (raw || {}) as Record<string, unknown>;
  if (r.payPref !== "wise" && r.payPref !== "paypal") return 0;
  const p = Number(r.payPct);
  return p > 0 ? p : 10;
}
export function quoteReviews(items: PricedItem[], cur: string, rateBasis?: number, mode: "full" | "rest" = "full", minPct = 0, payPct = 0) {
  const fmt = (v: number) => fmtReviewMoney(v, cur);
  const n = items.length;
  // Individuelle Preise (cp) zählen fest – ohne Aufschlag/Rabatt; der Rest nach Preisliste.
  const fixed = items.filter((it) => cpOf(it) > 0), std = items.filter((it) => !cpOf(it));
  // Preismodell 2: Bewertungen mit Listenpreis (lp) – wie normale Bewertungen abgerechnet (nach der Löschung, rabattiert).
  const v2 = std.filter((it) => lpOf(it) > 0), v1 = std.filter((it) => !lpOf(it));
  const nNt = v1.filter(isSwItem).length; // Software-Fälle (ohne Text + alte US-Bewertungen), Name historisch
  const nOld = v1.filter((it) => it && it.old && !isSwItem(it)).length;
  const nNew = v1.length - nOld - nNt;
  // n99 = Anzahl frischer Bewertungen (Name historisch): 179 neu, 99 Bestand – jede mit IHREM gespeicherten lp.
  const n99 = v2.filter((it) => isFreshLp(lpOf(it))).length, n250 = v2.length - n99;
  const nFreshNew = v2.filter((it) => lpOf(it) === PRICE_V2_FRESH).length, nFreshOld = n99 - nFreshNew;
  // Alle anderen Frischpreise (Land/Branche 249/309, Bestand 179/99) jeweils mit IHREM lp summieren.
  const freshOldLps = v2.map(lpOf).filter((v) => isFreshLp(v) && v !== PRICE_V2_FRESH);
  const subFreshOld = freshOldLps.reduce((a, b) => a + b, 0);
  // Express: „full" = bestellt (Maximalbetrag), „rest" = nur eingehaltene (xOk). Ohne Rabatt.
  const nX = v2.filter((it) => lpOf(it) === PRICE_V2_OTHER && it.x && (mode === "full" || it.xOk)).length;
  const xTotal = nX * EXPRESS_FEE;
  const ntUnit = mode === "rest" ? 0 : REVIEW_NOTEXT_PRICE;
  const nNtDue = mode === "rest" ? std.filter((it) => isSwItem(it) && it.due).length : 0; // nicht vorab bezahlt → jetzt fällig
  const subStd = nNew * REVIEW_BASE + nOld * (REVIEW_BASE + REVIEW_OLD_SURCHARGE) + nNt * ntUnit + nNtDue * REVIEW_NOTEXT_PRICE + nFreshNew * PRICE_V2_FRESH + subFreshOld + n250 * PRICE_V2_OTHER;
  const pct = std.length ? Math.max(reviewDiscountPct(Math.max(n, rateBasis || 0)), Math.max(0, Math.min(10, minPct || 0))) : 0; // Mengen- oder Chat-Rabatt, der höhere
  // Software-Fälle mit eigenem Preis sind (wie alle Software-Fälle) vorab bezahlt → in „rest" 0.
  const cpLines = new Map<number, number>();
  let cpTotal = 0, cpSw = 0;
  for (const it of fixed) {
    const v = mode === "rest" && isSwItem(it) && !it.due ? 0 : cpOf(it);
    cpTotal += v; if (isSwItem(it)) cpSw += cpOf(it);
    if (v) cpLines.set(v, (cpLines.get(v) || 0) + 1);
  }
  cpTotal = Math.round(cpTotal * 100) / 100;
  const subtotal = subStd + cpTotal + xTotal;
  const pay = Math.max(0, Math.min(PAY_DISC_PCT, payPct || 0)); // PayPal/Wise: auf den Betrag nach Mengen-/Chat-Rabatt
  const total = (pay ? Math.round(((Math.round((subStd * (100 - pct)) / 100) + cpTotal) * (100 - pay)) / 100) : Math.round((subStd * (100 - pct)) / 100) + cpTotal) + xTotal;
  // Vorauszahlung (voller Betrag) für Bewertungen ohne Text, bereits rabattiert. (Name „Deposit“ historisch.)
  const ntDeposit = Math.round(((Math.round((nNt * REVIEW_NOTEXT_PRICE * (100 - pct)) / 100) + cpSw) * (100 - pay)) / 100);
  const prices = [nNew ? fmt(REVIEW_BASE) : "", nOld ? fmt(REVIEW_BASE + REVIEW_OLD_SURCHARGE) : "", nNt && (ntUnit || nNtDue) ? fmt(REVIEW_NOTEXT_PRICE) : "", ...[...new Set(freshOldLps)].map(fmt), nFreshNew ? fmt(PRICE_V2_FRESH) : "", n250 ? fmt(PRICE_V2_OTHER) : "", ...[...cpLines.keys()].map(fmt)].filter(Boolean);
  let per = prices.length ? [...new Set(prices)].join(" / ") : fmt(v2.length || !v1.length ? PRICE_V2_FRESH : REVIEW_BASE);
  if (pct) per += ` (−${pct} %)`;
  if (pay) per += ` (−${pay} %)`;
  return { n, nOld, nNew, nNt, n99, n250, nX, xTotal, xFee: EXPRESS_FEE, nCp: fixed.length, cpLines: [...cpLines.entries()].map(([price, k]) => ({ price, n: k })), cpTotal, base: REVIEW_BASE, oldPrice: REVIEW_BASE + REVIEW_OLD_SURCHARGE, ntPrice: ntUnit, subtotal, pct, total, discount: Math.round((subtotal - total) * 100) / 100, ntDeposit, ntDepositStr: fmt(ntDeposit), per, totalStr: fmt(total), simple: nNew > 0 && nNew === n && pct === 0 && !pay && !xTotal, payPct: pay, nFreshNew, nFreshOld, freshOldLines: [...new Set(freshOldLps)].map((price) => ({ price, n: freshOldLps.filter((v) => v === price).length })) };
}
