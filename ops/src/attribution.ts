/* Herkunft ableiten – Spiegel von src/lib/attribution.js (deriveSource, aiSourceOf, sourceOfRecord).
 * Das ops-Backend läuft eigenständig (Railway, Wurzel ops/) und kann die Website-Datei nicht laden.
 * attribution.test.ts prüft, dass beide Varianten für dieselben Eingaben dasselbe liefern –
 * bei jeder Änderung BEIDE Dateien anpassen.  Start: npx tsx src/attribution.test.ts */

export type Src = { kind: string; label: string };
type Attr = Record<string, unknown>;

const CLICK_IDS = ["gclid", "gbraid", "wbraid", "fbclid", "msclkid", "ttclid"];
const s = (v: unknown) => (v == null ? "" : String(v));
const cap = (x: string) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : x);

const AI_HOSTS: [string, string][] = [
  ["chatgpt.com", "chatgpt"], ["chat.openai.com", "chatgpt"], ["openai.com", "chatgpt"],
  ["perplexity.ai", "Perplexity"], ["claude.ai", "Claude"], ["gemini.google.com", "Gemini"],
  ["copilot.microsoft.com", "Copilot"], ["grok.com", "Grok"], ["x.ai", "Grok"],
];
const AI_WORDS: [string, string][] = [["chatgpt", "chatgpt"], ["openai", "chatgpt"], ["perplexity", "Perplexity"], ["claude", "Claude"], ["gemini", "Gemini"], ["copilot", "Copilot"], ["grok", "Grok"]];
const AI_PAID = ["cpc", "ppc", "paid", "ads", "paidsearch", "sea", "paid_social", "social_paid"];
const hostOf = (v: unknown) => s(v).trim().toLowerCase().replace(/^[a-z]+:\/\//, "").replace(/[/?#:].*$/, "").replace(/^www\./, "");
const aiHost = (v: unknown) => { const h = hostOf(v); if (!h) return ""; const m = AI_HOSTS.find(([d]) => h === d || h.endsWith("." + d)); return m ? m[1] : ""; };
const aiWord = (v: unknown) => { const x = s(v).toLowerCase(); if (!x) return ""; const m = AI_WORDS.find(([w]) => x.includes(w)); return m ? m[1] : ""; };
const aiResult = (who: string, paid: boolean): Src => (who === "chatgpt" ? (paid ? { kind: "chatgpt_ads", label: "ChatGPT Ads" } : { kind: "chatgpt", label: "ChatGPT" }) : { kind: "ai", label: who });

export function aiSourceOf(a: Attr | null | undefined): Src | null {
  const x = a || {};
  const um = s(x.utm_medium).toLowerCase();
  const fromUtm = aiHost(x.utm_source) || aiWord(x.utm_source);
  if (fromUtm) return aiResult(fromUtm, AI_PAID.includes(um));
  const fromRef = aiHost(x.referrer);
  if (fromRef) return aiResult(fromRef, false);
  return null;
}

const isCampaignTouch = (a: Attr) => !!a.utm_source || CLICK_IDS.some((k) => !!a[k]);

export function deriveSource(raw: Attr | null | undefined): Src {
  const r = raw || {};
  const a = ((r.attribution && typeof r.attribution === "object") ? r.attribution : {}) as Attr;
  if (r.affiliate || r.fprRef) return { kind: "affiliate", label: "Affiliate" };
  if (!CLICK_IDS.some((k) => !!a[k])) { const ai = aiSourceOf(a); if (ai) return ai; }
  const us = s(a.utm_source).toLowerCase();
  const um = s(a.utm_medium).toLowerCase();
  const paid = ["cpc", "ppc", "paid", "paidsearch", "sea", "paid_social", "social_paid"].includes(um);
  if (a.gclid || a.gbraid || a.wbraid || (us.includes("google") && paid)) return { kind: "google_ads", label: "Google Ads" };
  if (a.msclkid || (us.includes("bing") && paid)) return { kind: "ms_ads", label: "Microsoft Ads" };
  if (a.fbclid || us.includes("facebook") || us.includes("instagram") || us.includes("meta")) return { kind: "meta_ads", label: "Meta Ads" };
  if (a.ttclid || us.includes("tiktok")) return { kind: "tiktok_ads", label: "TikTok Ads" };
  if (a.utm_source) return { kind: "utm", label: cap(s(a.utm_source)) + (a.utm_medium ? " / " + s(a.utm_medium) : "") };
  const ref = s(a.referrer).toLowerCase();
  if (ref) {
    if (ref.includes("google.")) return { kind: "organic", label: "Google (organisch)" };
    if (/(bing|duckduckgo|ecosia|yahoo|qwant)\./.test(ref)) return { kind: "organic", label: "Suchmaschine (organisch)" };
    return { kind: "referral", label: "Verweis: " + s(a.referrer) };
  }
  return { kind: "direct", label: "Direkt" };
}

export const SOURCE_KIND_LABEL: Record<string, string> = {
  google_ads: "Google Ads", ms_ads: "Microsoft Ads", meta_ads: "Meta Ads", tiktok_ads: "TikTok Ads", affiliate: "Affiliate",
  chatgpt: "ChatGPT", chatgpt_ads: "ChatGPT Ads", ai: "Andere KI", organic: "Organisch", referral: "Verweis", utm: "UTM", direct: "Direkt",
  admin: "Manuell (Admin)", dashboard: "Kunden-Dashboard", chat: "Website-Chat",
};
export const AI_KINDS = ["chatgpt", "chatgpt_ads", "ai"];
const INTERNAL = ["admin", "dashboard", "chat"];
const isObj = (v: unknown): v is Attr => !!v && typeof v === "object" && !Array.isArray(v);

export type SourceRecord = { attribution?: unknown; utm_source?: unknown; utm_medium?: unknown; referrer?: unknown; click_id?: unknown; source?: unknown; affiliate?: unknown };

export function sourceOfRecord(rec: SourceRecord | null | undefined): Src | null {
  const r = rec || {};
  const stored = s(r.source).trim();
  if (INTERNAL.includes(stored)) return { kind: stored, label: SOURCE_KIND_LABEL[stored] };
  const a: Attr = { ...(isObj(r.attribution) ? r.attribution : {}) };
  if (!a.utm_source && r.utm_source) a.utm_source = s(r.utm_source);
  if (!a.utm_medium && r.utm_medium) a.utm_medium = s(r.utm_medium);
  if (!a.referrer && r.referrer) a.referrer = s(r.referrer);
  const ci = s(r.click_id);
  const k = ci.slice(0, ci.indexOf(":"));
  if (CLICK_IDS.includes(k) && !a[k]) a[k] = ci.slice(k.length + 1) || "1";
  const hasData = !!(r.affiliate || isCampaignTouch(a) || a.referrer);
  if (!hasData && !stored) return null;
  const d = deriveSource({ attribution: a, affiliate: s(r.affiliate) });
  if (d.kind === "direct" && stored && stored !== "direct" && SOURCE_KIND_LABEL[stored]) return { kind: stored, label: SOURCE_KIND_LABEL[stored] };
  return d;
}
