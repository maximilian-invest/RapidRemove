/* Tests Herkunft (KI-Kanäle, Altdaten) + Gleichlauf Website ↔ Backend.  Start: npx tsx src/attribution.test.ts */
import assert from "node:assert/strict";
import * as B from "./attribution";
// @ts-expect-error – Website-Variante (plain JS), muss exakt gleich ableiten
import * as W0 from "../../src/lib/attribution.js";
const W = ((W0 as { default?: unknown }).default || W0) as unknown as typeof B;

let n = 0;
const ok = (name: string, fn: () => void) => { fn(); n++; console.log("✓", name); };
const d = (a: Record<string, unknown>, extra: Record<string, unknown> = {}) => B.deriveSource({ attribution: a, ...extra });

ok("ChatGPT organisch über utm_source=chatgpt.com", () => assert.deepEqual(d({ utm_source: "chatgpt.com" }), { kind: "chatgpt", label: "ChatGPT" }));
ok("ChatGPT Ads über Paid-Medium", () => {
  for (const m of ["cpc", "ppc", "paid", "ads", "CPC"]) assert.deepEqual(d({ utm_source: "chatgpt", utm_medium: m }), { kind: "chatgpt_ads", label: "ChatGPT Ads" });
  assert.equal(d({ utm_source: "chatgpt.com", utm_medium: "referral" }).kind, "chatgpt");
});
ok("ChatGPT über Referrer", () => {
  assert.equal(d({ referrer: "chatgpt.com" }).kind, "chatgpt");
  assert.equal(d({ referrer: "chat.openai.com" }).kind, "chatgpt");
  assert.equal(d({ referrer: "https://www.openai.com/x" }).kind, "chatgpt");
});
ok("Andere KI mit Label", () => {
  assert.deepEqual(d({ referrer: "perplexity.ai" }), { kind: "ai", label: "Perplexity" });
  assert.deepEqual(d({ referrer: "www.perplexity.ai" }), { kind: "ai", label: "Perplexity" });
  assert.deepEqual(d({ referrer: "claude.ai" }), { kind: "ai", label: "Claude" });
  assert.deepEqual(d({ referrer: "copilot.microsoft.com" }), { kind: "ai", label: "Copilot" });
  assert.deepEqual(d({ referrer: "grok.com" }), { kind: "ai", label: "Grok" });
  assert.deepEqual(d({ referrer: "x.ai" }), { kind: "ai", label: "Grok" });
  assert.deepEqual(d({ utm_source: "perplexity" }), { kind: "ai", label: "Perplexity" });
});
ok("gemini.google.com ist KI, nicht Google organisch", () => {
  assert.deepEqual(d({ referrer: "gemini.google.com" }), { kind: "ai", label: "Gemini" });
  assert.deepEqual(d({ referrer: "google.com" }), { kind: "organic", label: "Google (organisch)" });
  assert.deepEqual(d({ referrer: "google.at" }), { kind: "organic", label: "Google (organisch)" });
});
ok("KI-Referrer schlägt allgemeine UTM", () => assert.equal(d({ utm_source: "newsletter", referrer: "chatgpt.com" }).kind, "chatgpt"));
ok("Keine Fehltreffer", () => {
  assert.equal(d({ referrer: "max.ai.example.com" }).kind, "referral");
  assert.equal(d({ referrer: "notopenai.com" }).kind, "referral");
  assert.equal(d({ referrer: "bing.com" }).kind, "organic");
});
ok("Klick-IDs und Affiliate bleiben vorne", () => {
  assert.equal(d({ utm_source: "chatgpt.com", gclid: "x" }).kind, "google_ads");
  assert.equal(d({ referrer: "chatgpt.com" }, { affiliate: "abc" }).kind, "affiliate");
  assert.equal(d({ utm_source: "google", utm_medium: "cpc" }).kind, "google_ads");
  assert.equal(d({ utm_source: "facebook" }).kind, "meta_ads");
  assert.deepEqual(d({ utm_source: "newsletter", utm_medium: "email" }), { kind: "utm", label: "Newsletter / email" });
  assert.deepEqual(d({}), { kind: "direct", label: "Direkt" });
});
ok("Altdaten aus Spalten (Prüfung als „UTM“ gespeichert)", () => {
  assert.deepEqual(B.sourceOfRecord({ source: "utm", utm_source: "chatgpt.com" }), { kind: "chatgpt", label: "ChatGPT" });
  assert.deepEqual(B.sourceOfRecord({ source: "organic", referrer: "gemini.google.com" }), { kind: "ai", label: "Gemini" });
  assert.equal(B.sourceOfRecord({ source: "google_ads", click_id: "gclid:abc" })!.kind, "google_ads");
  assert.equal(B.sourceOfRecord({ attribution: { utm_source: "chatgpt.com" }, source: "utm" })!.kind, "chatgpt");
  assert.deepEqual(B.sourceOfRecord({ source: "meta_ads" }), { kind: "meta_ads", label: "Meta Ads" }); // nur Kürzel
  assert.equal(B.sourceOfRecord({}), null);
  assert.deepEqual(B.sourceOfRecord({ source: "dashboard" }), { kind: "dashboard", label: "Kunden-Dashboard" });
  assert.deepEqual(B.sourceOfRecord({ source: "admin" }), { kind: "admin", label: "Manuell (Admin)" });
});
ok("Website und Backend leiten identisch ab", () => {
  const cases: Record<string, unknown>[] = [
    { utm_source: "chatgpt.com" }, { utm_source: "chatgpt", utm_medium: "cpc" }, { utm_source: "ChatGPT", utm_medium: "Ads" },
    { referrer: "gemini.google.com" }, { referrer: "claude.ai" }, { referrer: "perplexity.ai" }, { referrer: "google.de" },
    { utm_source: "google", utm_medium: "cpc" }, { gclid: "1" }, { msclkid: "1" }, { fbclid: "1" }, { ttclid: "1" },
    { utm_source: "tiktok" }, { utm_source: "newsletter" }, { referrer: "duckduckgo.com" }, { referrer: "foo.com" }, {},
    { utm_source: "openai", utm_medium: "paid" }, { referrer: "copilot.microsoft.com" }, { referrer: "x.ai" },
  ];
  for (const a of cases) {
    assert.deepEqual(W.deriveSource({ attribution: a }), B.deriveSource({ attribution: a }), JSON.stringify(a));
    assert.deepEqual(W.aiSourceOf(a), B.aiSourceOf(a), JSON.stringify(a));
  }
  const recs: B.SourceRecord[] = [
    {}, { source: "utm", utm_source: "chatgpt.com" }, { source: "organic", referrer: "gemini.google.com" }, { source: "direct" },
    { source: "meta_ads" }, { click_id: "gclid:abc" }, { source: "chat" }, { affiliate: "x" }, { attribution: { utm_source: "perplexity" } },
  ];
  for (const r of recs) assert.deepEqual(W.sourceOfRecord(r), B.sourceOfRecord(r), JSON.stringify(r));
  assert.deepEqual(W.SOURCE_KIND_LABEL, B.SOURCE_KIND_LABEL);
  assert.deepEqual(W.AI_KINDS, B.AI_KINDS);
});
console.log(`\n${n} Tests ok`);
