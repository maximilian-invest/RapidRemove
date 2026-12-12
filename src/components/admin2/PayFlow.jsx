"use client";
/* Neues Admin — „Zahlung offen" im Auftrag (Design-Handoff Okt 2026, rapid_new_launch_13):
   - EIN schwarzer Hauptbutton, eskaliert nach Stufe (Zahlungslink → Erinnerung → … → Mahnung → An Inkasso übergeben)
   - Textlink „Zahlung bereits erhalten?" (2× tippen)
   - Info-Zeilen „Zahlungsziel" und „Mail-Verlauf · n gesendet" mit eigenen Sheets.
   Versand läuft über das bestehende Mahnungs-Sheet (Vorschau + „Jetzt senden"), Zahlungsziel über /admin/pay-due:
   läuft es ohne Zahlung ab, geht automatisch die Zahlungsziel-Mail raus. Weitere Mahnungen sendet ihr selbst. */
import React from "react";
import { ArrowLeft, Bell, Send, Gavel, CircleCheck, CheckCircle2, CalendarClock, Mail, ChevronRight, Clock, Check, Eye, Loader, Receipt, CreditCard, PauseCircle, PlayCircle, RefreshCw } from "lucide-react";
import { fetchEvents, fetchEmailPreview, setPayDue, setOrderStatus, nextMailsApi, dunPauseApi, reviewsChargeRetryApi } from "@/lib/admin-api";
import { PROFILE_STAGES, REVIEW_STAGES } from "./Mahnung";
import { revState, payPrefOf } from "./model";

const stageOf = (t) => { const m = String(t || "").match(/Stufe\s*(\d)/i); return m ? Number(m[1]) : null; };
const dShort = (iso) => { const d = new Date(iso); return d.toLocaleDateString("de-AT", { weekday: "short", day: "2-digit", month: "2-digit", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) }); };
/* Versandzeit der Auto-Mails: nur 8–20 Uhr Ortszeit des Kunden (wie am Server, followup.ts tzOf/quietOk). */
const US_TZ = { NY: "America/New_York", NJ: "America/New_York", FL: "America/New_York", GA: "America/New_York", MA: "America/New_York", PA: "America/New_York", NC: "America/New_York", VA: "America/New_York", OH: "America/New_York", MI: "America/Detroit", MD: "America/New_York", SC: "America/New_York", CT: "America/New_York",
  TX: "America/Chicago", IL: "America/Chicago", MN: "America/Chicago", MO: "America/Chicago", TN: "America/Chicago", WI: "America/Chicago", LA: "America/Chicago", AL: "America/Chicago", OK: "America/Chicago", KS: "America/Chicago", IA: "America/Chicago",
  CO: "America/Denver", UT: "America/Denver", NM: "America/Denver", AZ: "America/Phoenix", CA: "America/Los_Angeles", WA: "America/Los_Angeles", OR: "America/Los_Angeles", NV: "America/Los_Angeles", HI: "Pacific/Honolulu", AK: "America/Anchorage" };
const CC_TZ = { US: "America/Chicago", CA: "America/Toronto", AU: "Australia/Sydney", GB: "Europe/London", UK: "Europe/London", IE: "Europe/Dublin", PT: "Europe/Lisbon", NZ: "Pacific/Auckland", ZA: "Africa/Johannesburg", AE: "Asia/Dubai", SG: "Asia/Singapore", JP: "Asia/Tokyo", BR: "America/Sao_Paulo", MX: "America/Mexico_City" };
const custTz = (o) => {
  const a = String(o.addr || ""), cc = String(o.country || "").toUpperCase();
  if (cc === "US" || /\bUSA\b|United States/i.test(a)) { const m = a.match(/,\s*([A-Z]{2})\s+\d{5}/); return (m && US_TZ[m[1]]) || CC_TZ.US; }
  return CC_TZ[cc] || "Europe/Vienna";
};
const hourIn = (ms, tz) => { try { const p = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "numeric", hourCycle: "h23", timeZone: tz }).formatToParts(new Date(ms)); const g = (t) => Number((p.find((x) => x.type === t) || {}).value || 0); return g("hour") + g("minute") / 60; } catch (e) { return new Date(ms).getHours(); } };
/** Frühester Versand: ab `at`, aber nur 8–20 Uhr beim Kunden → sonst nächster Morgen 8 Uhr (Kundenzeit). */
const sendAtOf = (at, o) => {
  const tz = custTz(o); let t = Math.max(at, Date.now());
  const h = hourIn(t, tz);
  if (h >= 20) t += (32 - h) * 3600e3; else if (h < 8) t += (8 - h) * 3600e3;
  return { t, shifted: t > Math.max(at, Date.now()) + 60e3, tz };
};
const whenTxt = (at, o) => {
  const { t, shifted } = sendAtOf(at, o);
  const d = new Date(t), now = new Date();
  const day = d.toDateString() === now.toDateString() ? "heute" : new Date(now.getTime() + 864e5).toDateString() === d.toDateString() ? "morgen" : dShort(d.toISOString());
  return `${day}, ca. ${d.toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" })} Uhr${shifted ? " (8 Uhr beim Kunden)" : ""}`;
};
const dTime = (iso) => { const d = new Date(iso); return d.toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit" }) + ", " + d.toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" }); };

/** Nächster Schritt im Mahnverlauf. Bewertungen (nicht PayPal/Wise): Stufe 1 + 2 gehen automatisch raus
 *  (followup.ts: 24 h nach der Löschung, Stufe 2 48 h danach, nur 8–20 Uhr Ortszeit) – danach manuell.
 *  Profil: nur die Zahlungsziel-Mail ist automatisch. */
export function nextStep(o, pm, ptasks) {
  if (!pm) return null;
  if (o.pay === "inkasso") return { label: "An Inkasso übergeben", sub: "", auto: false };
  const isRev = o.service === "reviews";
  const pd = o.payDue && o.payDue.at ? o.payDue : null;
  const paused = o.dunPause ? "Auto-Mahnungen pausiert " + (o.dunPause.until ? "bis " + dShort(o.dunPause.until) : "bis auf Weiteres") : "";
  if (!isRev && pd && !pd.sent && !paused) { const d = new Date(Math.max(new Date(pd.at).getTime(), Date.now())); return { label: "Zahlungsziel-Mail", sub: `${dShort(d.toISOString())}, ca. ${d.toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" })} Uhr`, auto: true }; }
  if (pm.level >= pm.stages.length) return { label: "Übergabe an Inkasso", sub: "", auto: false };
  const label = pm.stages[pm.level][1];
  if (paused) return { label, sub: "", auto: false, paused }; // pro Kunde pausiert (Mail-Verlauf) → nur manuell
  const ppw = o.payPref === "wise" || o.payPref === "paypal" || !!o.paypal;
  // Bewertungen, solange noch etwas beim Partner liegt: keine Mahnstufen, sondern Fortschritts-Updates (48 h, bei Zwischenzahlung 24 h).
  const inProg = isRev && ((ptasks || {})[o.id] || []).some((t) => t.status === "new" || t.status === "working");
  if (isRev && !ppw && inProg) {
    const r = revState(o, (ptasks || {})[o.id]);
    const lastP = (pm.mails || []).filter((x) => /^Fortschritts-Update/i.test(x.label)).map((x) => new Date(x.ts).getTime()).sort((a, b) => b - a)[0];
    const at = lastP ? lastP + (o.payHold ? 24 : 48) * 3600e3 : r && r.unpaidSince ? r.unpaidSince + 24 * 3600e3 : null;
    if (at) return { label: o.payHold ? "Fortschritts-Update · Zwischenzahlung" : "Fortschritts-Update", sub: whenTxt(at, o), auto: true };
  }
  if (isRev && !ppw && pm.level < 2) {
    const r = revState(o, (ptasks || {})[o.id]);
    const lastMahn = pm.sent.filter((x) => x.kind === "mahn").map((x) => new Date(x.ts).getTime()).sort((a, b) => b - a)[0];
    const at = pm.level === 0 ? (r && r.unpaidSince ? r.unpaidSince + 24 * 3600e3 : null) : lastMahn ? lastMahn + 48 * 3600e3 : null;
    if (at) return { label, sub: whenTxt(at, o), auto: true };
  }
  // Profil: Stufe 1–3 automatisch alle 48 h ab dem Zahlungslink (ab 08.10.2026), Stufe 4 + Inkasso von euch.
  if (!isRev && pm.level < 3) {
    const pays = pm.sent.filter((x) => x.kind === "link" || x.kind === "mahn" || x.kind === "due").map((x) => new Date(x.ts).getTime());
    const firstLink = Math.min(...pm.sent.filter((x) => x.kind === "link").map((x) => new Date(x.ts).getTime()), Infinity);
    if (pays.length && Number.isFinite(firstLink) && firstLink >= Date.parse("2026-10-08T00:00:00Z")) {
      const at = Math.max(...pays) + 2 * 864e5; // 48 h
      return { label, sub: whenTxt(at, o), auto: true };
    }
  }
  return { label, sub: "", auto: false };
}

/** Zahlungs-Mails aus dem Verlauf des Auftrags. */
export function payMailsOf(events, o) {
  const isRev = o.service === "reviews";
  const ST = isRev ? REVIEW_STAGES : PROFILE_STAGES;
  const sent = [];
  for (const e of events || []) {
    const t = String(e.t || "");
    // Verlauf wird per E-Mail geladen (alle Aufträge des Kunden) → Zahlungs-Mails ANDERER Aufträge zählen hier nicht (15.10.2026).
    if (e.oid && e.oid !== o.id) continue;
    let label = null, stage = null, kind = "mail";
    if (/zahlungsziel .* abgelaufen/i.test(t)) { label = "Zahlungsziel abgelaufen"; kind = "due"; }
    else if (/^mahnung/i.test(t)) { stage = stageOf(t); label = stage && ST[stage - 1] ? ST[stage - 1][1] : "Mahnung"; kind = "mahn"; }
    else if (/zahlungslink gesendet/i.test(t)) { label = "Zahlungslink"; kind = "link"; }
    else if (/löschbestätigung/i.test(t)) { label = "Löschbestätigung + Rechnung"; kind = "link"; }
    else if (/^Dashboard-Update an Kunden gesendet/i.test(t) && /: removed/.test(String(e.d || ""))) { label = "Zahlungsaufforderung"; kind = "link"; }
    else if (/^Software bestätigt – Zahlungsaufforderung/i.test(t)) { label = "Zahlungsaufforderung (Software)"; kind = "link"; }
    if (!label) continue;
    sent.push({ id: e.id, label: label + (e.auto || /automatisch/i.test(t) ? " · automatisch" : ""), ts: e.ts, hasHtml: e.hasHtml, stage, kind });
  }
  sent.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
  // ALLE Mails an den Kunden (automatisch + von euch), damit man sieht, was überhaupt bei ihm ankommt.
  const mails = [];
  for (const e of events || []) {
    const t = String(e.t || ""), d = String(e.d || "");
    const isMail = (e.hasHtml || /gesendet|versendet|verschickt/i.test(t)) && !/nicht gesendet|fehlgeschlagen|keine mail|eingeplant|^partner|^kunde:/i.test(t);
    if (!isMail) continue;
    const pay = sent.find((x) => x.id === e.id);
    let label = pay ? pay.label.replace(/ · automatisch$/, "") : t.replace(/\s*\((automatisch[^)]*)\)/i, "").replace(/ (gesendet|versendet|verschickt)\b/i, "").trim();
    if (/^Dashboard-Update an Kunden/i.test(t) && !pay) label = "Status-Update" + (d ? ": " + d.replace(/https?:\/\/\S+/g, "Bewertung").slice(0, 60) : "");
    const auto = !!e.auto || /automatisch|Schutzmodell|Bestellbestätigung|Zahlung erfolgreich|Zahlungsaufforderung|Erinnerung gesendet \(/i.test(t);
    mails.push({ id: e.id, label, ts: e.ts, hasHtml: e.hasHtml, auto });
  }
  mails.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
  const mahn = sent.filter((x) => x.kind === "mahn" || x.kind === "due");
  const level = Math.max(0, ...mahn.map((x) => x.stage || 0)) || (mahn.length ? 1 : 0);
  return { sent, mails, level, linkSent: sent.some((x) => x.kind === "link") || !!o.paylinkSent, stages: ST };
}

export function usePayMails(o) {
  const [ev, setEv] = React.useState(null);
  const key = `${o.id}|${o.mahnungCount || 0}|${o.paylinkSent ? 1 : 0}|${JSON.stringify(o.payDue || null)}|${o.pay}`;
  React.useEffect(() => {
    let off = false;
    const load = () => fetchEvents(o.id, o.email).then((x) => { if (!off) setEv(x || []); }).catch(() => { if (!off) setEv([]); });
    load();
    const t = setTimeout(load, 4000); // Versand braucht einen Moment, bis er im Verlauf steht
    window.addEventListener("focus", load);
    return () => { off = true; clearTimeout(t); window.removeEventListener("focus", load); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return ev === null ? null : payMailsOf(ev, o);
}

/** Hauptaktion + „Zahlung bereits erhalten?" (Status Zahlung offen / Inkasso). */
export function PayActions({ o, ctx, r, pm, group = [], altHref }) {
  const isRev = o.service === "reviews";
  const [armed, setArmed] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => { if (!armed) return undefined; const t = setTimeout(() => setArmed(""), 3500); return () => clearTimeout(t); }, [armed]);
  // Profil mit hinterlegter Zahlungsart: Abbuchung erneut versuchen (offene Rechnung übernehmen, sonst neu). Fehlschlag → Kunde bekommt Mail + 7 Versuche.
  const retryCharge = async () => {
    if (busy) return;
    setBusy(true); setArmed("retry");
    try {
      const r = await reviewsChargeRetryApi(o.id);
      ctx.toast(r.paid ? "Abgebucht – Rechnung per Mail an den Kunden" : "Abbuchung fehlgeschlagen – Kunde hat die Mail „Zahlung fehlgeschlagen“, neue Versuche laufen automatisch (7 in 7 Tagen)");
      if (ctx.refresh) ctx.refresh(true);
    } catch (e) { ctx.toast("Fehler: " + e.message); }
    setBusy(false); setArmed("");
  };
  const paid = async (list) => {
    const k = list.length > 1 ? "all" : "one";
    if (armed !== k) { setArmed(k); return; }
    setBusy(true);
    await ctx.markPaid(list, list.length > 1 ? `Zahlung eingegangen (manuell · Sammelzahlung ${list.map((y) => y.id).join(", ")})` : "Zahlung eingegangen (manuell)");
    setBusy(false); setArmed("");
  };
  const inkasso = async () => {
    if (armed !== "ink") { setArmed("ink"); return; }
    setBusy(true);
    try {
      await setOrderStatus({ orderId: o.id, status: o.status || "done", pay: "inkasso", label: "An Inkasso übergeben" });
      ctx.patchOrder(o.id, { pay: "inkasso" });
      ctx.toast("An Inkasso übergeben");
    } catch (e) { ctx.toast("Fehler: " + e.message); }
    setBusy(false); setArmed("");
  };

  let cta = null;
  if (o.pay === "inkasso") {
    cta = <button type="button" className="cta" onClick={() => ctx.openSheet({ kind: "mailhist", forId: o.id })}><Gavel />Bei Inkasso · Verlauf ansehen</button>;
  } else if (!pm) {
    cta = <button type="button" className="cta" disabled><Loader className="spin" />Lädt …</button>;
  } else if (isRev && r && r.unbilledN) {
    cta = <button type="button" className="cta" onClick={() => ctx.pushSub("bill", o.id)}><Receipt />Rechnung senden · {r.unbilledN} gelöscht</button>;
  } else if (!isRev && !pm.linkSent && pm.level === 0) {
    cta = <button type="button" className="cta" onClick={() => ctx.openSheet({ kind: "paylink", forId: o.id })}><CreditCard />Zahlungslink senden</button>;
  } else if (pm.level < pm.stages.length) {
    const nx = pm.level + 1;
    const I = nx === 1 ? Bell : Send;
    cta = <button type="button" className="cta" onClick={() => ctx.openSheet({ kind: "mahn", forId: o.id, stage: nx, direct: true })}><I />{pm.stages[nx - 1][1]} senden</button>;
  } else {
    cta = <button type="button" className={"cta" + (armed === "ink" ? " red" : "")} disabled={busy} onClick={inkasso}><Gavel />{armed === "ink" ? "Sicher? Nochmal tippen – an Inkasso übergeben" : "An Inkasso übergeben"}</button>;
  }
  return (
    <div className="ctas pact">
      {cta}
      {group.length ? (
        <button type="button" className={"paylk" + (armed === "all" ? " cf" : "")} disabled={busy} onClick={() => paid([o, ...group])}>
          {armed === "all" ? <CheckCircle2 /> : <CircleCheck />}{armed === "all" ? `Geld wirklich am Konto? Nochmal tippen: alle ${group.length + 1} bezahlt` : `Sammelzahlung erhalten? (alle ${group.length + 1})`}
        </button>
      ) : null}
      {!isRev ? (
        <button type="button" className="paylk" disabled={busy} onClick={() => ctx.openSheet({ kind: "paylinkchg", forId: o.id })}>
          <RefreshCw />Zahlungslink ändern{o.payLink ? " · manuell gewählt" : ""}
        </button>
      ) : null}
      {!isRev ? (
        <button type="button" className="paylk" disabled={busy} onClick={retryCharge}>
          {busy && armed === "retry" ? <Loader className="spin" /> : <CreditCard />}Abbuchung erneut versuchen (hinterlegte Zahlungsart)
        </button>
      ) : null}
      <button type="button" className={"paylk" + (armed === "one" ? " cf" : "")} disabled={busy} onClick={() => paid([o])}>
        {busy && armed === "one" ? <Loader className="spin" /> : armed === "one" ? <CheckCircle2 /> : <CircleCheck />}{armed === "one" ? `Geld wirklich am Konto? Nochmal tippen${payPrefOf(o) ? " · Bestätigung an den Kunden in 10 Min." : ""}` : "Zahlung bereits erhalten?"}
      </button>
    </div>
  );
}

/** Info-Zeilen „Zahlungsziel" (nur Profil) und „Mail-Verlauf". */
export function PayRows({ o, ctx, pm }) {
  const isRev = o.service === "reviews";
  const pd = o.payDue && o.payDue.at ? o.payDue : null;
  const over = pd && new Date(pd.at).getTime() <= Date.now();
  return (
    <>
      {!isRev ? (
        <button type="button" className="ir" onClick={() => ctx.openSheet({ kind: "due", forId: o.id })}>
          <span className="ico"><CalendarClock /></span>
          <span className="t"><span>Zahlungsziel</span>
            {pd ? <b style={over ? { color: "var(--danger)" } : undefined}>{dShort(pd.at)}{pd.sent ? " · abgelaufen, Mail gesendet" : over ? " · abgelaufen" : ""}</b> : <b style={{ color: "var(--primary)" }}>Setzen</b>}</span>
          <ChevronRight />
        </button>
      ) : null}
    </>
  );
}

/** Zeile „Mail-Verlauf" (jeder Auftrag): alle Mails an den Kunden; bei offener Zahlung zusätzlich der nächste Schritt. */
export function MailRow({ o, ctx, payOpen }) {
  const pm = usePayMails(o);
  const ns = payOpen ? nextStep(o, pm, ctx.ptasks) : null;
  const next = !pm ? "…" : ns ? (o.pay === "inkasso" ? "bei Inkasso" : `Nächste: ${ns.label}${ns.paused ? " · Auto pausiert" : ns.auto ? ` · automatisch${ns.sub ? " " + (/^\D/.test(ns.sub) ? ns.sub : "am " + ns.sub) : ""}` : " · manuell"}`)
    : pm.mails.length ? `Zuletzt: ${pm.mails[0].label} · ${dShort(pm.mails[0].ts)}` : "Noch keine Mail";
  return (
    <button type="button" className="ir" onClick={() => ctx.pushSub("mails", o.id)}>
      <span className="ico"><Mail /></span>
      <span className="t"><span>Mail-Verlauf · {pm ? pm.mails.length : "…"} {pm && pm.mails.length === 1 ? "Mail" : "Mails"}</span><b>{next}</b></span>
      <ChevronRight />
    </button>
  );
}

/** Sheet „Zahlungsziel": 3/7/14/30 Tage, eigenes Datum, entfernen. Ablauf = Ende des gewählten Tages. */
export function DueSheet({ o, ctx, close }) {
  const pd = o.payDue && o.payDue.at ? o.payDue : null;
  const [busy, setBusy] = React.useState(false);
  const endOf = (d) => { const x = new Date(d); x.setHours(23, 59, 0, 0); return x; };
  const inDays = (n) => endOf(Date.now() + n * 864e5);
  const ymd = (d) => { const x = new Date(d); const p = (n) => String(n).padStart(2, "0"); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`; };
  const curYmd = pd ? ymd(pd.at) : "";
  const first = (o.name || o.email || "").split(/\s+/)[0];
  // Eigenes Datum erst mit „OK" speichern (beim Tippen feuert das Feld schon Zwischenwerte wie Jahr „0002").
  const [own, setOwn] = React.useState(curYmd && ![3, 7, 14, 30].some((n) => ymd(inDays(n)) === curYmd) ? curYmd : "");
  const ownT = own ? new Date(own + "T12:00").getTime() : NaN;
  const ownOk = /^\d{4}-\d{2}-\d{2}$/.test(own) && ownT > Date.now() && ownT < Date.now() + 366 * 864e5;
  const save = async (date) => {
    setBusy(true);
    try {
      const r = await setPayDue(o.id, date ? date.toISOString() : "");
      ctx.patchOrder(o.id, { payDue: r.payDue || null });
      ctx.toast(date ? "Zahlungsziel: " + dShort(date.toISOString()) : "Zahlungsziel entfernt");
      close();
    } catch (e) { ctx.toast("Fehler: " + e.message); setBusy(false); }
  };
  return (
    <>
      <h3 style={{ paddingBottom: 2 }}>Zahlungsziel</h3>
      <p className="shp">Bis wann soll {first} bezahlen? Läuft es ohne Zahlung ab, geht sofort automatisch eine Mail raus.</p>
      <div className="opts">
        {[3, 7, 14, 30].map((n) => {
          const d = inDays(n);
          return (
            <button key={n} type="button" className="aopt" disabled={busy} onClick={() => save(d)}>
              {n} Tage<span className="c">{dShort(d.toISOString())}</span>{curYmd === ymd(d) ? <span className="ck"><Check /></span> : null}
            </button>
          );
        })}
        <div className="aopt">Eigenes Datum
          <input type="date" className="duein" min={ymd(Date.now() + 864e5)} max={ymd(Date.now() + 365 * 864e5)} value={own} disabled={busy} onChange={(e) => setOwn(e.target.value)} />
          <button type="button" className="duego" disabled={busy || !ownOk} onClick={() => save(endOf(own + "T12:00"))}>OK</button>
        </div>
        {pd ? <button type="button" className="aopt red" disabled={busy} onClick={() => save(null)} style={{ color: "var(--danger)" }}>Zahlungsziel entfernen</button> : null}
      </div>
    </>
  );
}

/** Sheet „Mail-Verlauf": geplant (Zahlungsziel) bzw. nächster Schritt, dann alle gesendeten Mails (neueste zuerst, Vorschau). */
export function MailHistSheet({ o, ctx, payOpen }) {
  const pm = usePayMails(o);
  const [busy, setBusy] = React.useState("");
  const pd = o.payDue && o.payDue.at ? o.payDue : null;
  const show = async (x) => {
    setBusy(String(x.id));
    try {
      const r = await fetchEmailPreview(x.id);
      if (r && r.ok && r.html) ctx.openViewer({ keep: true, html: r.html, title: r.subject || x.label, sub: "Gesendet " + dTime(x.ts) + " · an " + o.email });
      else ctx.toast((r && r.error) || "Keine Kopie gespeichert");
    } catch (e) { ctx.toast("Vorschau: " + e.message); }
    setBusy("");
  };
  const ns = payOpen ? nextStep(o, pm, ctx.ptasks) : null;
  const plan = !ns ? null : o.pay === "inkasso" ? [ns.label, ""] : [ns.label, ns.paused ? "manuell · " + ns.paused : ns.auto ? "automatisch · " + (ns.sub || "geplant") : "als Nächstes · manuell"];
  return (
    <>
      <h3 style={{ paddingBottom: 2 }}>Mail-Verlauf</h3>
      <p className="shp">Alle Mails an {o.email} – automatische und von euch gesendete.</p>
      <div className="opts">
        {!pm ? <div className="aopt"><Loader className="spin" />Lädt …</div> : (
          <>
            {plan ? <div className="aopt"><span className="ico" style={{ color: "var(--primary)" }}><Clock /></span><span className="ol">{plan[0]}</span><span className="c">{plan[1]}</span></div> : null}
            {pm.mails.length ? pm.mails.map((x) => (
              React.createElement(x.hasHtml ? "button" : "div", { key: x.id, type: x.hasHtml ? "button" : undefined, className: "aopt", disabled: x.hasHtml ? busy === String(x.id) : undefined, onClick: x.hasHtml ? () => show(x) : undefined },
                <span className="ico">{busy === String(x.id) ? <Loader className="spin" /> : <Check />}</span>,
                <span className="ol">{x.label}<br /><small>{x.auto ? "automatisch" : "von euch gesendet"}</small></span>,
                <span className="c">{Date.now() - new Date(x.ts).getTime() < 120000 ? "gerade eben" : dTime(x.ts)}</span>,
                x.hasHtml ? <Eye className="chev" style={{ width: 16, height: 16, marginLeft: 8 }} /> : null)
            )) : <div className="aopt"><span className="ol" style={{ color: "var(--g3)" }}>Noch keine Mail an den Kunden.</span></div>}
          </>
        )}
      </div>
    </>
  );
}


/** Eigener Bereich „Mail-Verlauf" (wie Dashboard-Aktivität): alle Mails an den Kunden, nach Tag gruppiert. */
const dayLbl = (iso) => { const d = new Date(iso), t = new Date(); const n = Math.round((new Date(t.toDateString()) - new Date(d.toDateString())) / 864e5); return n === 0 ? "Heute" : n === 1 ? "Gestern" : n < 7 ? `Vor ${n} Tagen` : d.toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric" }); };
const hhmm = (iso) => new Date(iso).toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" });
/** „heute 14:00" / „morgen 09:00" / „Mo., 12.10. 09:00" */
const dWhen = (v) => {
  const d = new Date(v), now = new Date();
  const hm = d.toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" });
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(now)) / 86400000);
  if (d.getTime() <= now.getTime() + 60000) return "jetzt";
  return (diff === 0 ? "heute" : diff === 1 ? "morgen" : d.toLocaleDateString("de-AT", { weekday: "short", day: "2-digit", month: "2-digit" })) + " " + hm;
};
export function MailsScreen({ ctx, id, payOpen }) {
  const { orders, back, isDesk } = ctx;
  const o = orders.find((x) => x.id === id);
  const pm = usePayMails(o || { id });
  const [busy, setBusy] = React.useState("");
  const [nx, setNx] = React.useState(null); // geplante automatische Mails (Server)
  const loadNx = React.useCallback(() => { if (id) nextMailsApi(id).then(setNx).catch(() => setNx({ items: [] })); }, [id]);
  React.useEffect(() => { loadNx(); }, [loadNx]);
  if (!o) return null;
  const pause = nx && nx.pause ? nx.pause : null;
  const payDone = ["paid", "refunded"].includes(String(o.pay || "")) || o.status === "storniert";
  const isOpen = payOpen ? payOpen(o) : false;
  const ns = isOpen ? nextStep(o, pm, ctx.ptasks) : null;
  const show = async (x) => {
    if (!x.hasHtml) return;
    setBusy(String(x.id));
    try {
      const r = await fetchEmailPreview(x.id);
      if (r && r.ok && r.html) ctx.openViewer({ keep: true, html: r.html, title: r.subject || x.label, sub: "Gesendet " + dTime(x.ts) + " · an " + o.email });
      else ctx.toast((r && r.error) || "Keine Kopie gespeichert");
    } catch (e) { ctx.toast("Vorschau: " + e.message); }
    setBusy("");
  };
  const mails = pm ? pm.mails : [];
  const days = [];
  for (const m of mails) { const l = dayLbl(m.ts); if (!days.length || days[days.length - 1][0] !== l) days.push([l, []]); days[days.length - 1][1].push(m); }
  const nAuto = mails.filter((m) => m.auto).length;
  return (
    <>
      <div className="anav"><button type="button" className="circ" aria-label="Zurück" onClick={back}><ArrowLeft /></button></div>
      <div className="dh"><div><h1>Mail-Verlauf</h1><p>{o.id} · {o.name || o.email} · {o.email}</p></div></div>
      <div className="rsum">
        <div><b>{pm ? mails.length : "–"}</b><span>Mails</span></div>
        <div><b>{pm ? nAuto : "–"}</b><span>Automatisch</span></div>
        <div><b style={{ fontSize: 18, lineHeight: 1.6 }}>{mails[0] ? dShort(mails[0].ts) : "—"}</b><span>Zuletzt</span></div>
      </div>
      {!payDone || pause ? (
        <>
          <div className="lbl" style={{ marginTop: 18 }}>Auto-Mahnungen</div>
          <div className="card atl">
            <button type="button" className="ae" disabled={!nx} onClick={() => ctx.openSheet({ kind: "dunpause", forId: o.id, pause, onDone: loadNx })} style={{ width: "100%", textAlign: "left" }}>
              <span className="ad" style={{ color: pause ? "var(--danger)" : "var(--success)" }}>{pause ? <PauseCircle /> : <PlayCircle />}</span>
              <div className="t"><b>{!nx ? "Lädt …" : pause ? "Pausiert " + (pause.until ? "bis " + dShort(pause.until) : "bis auf Weiteres") : "Aktiv"}</b>
                <span>{pause ? (pause.reason ? pause.reason + " · " : "") + "tippen zum Ändern oder Aktivieren" : "Für diesen Kunden pausieren"}</span></div>
              <ChevronRight style={{ width: 18, height: 18, color: "var(--g3)", flex: "none" }} />
            </button>
          </div>
        </>
      ) : null}
      <div className="lbl" style={{ marginTop: 18 }}>Nächste automatische Mail</div>
      <div className="card atl">
        {!nx ? <div className="ae"><span className="ad"><Loader className="spin" /></span><div className="t"><b>Lädt …</b></div></div>
          : nx.items && nx.items.length ? nx.items.map((x, i) => (
            <div key={i} className="ae"><span className="ad" style={{ color: x.stopped ? "var(--g3)" : "var(--primary)" }}><Clock /></span>
              <div className="t"><b>{x.at ? dWhen(x.at) + " · " : ""}{x.title}</b>{x.note ? <span>{x.note}</span> : null}</div></div>
          ))
          : <div className="ae"><span className="ad" style={{ color: "var(--g3)" }}><Clock /></span><div className="t"><b>Keine geplant</b><span>{nx.info || (pause ? "Auto-Mahnungen für diesen Kunden pausiert" : "Für diesen Auftrag ist gerade keine automatische Mail fällig.")}</span></div></div>}
      </div>
      {ns && !(ns.auto && nx && nx.items && nx.items.length) ? (
        <>
          <div className="lbl" style={{ marginTop: 18 }}>Als Nächstes</div>
          <div className="card atl">
            <div className="ae"><span className="ad" style={{ color: "var(--primary)" }}><Clock /></span>
              <div className="t"><b>{ns.label}</b><span>{o.pay === "inkasso" ? "" : ns.paused ? "von euch · Auto-Mahnungen pausiert" : ns.auto ? "automatisch" + (ns.sub ? " · " + ns.sub : "") : "von euch (Hauptbutton im Auftrag)"}</span></div></div>
          </div>
        </>
      ) : null}
      {!pm ? <p className="sh" style={{ marginTop: 18 }}><Loader className="spin" /> Lädt …</p> : !mails.length ? <p className="sh" style={{ marginTop: 18 }}>Noch keine Mail an den Kunden.</p> : null}
      {days.map(([l, list]) => (
        <React.Fragment key={l}>
          <div className="lbl" style={{ marginTop: 18 }}>{l}</div>
          <div className="card atl">
            {list.map((m) => (
              <button key={m.id} type="button" className="ae" disabled={!m.hasHtml} onClick={() => show(m)} style={{ width: "100%", textAlign: "left" }}>
                <span className="ad" style={{ color: m.auto ? "var(--info)" : "var(--ink)" }}>{busy === String(m.id) ? <Loader className="spin" /> : <Mail />}</span>
                <div className="t"><b>{m.label}</b><span>{m.auto ? "automatisch" : "von euch gesendet"}{m.hasHtml ? " · tippen zum Ansehen" : ""}</span></div>
                <span className="ah">{hhmm(m.ts)}</span>
              </button>
            ))}
          </div>
        </React.Fragment>
      ))}
      {isDesk ? null : <div style={{ height: 8 }} />}
    </>
  );
}


/** Sheet „Auto-Mahnungen pausieren" (aus dem Mail-Verlauf): pro Kunde (E-Mail, alle Aufträge). Pausiert Auto-Mahnstufen,
 *  Zahlungsziel-Mail und Zahlungserinnerungen bei Bewertungen. Manuelle Mahnungen gehen weiter (16.10.2026). */
export function DunPauseSheet({ o, ctx, close, pause, onDone }) {
  const [busy, setBusy] = React.useState(false);
  const [reason, setReason] = React.useState(pause && pause.reason ? pause.reason : "");
  const first = (o.name || o.email || "").split(/\s+/)[0];
  const run = async (p, msg) => {
    setBusy(true);
    try {
      const r = await dunPauseApi(o.id, p);
      if (!r || !r.ok) throw new Error((r && r.error) || "Fehler");
      // Pause gilt pro Kunde → alle Aufträge mit derselben E-Mail sofort aktualisieren (nächster Schritt, Mail-Zeile).
      const em = String(o.email || "").trim().toLowerCase();
      for (const x of ctx.orders || []) if (String(x.email || "").trim().toLowerCase() === em) ctx.patchOrder(x.id, { dunPause: r.pause || null });
      ctx.toast(msg);
      if (onDone) onDone();
      close();
    } catch (e) { ctx.toast("Fehler: " + e.message); setBusy(false); }
  };
  const until = (n) => dShort(new Date(Date.now() + n * 864e5).toISOString());
  return (
    <>
      <h3 style={{ paddingBottom: 2 }}>Auto-Mahnungen {pause ? "pausiert" : "pausieren"}</h3>
      <p className="shp">{pause
        ? `Seit ${dShort(pause.since)} ${pause.until ? "bis " + dShort(pause.until) : "bis auf Weiteres"}. ${first} bekommt keine automatischen Zahlungs-Mails.`
        : `${first} bekommt dann keine automatischen Zahlungserinnerungen und Mahnungen mehr – gilt für alle Aufträge von ${o.email}. Manuelle Mahnungen über den Hauptbutton gehen weiter.`}</p>
      <div className="usrch in-sheet" style={{ marginTop: 4 }}><input placeholder="Grund (optional), z. B. zahlt Ende des Monats" value={reason} maxLength={300} disabled={busy} onChange={(e) => setReason(e.target.value)} /></div>
      <div className="opts">
        {[[0, "Bis auf Weiteres", "bis du sie wieder aktivierst"], [7, "7 Tage", "bis " + until(7)], [14, "14 Tage", "bis " + until(14)], [30, "30 Tage", "bis " + until(30)]].map(([n, l, sub]) => (
          <button key={n} type="button" className="aopt" disabled={busy} onClick={() => run({ days: n, reason: reason.trim() }, n ? "Auto-Mahnungen pausiert bis " + until(n) : "Auto-Mahnungen pausiert")}>
            <span className="ico"><PauseCircle /></span><span className="ol">{pause ? "Pause ändern: " : ""}{l}<br /><small>{sub}</small></span>
          </button>
        ))}
        {pause ? (
          <button type="button" className="aopt" disabled={busy} onClick={() => run({ resume: true }, "Auto-Mahnungen wieder aktiv")} style={{ color: "var(--success)" }}>
            <span className="ico"><PlayCircle /></span><span className="ol">Wieder aktivieren<br /><small>Die nächste fällige Stufe geht dann raus (8–20 Uhr Ortszeit)</small></span>
          </button>
        ) : null}
      </div>
      {busy ? <p className="shp" style={{ marginTop: 10 }}><Loader className="spin" /> Speichert …</p> : null}
    </>
  );
}
