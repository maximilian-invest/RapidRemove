/* RapidRemove — Bestellung an das ops-Backend übergeben (Browser-seitig).
 *
 * Schickt die Wizard-Bestellung an den /order-Endpunkt des ops-Servers, der
 * daraufhin die bestehende Auftragsbestätigung an den Kunden sendet und eine
 * interne Benachrichtigung auslöst. Die ops-URL kommt aus der Build-Variable
 * NEXT_PUBLIC_OPS_URL. Ohne diese Variable bleibt der Wizard im Demo-Modus
 * (keine Mail, nur Danke-Screen) – die Seite funktioniert also auch ohne
 * laufendes Backend.
 */
const OPS = (process.env.NEXT_PUBLIC_OPS_URL || "").replace(/\/+$/, "");

/** true, wenn ein ops-Backend konfiguriert ist. */
export function opsEnabled() {
  return !!OPS;
}

/** Übergibt die Bestellung an das ops-Backend. No-op (skipped), wenn keine URL gesetzt ist. */
/** PayPal/Wise −10 % je Kategorie an? (Admin → Einstellungen). Standard: an; bei Fehler an (Server prüft ohnehin nach). */
let discCache = null;
export async function fetchPayDiscount() {
  if (!OPS) return { reviews: true, profiles: true };
  if (discCache) return discCache;
  try {
    const r = await fetch(OPS + "/pay-discount").then((x) => x.json());
    discCache = { reviews: r.reviews !== false, profiles: r.profiles !== false };
  } catch (e) { discCache = { reviews: true, profiles: true }; }
  return discCache;
}

/* Preis nach Land × Branche (06.11.2026): Frisch-Preis je Bewertung (199/249/309) für dieses Profil – und für diese E-Mail
   (Bestandskunden zahlen weiter 199). Server entscheidet; ohne Antwort bleibt der Standardpreis (null). */
const fpCache = new Map();
/** { fresh: Preis je Bewertung, pp: Profil-Löschung zum Premium-Preis } – oder null ohne Antwort. */
export async function fetchPriceQuote({ placeId = "", placeType = "", placeTypes = [], country = "", email = "", link = "", reviews = null } = {}) {
  if (!OPS) return null;
  const em = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email || "").trim()) ? String(email).trim().toLowerCase() : "";
  const key = [placeId, placeType, country, em, link, reviews == null ? "" : reviews].join("|");
  if (fpCache.has(key)) return fpCache.get(key);
  const pr = fetch(OPS + "/price-quote", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ placeId, placeType, placeTypes: Array.isArray(placeTypes) ? placeTypes.slice(0, 12) : [], country, email: em, link: String(link || "").slice(0, 500), ...(reviews == null ? {} : { reviews: Number(reviews) || 0 }) }) })
    .then((r) => r.json()).then((j) => (j && j.ok && Number(j.fresh) > 0 ? { fresh: Number(j.fresh), pp: j.pp === true, big: j.big === true, rc: Number.isFinite(Number(j.rc)) && j.rc != null ? Number(j.rc) : null } : null)).catch(() => null);
  fpCache.set(key, pr);
  const v = await pr;
  if (v == null) fpCache.delete(key);
  return v;
}
export async function fetchFreshPrice(o = {}) { const q = await fetchPriceQuote(o); return q ? q.fresh : null; }

export async function submitOrder(payload) {
  if (!OPS) return { ok: false, skipped: true };
  const res = await fetch(OPS + "/order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {}),
  });
  if (!res.ok) throw new Error("order " + res.status);
  return res.json().catch(() => ({ ok: true }));
}

/** Sendet eine Kontaktformular-Nachricht ans ops-Backend (mailt an das Team). */
export async function submitContact(payload) {
  if (!OPS) return { ok: false, skipped: true };
  const res = await fetch(OPS + "/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {}),
  });
  if (!res.ok) throw new Error("contact " + res.status);
  return res.json().catch(() => ({ ok: true }));
}

/** Protokolliert eine Profil-Prüfung (Lead) im ops-Backend. No-op ohne URL. */
export async function submitCheck(payload) {
  if (!OPS) return { ok: false, skipped: true };
  const res = await fetch(OPS + "/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload || {}),
  });
  if (!res.ok) throw new Error("check " + res.status);
  return res.json().catch(() => ({ ok: true }));
}

/** Danke-Seite: selbst angegebene Herkunft (google | ai | referral | social | other). No-op ohne URL. */
export async function submitOrderSource(orderId, src) {
  if (!OPS || !orderId || !src) return { ok: false, skipped: true };
  const res = await fetch(OPS + "/order-source", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId, src }),
  });
  if (!res.ok) throw new Error("order-source " + res.status);
  return res.json().catch(() => ({ ok: true }));
}

/** Speichert die Fragebogen-Antworten (5 Ja/Nein) zu einer Bestellung. No-op ohne URL. */
export async function submitOrderForm(orderId, form) {
  if (!OPS || !orderId) return { ok: false, skipped: true };
  const res = await fetch(OPS + "/order-form", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId, form: form || {} }),
  });
  if (!res.ok) throw new Error("order-form " + res.status);
  return res.json().catch(() => ({ ok: true }));
}

/** Minimal-Infos zur Bestellung für die öffentliche Fragebogen-Seite (Firma, ob schon ausgefüllt). */
export async function fetchOrderFormInfo(orderId) {
  if (!OPS || !orderId) return null;
  try {
    const res = await fetch(OPS + "/order-form-info", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (e) { return null; }
}

/** Bewertungs-Wizard: ist der SerpApi-Abruf am ops-Backend eingerichtet? */
export async function reviewsPickerEnabled() {
  if (!OPS) return false;
  try {
    const r = await fetch(OPS + "/reviews?probe=1");
    const d = await r.json();
    return !!(d && d.enabled);
  } catch (e) { return false; }
}

/** Lädt die neuesten Google-Bewertungen eines Profils (über ops → SerpApi). */
export async function fetchProfileReviews(placeId, lang) {
  if (!OPS) throw new Error("no ops");
  const res = await fetch(OPS + "/reviews?placeId=" + encodeURIComponent(placeId) + "&lang=" + encodeURIComponent(lang || "en"));
  const d = await res.json().catch(() => null);
  if (!res.ok || !d || !d.ok) throw new Error("reviews " + res.status);
  return Array.isArray(d.reviews) ? d.reviews : [];
}

/** Bewertungs-Link auflösen (Text, Sterne, Alter) → richtiger Preis schon beim Bestellen. placeId optional. Wirft Error mit .code. */
export async function findReviewByLink(placeId, link, lang) {
  if (!OPS) throw Object.assign(new Error("no ops"), { code: "fetch" });
  const res = await fetch(OPS + "/reviews/find", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ placeId: placeId || "", link, lang: lang || "en" }) });
  const d = await res.json().catch(() => null);
  if (!res.ok || !d || !d.ok) throw Object.assign(new Error((d && d.error) || "HTTP " + res.status), { code: (d && d.error) || "fetch" });
  return d.review;
}

/** Schriftliches Angebot anfordern (09.11.2026). Wirft bei Fehler (Status im Text). */
export async function requestOffer(payload) {
  if (!OPS) throw new Error("offer offline");
  const res = await fetch(OPS + "/offer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload || {}) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.ok) throw new Error("offer " + res.status + (j.error ? " " + j.error : ""));
  return j;
}
/** Angebot laden (Angebotsseite). peek=true zählt keinen Klick. null = nicht gefunden. */
export async function fetchOffer(id, t, peek) {
  if (!OPS || !id || !t) return null;
  const res = await fetch(OPS + "/offer-info?id=" + encodeURIComponent(id) + "&t=" + encodeURIComponent(t) + (peek ? "&peek=1" : ""));
  if (!res.ok) return null;
  const j = await res.json().catch(() => null);
  return j && j.ok ? j : null;
}
