"use client";
/* Neues Admin — Konto › Quellen (18.12.2026). Welcher Kanal bringt Prüfungen, Aufträge und Umsatz?
   Daten: /admin/sources (ohne Test-Konten, Herkunft bei jedem Aufruf aus den Rohdaten abgeleitet → auch
   alte ChatGPT-Fälle zählen richtig). Last-Touch = Besuch, der die Anfrage ausgelöst hat; First-Touch = erster Besuch. */
import React from "react";
import { ArrowLeft, Trophy, Banknote, TrendingUp, Sparkles } from "lucide-react";
import { sourcesReportApi } from "@/lib/admin-api";
import { KIND_COLOR, SELF_LABEL } from "./Source";

const PERIODS = [[7, "7 Tage"], [30, "30 Tage"], [90, "90 Tage"], [0, "Gesamt"]];
const n0 = (v) => (Number(v) || 0).toLocaleString("de-DE");
const p1 = (v) => (v == null ? "–" : (Math.round(v * 10) / 10).toLocaleString("de-DE") + " %");
const pl = (n, one, many) => n0(n) + " " + (Number(n) === 1 ? one : many);
const colOf = (kind) => KIND_COLOR[kind] || (kind === "unknown" ? "#d4d4d8" : "#9ca3af");

export default function SourcesScreen({ ctx }) {
  const { setMoreSub } = ctx;
  const [days, setDays] = React.useState(30);
  const [touch, setTouch] = React.useState("last");
  const [d, setD] = React.useState(null);
  const [err, setErr] = React.useState("");
  const cache = React.useRef({});
  React.useEffect(() => {
    let live = true;
    setErr("");
    if (cache.current[days]) { setD(cache.current[days]); return undefined; }
    setD(null);
    sourcesReportApi(days).then((r) => { cache.current[days] = r; if (live) setD(r); }).catch((e) => { if (live) setErr(e.message); });
    return () => { live = false; };
  }, [days]);
  const v = d ? d[touch] : null;
  return (
    <div className="qsx">
      <div className="anav"><button type="button" className="circ mbk" aria-label="Zurück" onClick={() => setMoreSub(null)}><ArrowLeft /></button></div>
      <div className="ttl">Quellen</div>
      <div className="qs-top">
        <div className="seg2">{PERIODS.map(([k, l]) => <button key={k} type="button" className={days === k ? "on" : ""} onClick={() => setDays(k)}>{l}</button>)}</div>
        <div className="seg2">{[["last", "Last-Touch"], ["first", "First-Touch"]].map(([k, l]) => <button key={k} type="button" className={touch === k ? "on" : ""} onClick={() => setTouch(k)}>{l}</button>)}</div>
      </div>
      {err ? <div className="aempty"><b>Fehler</b>{err}</div> : null}
      {!d && !err ? <div className="aempty"><b>Lädt …</b></div> : null}
      {d && v ? <Body d={d} v={v} touch={touch} /> : null}
    </div>
  );
}

function Body({ d, v, touch }) {
  const t = d.totals;
  const row = (k) => (k ? v.rows.find((r) => r.key === k) : null);
  const bo = row(v.kpi.bestOrders), br = row(v.kpi.bestRevenue), bc = row(v.kpi.bestConv);
  const ai = v.kpi.ai;
  if (!t.firms && !t.orders) return <div className="aempty"><b>Keine Daten</b>Im gewählten Zeitraum gibt es keine Prüfungen oder Aufträge.</div>;
  const kc = (Icon, title, r, big, sub) => (
    <div className="kc qs-k">
      <span className="kl"><Icon />{title}</span>
      {r ? <span className="qs-kn"><i style={{ background: colOf(r.kind) }} />{r.label}</span> : null}
      <b>{big}</b><span className="ks">{sub}</span>
    </div>
  );
  const selfKeys = Object.keys(v.self.answers).sort((a, b) => (a === "none") - (b === "none") || v.self.answers[b] - v.self.answers[a]);
  return (
    <>
      <div className="kgrid qs-kg">
        {kc(Trophy, "Meiste Aufträge", bo, bo ? n0(bo.orders) : "–", bo ? p1(bo.orderShare) + " aller Aufträge" : "noch keine Aufträge")}
        {kc(Banknote, "Meister Umsatz", br, br ? n0(br.revenue) : "–", br ? pl(br.paid, "bezahlter Auftrag", "bezahlte Aufträge") : "noch nichts bezahlt")}
        {kc(TrendingUp, "Beste Conversion", bc, bc ? p1(bc.conv) : "–", bc ? `${bc.checksConv} von ${bc.checks} geprüften Firmen` : `ab ${v.kpi.minConv} geprüften Firmen je Kanal`)}
        {kc(Sparkles, "KI-Anteil", null, p1(ai.orderShare), `${pl(ai.orders, "Auftrag", "Aufträge")} · ${p1(ai.checkShare)} der Prüfungen${ai.selfHidden ? ` · +${ai.selfHidden} laut Kunde` : ""}`)}
      </div>
      <p className="qs-sum">{n0(t.firms)} Firmen geprüft{t.checks > t.firms ? ` (${n0(t.checks)} Prüfungen)` : ""} · {pl(t.orders, "Auftrag", "Aufträge")} · {n0(t.paid)} bezahlt · Umsatz {n0(t.revenue)}</p>

      <div className="card qs-tbl">
        <div className="qs-th"><span>Kanal</span><span>Geprüft</span><span>Aufträge</span><span>Conv.</span><span>Bezahlt</span></div>
        {v.rows.map((r) => (
          <div key={r.key} className={"qs-tr" + (r.internal ? " int" : "")}>
            <span className="l"><b><i style={{ background: colOf(r.kind) }} />{r.label}</b>
              {r.subs.length ? <small>{r.subs.map((x) => x.label + (x.n > 1 ? " " + x.n : "")).join(" · ")}</small> : r.internal ? <small>ohne Website-Besuch</small> : null}</span>
            <span><b>{n0(r.checks)}</b><small>{r.checks ? p1(r.checkShare) : ""}</small></span>
            <span><b>{n0(r.orders)}</b><small>{r.orders ? p1(r.orderShare) : ""}</small></span>
            <span><b>{r.conv == null ? "–" : p1(r.conv)}</b><small>{r.checks ? r.checksConv + "/" + r.checks : ""}</small></span>
            <span><b>{r.revenue ? n0(r.revenue) : "–"}</b><small>{r.paid ? r.paid + " bez." : ""}</small></span>
          </div>
        ))}
      </div>

      <div className="sec3"><h2>Selbst angegeben bei „Direkt"</h2><span className="px-cnt">{n0(v.self.directOrders)}</span></div>
      <div className="card qs-self">
        {v.self.directOrders ? (
          <>
            <div className="qs-bars">
              {selfKeys.map((k) => {
                const n = v.self.answers[k];
                return (
                  <div key={k} className={"qs-bar" + (k === "none" ? " none" : "")}>
                    <span className="t">{k === "none" ? "Keine Angabe" : SELF_LABEL[k] || k}</span>
                    <span className="g"><i style={{ width: Math.max(3, (n / v.self.directOrders) * 100) + "%" }} /></span>
                    <b>{n}</b>
                  </div>
                );
              })}
            </div>
            <p className="qs-note">Antworten auf der Danke-Seite („Wie haben Sie von uns erfahren?") von Aufträgen, die technisch als Direkt oder Unbekannt ankamen – z. B. Nutzer der ChatGPT-App, die keinen Referrer mitschickt.</p>
          </>
        ) : <p className="qs-note" style={{ margin: 0 }}>Keine Direkt-Aufträge in diesem Zeitraum.</p>}
      </div>
      <p className="qs-note qs-foot">
        {touch === "last" ? "Last-Touch: der Besuch, der die Anfrage ausgelöst hat." : "First-Touch: der erste Besuch mit erkennbarer Quelle (Altdaten ohne eigenen First-Touch: wie Last-Touch)."}
        {" "}Geprüft = Firmen (Mehrfach-Prüfungen zählen einmal). Conversion = davon beauftragt. Umsatz = bezahlte Aufträge, netto, € und $ zusammengezählt. Ohne Test-Konten.
      </p>
    </>
  );
}
