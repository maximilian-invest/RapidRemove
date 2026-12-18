/* RapidRemove — OpenAI-Pixel (ChatGPT Ads Measurement Pixel, Pixel-ID SBVJreHc7kBriCmvTby6Pq). 18.12.2026.
 *
 * Wie das Meta-Pixel (lib/metaPixel.js): fail-closed. Ohne Marketing-Einwilligung (localStorage
 * rr_consent = "granted") wird oaiq.min.js gar nicht geladen und jedes Event läuft ins Leere.
 * Wird die Einwilligung später entzogen, schaltet oaiq("consent", false) das Pixel ab (löscht auch
 * seine Cookies __oppref/__obref).
 *
 * Events (Doku: developers.openai.com/ads/measurement-pixel):
 *   page_viewed   – jeder Seitenaufruf (auch Client-Navigation, s. components/OpenAIPixel.jsx)
 *   lead_created  – Gratis-Check abgeschickt (event_id = dieselbe ID wie beim Meta-Lead)
 *   order_created – Bestellung abgeschickt (event_id = Auftragsnummer, Betrag in Cent)
 * NIEMALS Firmenname, E-Mail, Telefon o. Ä. mitgeben (kein `user`-Objekt) – gleiche Regel wie bei Meta.
 * Debug-Ausgabe in der Konsole nur mit ?oaiq_debug=1 in der Adresse.
 */
import { hasMarketingConsent } from "@/lib/metaPixel";

export const OPENAI_PIXEL_ID = "SBVJreHc7kBriCmvTby6Pq";
let initialised = false;

const debugOn = () => { try { return new URLSearchParams(window.location.search).get("oaiq_debug") === "1"; } catch (e) { return false; } };

/** Lädt das SDK (nur mit Einwilligung). Rückgabe: true, wenn das Pixel bereit ist. */
export function initOpenAIPixel() {
  if (typeof window === "undefined") return false;
  if (!hasMarketingConsent()) {
    if (initialised && window.oaiq) { try { window.oaiq("consent", false); } catch (e) { /* ignore */ } }
    return false;
  }
  if (initialised) { try { window.oaiq("consent", true); } catch (e) { /* ignore */ } return !!window.oaiq; }
  initialised = true;
  try {
    /* eslint-disable */
    !function (w, d, s, u) { if (w.oaiq) return; var q = function () { q.q.push(arguments); }; q.q = []; w.oaiq = q; var j = d.createElement(s); j.async = 1; j.src = u; var f = d.getElementsByTagName(s)[0]; f.parentNode.insertBefore(j, f); }(window, document, "script", "https://bzrcdn.openai.com/sdk/oaiq.min.js");
    /* eslint-enable */
    window.oaiq("consent", true);
    window.oaiq("init", { pixelId: OPENAI_PIXEL_ID, debug: debugOn() });
    return true;
  } catch (e) {
    return false; // Ein Marketing-Skript darf die Seite nie zerlegen.
  }
}

function measure(event, data, opts) {
  if (typeof window === "undefined" || !hasMarketingConsent()) return false;
  if (!initOpenAIPixel() || !window.oaiq) return false;
  try { window.oaiq("measure", event, data, opts || {}); return true; } catch (e) { return false; }
}

export const oaiPageView = () => measure("page_viewed", { type: "contents" });
/** Gratis-Check abgeschickt. id = Lead-Ereignis-ID (dieselbe wie beim Meta-Pixel). */
export const oaiLead = (id) => measure("lead_created", { type: "customer_action" }, id ? { event_id: String(id) } : undefined);
/** Bestellung abgeschickt. value in Haupteinheit (z. B. 450 €) → Pixel erwartet Cent. */
export function oaiOrder(orderId, value, currency) {
  const amount = Math.round((Number(value) || 0) * 100);
  const data = amount > 0 ? { type: "contents", amount, currency: currency || "EUR" } : { type: "contents" };
  return measure("order_created", data, orderId ? { event_id: String(orderId) } : undefined);
}
