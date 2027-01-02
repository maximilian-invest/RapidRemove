"use client";
/* Neues Admin — Aufträge (Liste), Auftrag (Detail) und Bewertungen. Echte Daten aus dem alten Admin-Backend. */
import React from "react";
import {
  Bell, Sparkles, ChevronRight, ChevronDown, Search, Users, UserX, ArrowLeft, MoreHorizontal, Hand, Send, Gavel, Check, Clock,
  AlarmClock, UserPlus, Mail, Store, MessageSquareText, MessageCircle, Phone, StarOff, Ban, Receipt,
  CheckCircle2, XCircle, CreditCard, Loader, MapPin, X, RotateCcw, Undo2, Redo2, Plus, Star, LayoutDashboard, Percent, RefreshCw, Layers, ShieldCheck, CalendarClock, List as ListIcon, ClipboardList, Image as ImageIcon, Download, KeyRound, AlertTriangle,
} from "lucide-react";
import { ST, inTile, IMG, typeOf, ageMin, fmtAge, isLate, orderMoney, avatarOf, staffOf, SERVICE_L, payPrefOf, computeOffer, money, cur, revState, bucketsOf, mainBucket, isOpenB, aboOf, orderParts, pendingWhy, orderTotal, acceptedKeys, lastOrderAt, isFresh } from "./model";
import { SourceTag } from "./Source";
/* Direktlink zum Google-Profil des Auftrags (Maps-Link, sonst Place-ID, sonst Suche nach Name + Adresse). */
const profileHref = (o) => o.mapsUri
  || (o.placeId ? `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(o.placeId)}` : "")
  || (o.addr && (o.profile || o.company) ? `https://www.google.com/maps/search/${encodeURIComponent((o.profile || o.company) + " " + o.addr)}` : "");
import { usePayMails, PayActions, PayRows, MailRow } from "./PayFlow";

const SCOPE_TILES = { open: ["new", "work", "nopm", "pay", "inkasso"], closed: ["deleted", "cancel"] };
import { ActivityRow } from "./Activity";
import { flatRows, SORTS, scannable, useReviewScan, ScanCard, FlatRow, OrderReviews, GoneList } from "./OpenReviews";
import { correctOrderPayment, custImpersonate, verifyDoc, verifySet, reasonsSet, payGateTransfer, reviewShotUrl, coverageCheckApi, prepayPaidApi, prepayDoneApi, reviewsChargeRetryApi } from "@/lib/admin-api";
const TILE_ICON = { new: Sparkles, work: Loader, nopm: CalendarClock, pay: CreditCard, inkasso: Gavel, deleted: CheckCircle2, cancel: XCircle };

export function Avatar({ o, big }) {
  const a = avatarOf(o); const s = staffOf(o.assignee);
  return (
    <span className={"av" + (big ? " big" : "")} style={{ background: a.color }}>
      {a.ini}{s && !big ? <img className="as" src={s.src} alt="" /> : null}
    </span>
  );
}

/** „Kundendashboard öffnen": Admin-Ansicht im neuen Tab (einmaliger Link, wird NICHT als Aktivität erfasst). */
async function openCustDash(o, toast) {
  let w = null;
  try { w = window.open("", "_blank"); } catch (e) { w = null; }
  try {
    const r = await custImpersonate(o.email, o.id);
    if (w && !w.closed) w.location.href = r.url; else window.open(r.url, "_blank");
    toast("Kundendashboard geöffnet · nicht getrackt");
  } catch (e) { if (w && !w.closed) w.close(); toast("Öffnen fehlgeschlagen: " + e.message); }
}

/** Kategorie-Tag vor dem Status: Bewertungen (grau, Stern) · Profil (orange, Laden). */
export function KTag({ o }) {
  const p = o.service !== "reviews";
  return <>{o.test ? <span className="ktag ktest" title="Testbestellung – zählt in keine Statistik">Test</span> : null}<span className={"ktag" + (p ? " kp" : "")}>{p ? <Store /> : <Star />}{p ? "Profil" : "Bewertungen"}</span></>;
}

/** Mehrere Kacheln („In Bearbeitung · Zahlung offen") als ein Label. */
export const bsLabel = (bs) => bs.map((x) => ST[x].l).join(" · ");
/** Laufzeit: bei offener Zahlung für Bewertungen seit der ersten unbezahlten Löschung. */
export function ageOf(o, b, r, now) {
  if (r && r.unpaidSince && (b === "pay" || b === "inkasso")) return Math.max(0, Math.round((now - r.unpaidSince) / 60000));
  return ageMin(o, b, now);
}

/* ---------------- Liste ---------------- */
export function OrdersList({ ctx }) {
  const { orders, now, f, setF, openOrder, openSheet, selId, loaded, refresh, ptasks } = ctx;
  const enriched = React.useMemo(() => orders.map((o) => {
    const pt = (ptasks || {})[o.id]; const r = revState(o, pt); const bs = bucketsOf(o, now, pt); const b = mainBucket(bs);
    return { o, r, bs, b, m: ageOf(o, b, r, now), t: typeOf(o) };
  }), [orders, now, ptasks]);
  // Testbestellungen (Inhaber, helpdesk@, „+test") nie in der offiziellen Liste – eigener Bereich „Tests".
  const base = enriched.filter((x) => !x.o.test).filter((x) => f.type === "all" || x.t === f.type).filter((x) => f.staff === "all" || (f.staff === "none" ? !x.o.assignee : x.o.assignee === f.staff));
  // Offen = steht in einer offenen Kachel (Neu/In Bearbeitung/Zahlung offen/Inkasso) – gleiche Regel für Kachel-Zahl und Liste.
  // Auch bereits bezahlte Aufträge, die noch auf „Neu"/„In Bearbeitung" stehen (Vorauszahlung oder Status nie umgestellt).
  const open = (x) => isOpenB(x.bs);
  const inScope = (x) => (f.scope === "open" ? open(x) : f.scope === "closed" ? !open(x) : true);
  const ql = f.q.trim().toLowerCase();
  const list = base.filter(inScope).filter((x) => !f.tile || inTile(f.tile, x.bs))
    .filter((x) => !ql || `${x.o.name} ${x.o.id} ${x.o.email} ${x.o.company} ${x.o.profile}`.toLowerCase().includes(ql))
    // Zahlung offen / Inkasso: zuletzt fällig gewordene zuerst (kürzeste Wartezeit oben); sonst letzte Beauftragung (Bestellung oder Nachbestellung) zuerst.
    .sort((a, b) => (f.tile === "pay" || f.tile === "inkasso" ? a.m - b.m : lastOrderAt(b.o) - lastOrderAt(a.o)));
  // Zähler ohne Testbestellungen.
  const real = enriched.filter((x) => !x.o.test);
  const newO = real.filter((x) => x.bs.includes("new"));
  const oldest = newO.reduce((mx, x) => Math.max(mx, x.m), 0);
  const openN = real.filter(open).length;
  const inWork = real.filter((x) => open(x) && !x.bs.includes("new")).length;
  const tiles = SCOPE_TILES[f.scope] || SCOPE_TILES.open;
  const tot = Math.max(1, base.filter((x) => !x.o.test && inScope(x)).length);
  const hr = new Date().getHours();
  const st = staffOf(f.staff);
  const [limit, setLimit] = React.useState(80);
  // „In Bearbeitung": Umschalter Kunden (nach Auftrag, wie bisher – Standard) ↔ Liste (jede Bewertung / jeder Profil-Auftrag einzeln,
  // neueste Bestellung zuerst). Getrennt gemerkt für Alle / Bewertungen / Profile.
  const [views, setViews] = React.useState(() => { try { return JSON.parse(localStorage.getItem("rr_admin_workview") || "{}") || {}; } catch (e) { return {}; } });
  const isWork = f.tile === "work";
  const flat = isWork && views[f.type] === "list";
  const setView = (v) => setViews((m) => { const n = { ...m, [f.type]: v }; try { localStorage.setItem("rr_admin_workview", JSON.stringify(n)); } catch (e) { /* */ } return n; });
  const sc = useReviewScan(() => { if (ctx.loadPtasks) ctx.loadPtasks(); if (ctx.reload) ctx.reload(true); });
  const snap = React.useRef({});
  // Alle offenen Bewertungen (+ Profil-Aufträge) der gefilterten Aufträge – Basis für Liste, Kunden-Unterlisten und Scan.
  const rows = React.useMemo(() => (isWork ? flatRows(list.map((x) => x.o), ptasks || {}, now) : []), [isWork, list, ptasks, now]);
  rows.forEach((r) => { snap.current[r.k] = r; });
  // Gerade als gelöscht übernommene Bewertungen bleiben bis zum Verlassen sichtbar (grünes Ergebnis), auch wenn sie nicht mehr offen sind.
  const keptRows = Object.keys(sc.res).filter((k) => /^gone/.test(sc.res[k].result) && !rows.some((r) => r.k === k)).map((k) => snap.current[k]).filter(Boolean);
  const allRows = isWork ? [...rows, ...keptRows].sort(SORTS.ordered) : [];
  const shown = flat ? allRows : [];
  const rowsByOrder = {}; for (const r of allRows) if (r.kind === "review") (rowsByOrder[r.o.id] = rowsByOrder[r.o.id] || []).push(r);
  const scanRows = allRows.filter((r) => scannable(r) && !(sc.res[r.k] && /^gone/.test(sc.res[r.k].result)));
  const [opened, setOpened] = React.useState({}); // Kunden-Ansicht: aufgeklappte Aufträge (Standard: zugeklappt)
  // 27.12.2026 (Maximilian: „Bill Krause ist ein Kunde mit offenen Bewertungen, nicht 2 Zeilen"): Bewertungs-Aufträge desselben
  // Kunden (gleiche E-Mail) als EINE Zeile. Profil-Aufträge bleiben einzeln.
  const groups = []; const gIx = {};
  for (const x of list) {
    const em = x.o.service === "reviews" ? String(x.o.email || "").trim().toLowerCase() : "";
    if (em && gIx[em] !== undefined) groups[gIx[em]].push(x);
    else { if (em) gIx[em] = groups.length; groups.push([x]); }
  }
  return (
    <>
      <div className="hd"><div><span>{hr < 11 ? "Guten Morgen" : hr < 18 ? "Hallo" : "Guten Abend"}</span><h1>Aufträge</h1></div>
        <div className="hda">
          <button type="button" className="rfb" aria-label="Aktualisieren" title="Aktualisieren" disabled={ctx.refreshing} onClick={refresh}><RefreshCw className={ctx.refreshing ? "spin" : ""} /><span>{ctx.refreshing ? "Lädt …" : "Aktualisieren"}</span></button>
          <button type="button" className="circ" aria-label="Neue Aufträge" onClick={() => setF({ scope: "open", tile: "new" })}><Bell />{newO.length ? <span className="dot" /> : null}</button>
        </div></div>
      <button type="button" className={"hcard" + (f.tile === "new" ? " on" : "")} onClick={() => setF({ scope: "open", tile: f.tile === "new" ? null : "new" })}>
        <span className="hpill" role="button" tabIndex={0} onClick={(e) => { e.stopPropagation(); ctx.newOrder(); }} onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); ctx.newOrder(); } }}><Plus />Neuer Auftrag<ChevronRight /></span>
        <b>{loaded ? newO.length : "–"}</b>
        <span className="ahs">{newO.length ? "Ältester wartet seit " + fmtAge(oldest) : "Alles abgearbeitet"}</span>
        <img className="himg" src={IMG("hero")} alt="" />
        <span className="hbar"><span className="t"><span>{inWork} von {openN} offenen übernommen</span><span>{openN ? Math.round((inWork / openN) * 100) : 0}%</span></span><span className="bar"><i style={{ "--w": (openN ? (inWork / openN) * 100 : 0) + "%" }} /></span></span>
      </button>
      <div className="sec3 stat-h"><h2>Status</h2><button type="button" className="lk" onClick={() => openSheet({ kind: "scope" })}>{{ open: "Offen", closed: "Abgeschlossen", all: "Alle" }[f.scope]}<ChevronDown /></button></div>
      <div className="gcards">
        {tiles.map((k) => {
          const n = base.filter((x) => !x.o.test && inTile(k, x.bs)).length; const I = TILE_ICON[k];
          return (
            <button key={k} type="button" className={"gc" + (f.tile === k ? " on" : "")} onClick={() => setF({ tile: f.tile === k ? null : k })}>
              <span className="gi">{ST[k].img ? <img src={IMG(ST[k].img)} alt="" /> : <I />}</span>
              <b>{ST[k].l}</b><span className="gn">{n} Aufträge</span>
              <span className="bar sm"><i style={{ "--w": (n / tot) * 100 + "%" }} /></span>
            </button>
          );
        })}
      </div>
      <div className="usrch"><Search /><input type="search" placeholder="Suchen" value={f.q} onChange={(e) => setF({ q: e.target.value })} />
        <button type="button" className="bt" onClick={() => openSheet({ kind: "staff" })}>{st ? <><img src={st.src} alt="" />{st.name}</> : f.staff === "none" ? <><UserX />Ohne</> : <><Users />Betreuer</>}</button></div>
      <div className="sec3"><h2>{f.tile ? ST[f.tile].l : "Alle Aufträge"}</h2>
        <div className="seg2">{[["all", "Alle"], ["reviews", "Bewertungen"], ["profile", "Profile"]].map(([k, l]) => <button key={k} type="button" className={f.type === k ? "on" : ""} onClick={() => setF({ type: k })}>{l}</button>)}</div></div>
      {isWork ? (
        <div className="vbar">
          <div className="seg2 vtog">{[["user", "Kunden", Users], ["list", "Liste", ListIcon]].map(([k, l, I]) => <button key={k} type="button" className={(k === "list" ? flat : !flat) ? "on" : ""} onClick={() => setView(k)}><I />{l}</button>)}</div>
        </div>
      ) : null}
      {isWork && (scanRows.length || sc.scan) ? <ScanCard sc={sc} rows={scanRows} /> : null}
      {isWork ? <GoneList sc={sc} rows={allRows} openOrder={openOrder} onBill={(id) => { openOrder(id); requestAnimationFrame(() => ctx.pushSub("bill", id)); }} toast={ctx.toast} RStars={RStars} /> : null}
      {flat ? (
        <>
          <div className="card ls orv">
            {shown.map((r, j) => <FlatRow key={r.k} r={r} j={j} now={now} sc={sc} openOrder={openOrder} Avatar={Avatar} RStars={RStars} toast={ctx.toast} />)}
            {loaded && !shown.length ? <div className="aempty"><b>Alles erledigt</b>Nichts in Bearbeitung.</div> : null}
            {!loaded ? <div className="aempty"><b>Lädt …</b></div> : null}
          </div>
        </>
      ) : (
      <div className="card ls">
        {groups.slice(0, limit).map((g, j) => (g.length > 1 ? <CustGroupRow key={"g:" + g[0].o.id} g={g} j={j} f={f} ctx={ctx} selId={selId} openOrder={openOrder} isWork={isWork} rowsByOrder={rowsByOrder} opened={opened} setOpened={setOpened} sc={sc} now={now} /> : (({ o, r, bs, b, m }) => {
          // In „Zahlung offen"/„Inkasso" zählt, was jetzt fällig ist – nicht der ganze Bestellwert.
          const dueView = r && r.unpaidN && (f.tile === "pay" || f.tile === "inkasso");
          return (
          <React.Fragment key={o.id}>
          <button type="button" className={"ord" + (selId === o.id ? " sel" : "") + (ctx.leaving && ctx.leaving[o.id] ? " paidout" : "")} style={{ "--pi": Math.min(j, 10) }} onClick={() => openOrder(o.id)}>
            <Avatar o={o} />
            <span className="t"><span className="l1"><b>{o.name || o.company || o.email || o.id}</b>{isFresh(o) ? <span className="ktag knew">Neu</span> : null}<span className="p">{dueView ? <>{money(r.unpaidAmt, cur(o))}<small className="pof"> offen</small></> : orderMoney(o)}</span></span>
              <span className="l2">{o.payFail ? <span className="ktag kfail" title={payFailTitle(o)}><AlertTriangle />Abbuchung fehlgeschlagen</span> : null}<KTag o={o} />{o.pay === "paid" && (b === "new" || b === "work") ? <span className="ktag kpaid" title="Bereits bezahlt – Status prüfen">Bezahlt</span> : null}{payPrefOf(o) ? <span className="ktag kd" title={(o.prepay ? "Vorauszahlung per " : "Will per ") + payPrefOf(o) + " zahlen"}>−{String(o.payPct || 10).replace(".", ",")} %{o.prepay ? " vorab" : ""}</span> : null}{aboOf(o) ? <span className="ktag kabo" title={aboOf(o).label + (aboOf(o).price ? " · " + aboOf(o).price : "")}><ShieldCheck />{aboOf(o).short}</span> : null}{bs.map((x) => <span key={x} className={"dt d-" + x} />)}{bsLabel(bs)}{bs.includes("nopm") ? <small className="pwhy"> ({pendingWhy(o).join(", ")})</small> : null} · <span className={isLate(b, m) ? "late" : ""}>{fmtAge(m)}</span>
                {r ? <> · <b className="rvp">{r.removed}/{r.total} gelöscht</b>{r.unpaidN && !dueView ? <> · <b className="rvo">{money(r.unpaidAmt, cur(o))} offen</b></> : null}</> : o.service === "reviews" ? <> · {(o.reviewItems || []).length} Bew.</> : null}</span>
              {o.addr ? <span className="l3">{profLoc(o)}</span> : null}</span>
          </button>
          {isWork && rowsByOrder[o.id] ? <OrderReviews rows={rowsByOrder[o.id]} open={!!opened[o.id]} toggle={() => setOpened((c) => ({ ...c, [o.id]: !c[o.id] }))} sc={sc} now={now} Avatar={Avatar} RStars={RStars} openOrder={openOrder} toast={ctx.toast} /> : null}
          </React.Fragment>
          );
        })(g[0])))}
        {groups.length > limit ? <button type="button" className="more-b" onClick={() => setLimit((x) => x + 100)}>Weitere {groups.length - limit} anzeigen</button> : null}
        {loaded && !list.length ? <div className="aempty"><b>Alles erledigt</b>Keine Aufträge hier.</div> : null}
        {!loaded ? <div className="aempty"><b>Lädt …</b></div> : null}
      </div>
      )}
    </>
  );
}

/* Mehrere Bewertungs-Aufträge eines Kunden als eine Zeile (27.12.2026). Klick öffnet den neuesten ungesehenen, sonst den dringendsten Auftrag;
   dort zeigt „Bewertungen ansehen" alle Bewertungen des Kunden über alle Aufträge. */
const ST_ORDER = ["new", "work", "nopm", "pay", "inkasso", "deleted", "cancel"];
function CustGroupRow({ g, j, f, ctx, selId, openOrder, isWork, rowsByOrder, opened, setOpened, sc, now }) {
  const lead = g.reduce((a, x) => (x.m > a.m ? x : a), g[0]);
  const o = lead.o; const c = cur(o);
  const fresh = g.filter((x) => isFresh(x.o)).sort((a, b) => lastOrderAt(b.o) - lastOrderAt(a.o))[0];
  const sum = g.reduce((t, x) => t + (Number(orderTotal(x.o)) || 0), 0);
  const bsAll = ST_ORDER.filter((k) => g.some((x) => x.bs.includes(k)));
  const rr = g.map((x) => x.r).filter(Boolean);
  const removed = rr.reduce((t, r) => t + r.removed, 0), total = rr.reduce((t, r) => t + r.total, 0);
  const unpaidN = rr.reduce((t, r) => t + (r.unpaidN || 0), 0), unpaidAmt = rr.reduce((t, r) => t + (r.unpaidAmt || 0), 0);
  const nRev = g.reduce((t, x) => t + (x.o.reviewItems || []).length, 0);
  const fail = g.find((x) => x.o.payFail);
  const key = "g:" + String(o.email || "").toLowerCase();
  const rows = isWork ? g.flatMap((x) => rowsByOrder[x.o.id] || []) : [];
  return (
    <React.Fragment>
      <button type="button" className={"ord" + (g.some((x) => x.o.id === selId) ? " sel" : "")} style={{ "--pi": Math.min(j, 10) }} onClick={() => openOrder((fresh || lead).o.id)}>
        <Avatar o={o} />
        <span className="t"><span className="l1"><b>{o.name || o.company || o.email || o.id}</b>{fresh ? <span className="ktag knew">Neu</span> : null}<span className="p">{unpaidN && (f.tile === "pay" || f.tile === "inkasso") ? <>{money(unpaidAmt, c)}<small className="pof"> offen</small></> : money(sum, c)}</span></span>
          <span className="l2">{fail ? <span className="ktag kfail" title={payFailTitle(fail.o)}><AlertTriangle />Abbuchung fehlgeschlagen</span> : null}<KTag o={o} /><span className="ktag kgrp" title={g.map((x) => x.o.id).join(", ")}>{g.length} Aufträge</span>{bsAll.map((x) => <span key={x} className={"dt d-" + x} />)}{bsLabel(bsAll)} · <span className={isLate(lead.b, lead.m) ? "late" : ""}>{fmtAge(lead.m)}</span>
            {total ? <> · <b className="rvp">{removed}/{total} gelöscht</b>{unpaidN ? <> · <b className="rvo">{money(unpaidAmt, c)} offen</b></> : null}</> : <> · {nRev} Bew.</>}</span>
          {o.addr ? <span className="l3">{profLoc(o)}</span> : null}</span>
      </button>
      {isWork && rows.length ? <OrderReviews rows={rows} open={!!opened[key]} toggle={() => setOpened((m) => ({ ...m, [key]: !m[key] }))} sc={sc} now={now} Avatar={Avatar} RStars={RStars} openOrder={openOrder} toast={ctx.toast} /> : null}
    </React.Fragment>
  );
}

/* Alle Bewertungen eines Kunden über alle seine Bewertungs-Aufträge (27.12.2026): offen · gelöscht · ohne Löschung. */
const CR_OPEN = ["new", "working", "software", "sw_accepted"];
/** Als gelöscht abgerechnet/vermerkt (auch ohne Partner-Aufgabe, z. B. Admin „als gelöscht vermerkt") – wie revState. */
const billedSet = (o) => new Set([...(o.reviewsRemovedAll || []), ...(o.reviewsRemoved || [])].map((x) => (typeof x === "string" ? x : keyOf(x))));
export function CustomerReviewsScreen({ ctx, id }) {
  const { orders, back, ptasks, openSheet, isDesk } = ctx;
  const o0 = orders.find((x) => x.id === id);
  if (!o0) return <Nav back={back} isDesk={isDesk} />;
  const em = String(o0.email || "").trim().toLowerCase();
  const mine = orders.filter((x) => x.service === "reviews" && (x.id === o0.id || (em && String(x.email || "").trim().toLowerCase() === em)))
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  const rows = mine.flatMap((o) => {
    const pt = (ptasks[o.id] || []).filter((t) => t.status !== "cancelled");
    const by = Object.fromEntries(pt.map((t) => [t.itemKey, t]));
    const acc = acceptedKeys(o);
    const billed = billedSet(o);
    return (o.reviewItems || []).map((it, i) => {
      const k = keyOf(it); const t = by[k];
      if (billed.has(k) && !(t && t.status === "removed")) return { o, it, i, t, grp: "done", st: ["Gelöscht", "var(--success)"] };
      const grp = o.status === "storniert" ? "other" : t ? (t.status === "removed" ? "done" : CR_OPEN.includes(t.status) ? "open" : "other") : acc && !acc.has(k) ? "other" : "open";
      const st = o.status === "storniert" ? ["Auftrag storniert", "var(--g3)"] : t ? PS[t.status] || PS.new : acc && !acc.has(k) ? ["Abgelehnt (nicht angenommen)", "var(--g3)"] : ["Offen · nicht beim Partner", "var(--orange-800)"];
      return { o, it, i, t, grp, st };
    });
  });
  const G = [["open", "Offen"], ["done", "Gelöscht"], ["other", "Ohne Löschung / storniert"]];
  const n = (g) => rows.filter((r) => r.grp === g).length;
  return (
    <>
      <Nav back={back} isDesk={false} />
      <div className="dh"><div><h1>Bewertungen</h1><p>{o0.name || o0.company || o0.email} · {mine.length} Auftr{mine.length === 1 ? "ag" : "äge"}</p>{o0.email ? <p className="ploc">{o0.email}</p> : null}</div></div>
      <div className="rsum"><div><b>{n("open")}</b><span>Offen</span></div><div><b>{n("done")}</b><span>Gelöscht</span></div><div><b>{rows.length}</b><span>Bestellt</span></div></div>
      {G.map(([g, l]) => (n(g) ? (
        <React.Fragment key={g}>
          <div className="sec3"><h2>{l} · {n(g)}</h2></div>
          <div className="card ls">
            {rows.filter((r) => r.grp === g).map((r) => (
              <button key={r.o.id + ":" + r.i} type="button" className={"rvr" + (g === "other" ? " off" : "")} onClick={() => openSheet({ kind: "rv", forId: r.o.id, idx: r.i })}>
                <span className="th">{g === "done" ? <CheckCircle2 /> : g === "other" ? <Ban /> : <MessageSquareText />}</span>
                <span className="t"><b>{r.t ? r.t.code + " · " : ""}{r.it.name || "Bewertung"} <RStars n={rvStars(r.it, r.t)} /></b>
                  <span style={{ color: r.st[1] }}>{r.st[0]}{r.t && r.t.removed && g === "done" ? " · " + new Date(r.t.removed).toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit" }) : ""}</span>
                  <span style={{ color: "var(--g3)", fontSize: 12 }}>{r.o.id}{r.o.profile || r.o.company ? " · " + (r.o.profile || r.o.company) : ""}{Number(r.it.cp) > 0 ? " · " + money(Number(r.it.cp), cur(r.o)) : ""}</span></span>
                <ChevronRight />
              </button>
            ))}
          </div>
        </React.Fragment>
      ) : null))}
      {!rows.length ? <div className="aempty"><b>Keine Bewertungen</b>Für diesen Kunden ist nichts gespeichert.</div> : null}
    </>
  );
}

/* ---------------- Auftrag ---------------- */
export function OrderDetail({ ctx, id }) {
  const { orders, now, back, openSheet, act, pushReviews, ptasks, tplCount, isDesk } = ctx;
  const o = orders.find((x) => x.id === id);
  if (!o) return <><Nav back={back} isDesk={isDesk} /><div className="aempty"><b>Nicht gefunden</b>Dieser Auftrag ist nicht (mehr) in der Liste.</div></>;
  const pt = ptasks[o.id] || [];
  const r = revState(o, pt);
  const bs = bucketsOf(o, now, pt), b = mainBucket(bs), m = ageOf(o, b, r, now), late = isLate(b, m);
  const s = staffOf(o.assignee);
  const isRev = o.service === "reviews";
  const items = o.reviewItems || [];
  const removedN = pt.filter((t) => t.status === "removed").length;
  // „Dem Partner entziehen": was beim Partner noch offen ist (nicht gelöscht, nicht abgerechnet) bzw. schon zurückgezogen wurde.
  const wdOpen = pt.filter((t) => ["new", "working", "software", "not_possible"].includes(t.status) && !t.paid && !t.payoutId);
  const wdDone = withdrawnFree(pt).length;
  const freeN = isRev && o.service === "reviews" ? freeItems(o, pt).length : 0;
  const refOpen = Math.round(pt.filter((t) => t.refund && !t.refund.settled).reduce((a, t) => a + Number(t.refund.usd || 0), 0) * 100) / 100;
  const accN = o.reviewsAccepted ? o.reviewsAccepted.length : items.length;
  const f = o.form || {};
  // Weitere offene Zahlungen desselben Kunden (gleiche E-Mail) – gleiche Methode = Sammelzahlung möglich.
  const em = String(o.email || "").toLowerCase();
  const sibs = em ? orders.filter((x) => x.id !== o.id && String(x.email || "").toLowerCase() === em && x.status !== "storniert" && payOpen(x, now, ptasks)) : [];
  const same = sibs.filter((x) => (payPrefOf(x) || "") === (payPrefOf(o) || ""));
  const stepIx = b === "new" ? 0 : b === "work" ? 2 : b === "pay" || b === "inkasso" ? 3 : b === "deleted" ? 4 : -1;
  const altHref = `/admin/alt?order=${encodeURIComponent(o.id)}`;
  const doneBtn = (lbl) => <button type="button" className="cta ok" onClick={() => { act.done(o); back(); }}><CheckCircle2 />{lbl}</button>;
  const primary =
    // Vorauszahlung PayPal/Wise (25.11.2026): erst wenn das Geld da ist → „Zahlung erhalten" startet den Auftrag.
    o.prepay && o.prepay.status === "pending" && o.status !== "storniert" ? <PrepayPaidBtn o={o} ctx={ctx} />
    : o.prepay && o.prepay.status === "paid" && b === "new" ? <button type="button" className="cta or" onClick={() => act.start(o)}><Hand />{o.assignee ? "Bearbeitung starten" : "Übernehmen & starten"} · vorausbezahlt</button>
    : o.prepay && o.prepay.status === "paid" && b === "work" ? <PrepayDoneBtn o={o} ctx={ctx} back={back} />
    // Schon bezahlt, Status aber noch Neu/In Bearbeitung → einfach abschließen (kein Zahlungslink, keine Mahnung).
    : o.pay === "paid" && (b === "new" || b === "work") ? doneBtn("Als erledigt markieren · bereits bezahlt")
    // Gelöscht, aber noch nicht abgerechnet → zuerst Löschbestätigung + Rechnung (sonst würde die Mahnung alle Bewertungen anmahnen).
    // Zahlung offen / Inkasso → eigener Block (PayActions: eskalierender Hauptbutton + „Zahlung bereits erhalten?").
    : payOpen(o, now, ptasks) && (b === "pay" || b === "inkasso") ? null
    // Partner arbeitet schon, wir haben aber noch nicht übernommen → Übernehmen bleibt sichtbar.
    : r && b === "work" ? (o.status === "new" ? <button type="button" className="cta or" onClick={() => act.start(o)}><Hand />Übernehmen · Partner arbeitet schon</button> : null)
    : b === "new" ? <button type="button" className="cta or" onClick={() => act.start(o)}><Hand />{o.assignee ? "Bearbeitung starten" : "Übernehmen & starten"}</button>
    : b === "pay" || b === "inkasso" ? <button type="button" className={"cta" + (b === "inkasso" ? " red" : "")} onClick={() => act.remind(o)}>{b === "inkasso" ? <Gavel /> : <Send />}Mahnung senden{o.mahnungCount ? ` · ${o.mahnungCount} bisher` : ""}</button>
    // Zahlungsart im Dashboard hinterlegt → kein Zahlungslink: „Löschung abgeschlossen" bucht automatisch ab (Schutz als Abo).
    : b === "work" && !isRev && o.autoPay && !o.payGate && o.pay !== "paid" ? <button type="button" className="cta ok" onClick={() => openSheet({ kind: "autodone", forId: o.id })}><CheckCircle2 />Löschung abgeschlossen · wird abgebucht</button>
    // Zahlungsart fehlt noch (Dashboard) → warten, nichts senden.
    : b === "work" && !isRev && o.autoPay && o.payGate ? <button type="button" className="cta gh" disabled><CreditCard />Wartet auf Zahlungsart des Kunden</button>
    // Zahlt per Überweisung → kein Zahlungslink: als gelöscht markieren → „Zahlung offen", dort händisch „Als bezahlt markieren".
    : b === "work" && !isRev && o.payTransfer && o.pay !== "paid" ? doneBtn("Löschung abgeschlossen · zahlt per Überweisung")
    // Profil gelöscht → Zahlungslink senden (Link vorher ansehen/ändern); „ohne Link erledigt" steckt im Sheet.
    : b === "work" && !isRev ? <button type="button" className="cta or" onClick={() => openSheet({ kind: "paylink", forId: o.id })}><CreditCard />Zahlungslink senden</button>
    // Bewertungen ohne Partner-Aufgaben (manuell bearbeitet) → wie früher abschließen.
    : b === "work" ? <button type="button" className="cta or" onClick={() => ctx.pushSub("bill", o.id)}><Receipt />Gelöschte abrechnen</button>
    : b === "cancel" ? <button type="button" className="cta" onClick={() => act.reactivate(o)}><RotateCcw />Auftrag reaktivieren</button>
    : null;
  return (
    <>
      <Nav back={back} isDesk={isDesk} right={<a className="circ" href={`/admin/alt?order=${encodeURIComponent(o.id)}`} aria-label="Im alten Admin öffnen" title="Im alten Admin öffnen"><MoreHorizontal /></a>} />
      <div className="dh"><Avatar o={o} big /><div><h1>{o.name || o.company || o.email}</h1><p>{o.id} · {SERVICE_L[o.service] || o.service}</p>{o.addr ? <p className="ploc">{profLoc(o)}</p> : null}</div></div>
      <div className="amt"><div className="k">{orderParts(o).parts.length > 1 ? "Gesamt" : "Bestellwert"}</div><div className="v">{orderMoney(o)}</div>
        {orderParts(o).parts.length > 1 ? <div className="amtp">{orderParts(o).parts.map(([l, v]) => `${l} ${money(v, cur(o))}`).join(" + ")}</div> : null}
        {aboOf(o) && aboOf(o).recurring ? <div className="abo"><ShieldCheck /><b>{aboOf(o).label}</b>{aboOf(o).next ? <span>{aboOf(o).next}</span> : null}</div> : null}
        <div className="r">{bs.map((x) => <span key={x} className="st"><span className={"dt d-" + x} />{ST[x].l}</span>)}<span className={"tm" + (late ? " late" : "")}>{late ? <AlarmClock /> : <Clock />}seit {fmtAge(m)}</span></div>
        {r ? (
          <div className="rvst">
            <span><b>{r.removed}/{r.total}</b> gelöscht</span>
            {r.open ? <span><b>{r.open}</b> beim Partner{r.working !== r.open ? ` (${r.working} in Arbeit)` : ""}</span> : null}
            {r.free ? <span><b>{r.free}</b> offen · nicht beim Partner</span> : null}
            {r.software ? <span><b>{r.software}</b> Software · wartet auf Kunde</span> : null}
            {o.payHold ? <span className="due"><b>Pausiert</b> · Zwischenzahlung offen</span> : null}
            {r.notPossible ? <span><b>{r.notPossible}</b> nicht möglich</span> : null}
            {wdDone ? <span><b>{wdDone}</b> dem Partner entzogen · frei</span> : null}
            {refOpen ? <span className="due"><b>${refOpen}</b> Rückforderung an Partner offen</span> : null}
            {r.unpaidN ? <span className="due"><b>{money(r.unpaidAmt, cur(o))}</b> offen · {r.unpaidN} Bew.{r.unbilledN ? ` · ${r.unbilledN} noch nicht abgerechnet` : ""}</span> : null}
          </div>
        ) : null}
        {isRev ? <button type="button" className="amrv" onClick={() => ctx.pushSub("creviews", o.id)}><StarOff />Bewertungen ansehen<span>{custRevCount(o, orders, ptasks)}</span><ChevronRight /></button> : null}</div>
      {o.payFail && o.status !== "storniert" ? <PayFailBanner o={o} ctx={ctx} /> : null}
      {o.prepay && o.status !== "storniert" ? <PrepayBanner o={o} /> : null}
      {payPrefOf(o) && !o.prepay && o.status !== "storniert" ? (
        <div className="disc">
          <span className="di"><Percent /></span>
          <span className="t"><b>Kunde möchte per {payPrefOf(o)} zahlen → {String(o.payPct || 10).replace(".", ",")} % Rabatt gewähren</b>
            <span>{isRev ? "Gilt auf die gelöschten Bewertungen" : <>Statt {computeOffer(o).regular} nur <b>{computeOffer(o).paypal}</b> · spart {computeOffer(o).savings}</>}{o.paypal && o.paypal !== "ja" ? <> · PayPal: {o.paypal}</> : null}</span>
            {isRev || (o.lang || "de") !== "de" ? <span>Mahnungen gehen deshalb als {payPrefOf(o)}-Text ohne Stripe-Link raus.</span> : null}</span>
        </div>
      ) : null}
      {isRev && o.reasons && o.reasons.status === "pending" && o.status !== "storniert" ? <ReasonsBox o={o} ctx={ctx} /> : null}
      {isRev && o.verify && o.status !== "storniert" ? <VerifyBox o={o} ctx={ctx} /> : null}
      {o.rights && o.status !== "storniert" && o.rights.status !== "declined" ? (
        <div className={"disc" + (o.rights.status === "pending" ? " due" : "")}>
          <span className="di"><KeyRound /></span>
          <span className="t">{o.rights.status === "pending"
            ? <><b>Keine Rechte · wartet auf Entscheidung des Kunden</b><span>Mail mit Dashboard-Link ist raus{o.rights.at ? " (" + new Date(o.rights.at).toLocaleString("de-AT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + ")" : ""}. Kunde wählt im Dashboard: fortfahren (+{money(o.rights.extra, cur(o))} bei Erfolg, Zahlungsart hinterlegen) oder stornieren.</span></>
            : <><b>Keine Rechte · Kunde hat zugestimmt (+{money(o.rights.extra, cur(o))})</b><span>{o.rights.prevAmount != null ? `Preis ${money(o.rights.prevAmount, cur(o))} → ${money(o.amount, cur(o))}. ` : ""}{o.payGate ? "Zahlungsart fehlt noch – danach weitermachen." : "Jetzt Zugriff über Google beantragen und Profil verifizieren (bis zu 5 Tage)."}</span></>}</span>
        </div>
      ) : null}
      {o.pgStale && o.status !== "storniert" ? (
        <div className="disc due">
          <span className="di"><CalendarClock /></span>
          <span className="t"><b>Zahlungsdaten fehlen · Storno am {new Date(o.pgStale.cancelAt).toLocaleDateString("de-AT")}</b>
            <span>Alle Erinnerungen sind raus, der Kunde hat die finale Mail. Hinterlegt er bis dahin keine Zahlungsart, wird {o.pgStale.keys ? "die Nachbestellung" : "der Auftrag"} automatisch storniert (Storno-Mail, keine Kosten).</span>
            {!o.payGate ? <TransferBtn o={o} ctx={ctx} /> : null}</span>
        </div>
      ) : null}
      {o.payTransfer && !o.payGate && o.pay !== "paid" && o.status !== "storniert" ? (
        <div className="disc">
          <span className="di"><Receipt /></span>
          <span className="t"><b>Zahlt per Überweisung</b>
            <span>Keine automatische Abbuchung, kein Zahlungslink. {b === "pay" || b === "inkasso" ? "Sobald das Geld da ist: unten „Als bezahlt markieren“." : "Nach der Löschung „Löschung abgeschlossen“ → Auftrag kommt in „Zahlung offen“, dort händisch als bezahlt markieren."}</span></span>
        </div>
      ) : null}
      {o.payGate && o.status !== "storniert" ? (
        <div className="disc">
          <span className="di"><CreditCard /></span>
          <span className="t"><b>Wartet auf Zahlungsart des Kunden</b>
            <span>{o.payGate.keys ? `${o.payGate.keys.length} ${o.payGate.keys.length === 1 ? "nachbestellte Bewertung startet" : "nachbestellte Bewertungen starten"} erst, wenn der Kunde im Dashboard eine Zahlungsart hinterlegt hat. Die übrigen laufen weiter.` : "Der Auftrag startet, sobald der Kunde im Dashboard eine Zahlungsart hinterlegt hat."}</span>
            <TransferBtn o={o} ctx={ctx} /></span>
        </div>
      ) : null}
      {primary ? <div className="ctas" style={{ margin: "4px 0 14px" }}>{primary}
        {/* Profil vor der Zahlung: Zahlungslink ändern (z. B. Upgrade auf Lebenslang) – im Zahlung-offen-Block steckt er in PayActions. */}
        {!isRev && !o.payTransfer && o.pay !== "paid" && o.status !== "storniert" && (b === "new" || b === "work") ? <button type="button" className="paylk" onClick={() => openSheet({ kind: "paylinkchg", forId: o.id })}><RefreshCw />Zahlungslink ändern{o.payLink ? " · manuell gewählt" : ""}</button> : null}
      </div> : null}
      {payOpen(o, now, ptasks) && sibs.length ? (
        <div className="disc sib">
          <span className="di"><Layers /></span>
          <span className="t"><b>Kunde hat noch {sibs.length} weitere offene Zahlung{sibs.length > 1 ? "en" : ""}</b>
            {sibs.map((x) => <span key={x.id}>#{x.id} · {payPrefOf(x) || "Karte (Stripe)"}{(payPrefOf(x) || "") === (payPrefOf(o) || "") ? " · gleiche Methode" : ""}</span>)}
            <span>{same.length ? <>Im Kunden-Dashboard sieht er {payPrefOf(o) ? `alle ${payPrefOf(o)}-Aufträge` : "alle Karten-Aufträge"} als eine Summe. Kommt eine Sammelzahlung, unten alle zusammen auf bezahlt setzen – er bekommt dann <b>eine</b> Bestätigung.</> : "Andere Methode – wird separat bezahlt."}</span></span>
        </div>
      ) : null}
      {payOpen(o, now, ptasks) ? <PayBlock o={o} ctx={ctx} r={r} group={same} altHref={altHref} /> : null}
      {o.pay === "paid" && o.status !== "storniert" ? <CorrectPayBtn o={o} ctx={ctx} /> : null}
      <div className="info">
        <button type="button" className="ir" onClick={() => openSheet({ kind: "staff", forId: o.id })}>
          {s ? <img src={s.src} alt="" /> : <span className="ico"><UserPlus /></span>}
          <span className="t"><span>Betreuer</span><b>{s ? s.name : "Nicht zugewiesen"}</b></span><ChevronRight /></button>
        {profileHref(o) ? <a className="ir" href={profileHref(o)} target="_blank" rel="noopener noreferrer"><span className="ico"><MapPin /></span>
          <span className="t"><span>Zum Profil</span><b>{o.profile || o.company || "Google-Profil öffnen"}</b></span><ChevronRight /></a> : null}
        <button type="button" className="ir" onClick={() => ctx.pushSub("info", o.id)}>
          <span className="ico"><ClipboardList /></span>
          <span className="t"><span>Bestellinfo</span><b>{[o.email, isRev ? `${items.length} Bewertungen` : (o.profile || o.company), o.source && o.source.label].filter(Boolean).join(" · ") || "—"}</b></span>
          <ChevronRight /></button>
        {payOpen(o, now, ptasks) ? <PayInfoRows o={o} ctx={ctx} /> : null}
        <MailRow o={o} ctx={ctx} payOpen={payOpen(o, now, ptasks)} />
        {o.status !== "storniert" ? <button type="button" className="ir" onClick={() => ctx.pushSub("prices", o.id)}><span className="ico"><Percent /></span><span className="t"><span>Preis</span><b>{orderMoney(o)} · anpassen</b></span><ChevronRight /></button> : null}
        {o.status !== "storniert" && o.email && (isRev || o.autoPay) ? <CovCheckRow o={o} ctx={ctx} /> : null}
        {!isRev && o.status !== "storniert" && !(o.rights && o.rights.status === "accepted") ? <button type="button" className="ir" disabled={!o.email} onClick={() => openSheet({ kind: "tplsend", forId: o.id, key: "keine-rechte", label: "Keine Rechte" })}><span className="ico"><KeyRound /></span><span className="t"><span>Keine Rechte</span><b>{o.rights && o.rights.status === "pending" ? "Gesendet · wartet auf Entscheidung im Dashboard · erneut senden" : `Mail senden · +${cur(o) === "$" ? "$290" : "290 €"} bei Erfolg, ${(o.lang || "de") === "de" ? "Kunde antwortet per Mail" : "Kunde entscheidet im Dashboard"}`}</b></span><ChevronRight /></button> : null}
      </div>
      <div className="cact">
        <a href={o.email ? `mailto:${o.email}` : undefined}><span><Mail /></span>E-Mail</a>
        <a href={o.phone ? `sms:${o.phone.replace(/\s+/g, "")}` : undefined} aria-disabled={!o.phone}><span><MessageCircle /></span>SMS</a>
        <a href={o.phone ? `tel:${o.phone.replace(/\s+/g, "")}` : undefined} aria-disabled={!o.phone}><span><Phone /></span>Anrufen</a>
        <button type="button" className="dsh" disabled={!o.email} onClick={() => openCustDash(o, ctx.toast)}><span><LayoutDashboard /></span>Dashboard</button>
      </div>
      <div className="bigs">
        <button type="button" className="big" onClick={() => openSheet({ kind: "tpl", forId: o.id })}><span className="bi"><img src={IMG("tpl")} alt="" /></span><b>Vorlage senden</b><span>{tplCount ? tplCount + " Vorlagen" : "5 beliebte"}</span></button>
        <button type="button" className="big" onClick={() => openSheet({ kind: "fb", forId: o.id })}><span className="bi"><img src={IMG("fb")} alt="" /></span><b>Fragebogen</b><span>{f.filledAt ? "Ausgefüllt" : "Offen"}</span></button>
        <button type="button" className="big" onClick={() => pushReviews(o.id)}><span className="bi"><img src={IMG("rev")} alt="" /></span><b>{isRev ? "Bewertungen" : "Screenshots"}</b><span>{isRev ? `${items.length} · ${removedN} gelöscht` : "Profil"}</span></button>
      </div>
      {isRev ? (
        <div className="info"><button type="button" className="ir" onClick={() => pushReviews(o.id)}><span className="ico"><StarOff /></span><span className="t"><span>Bewertungen</span><b>{items.length} eingereicht · {accN} angenommen · {removedN} gelöscht</b></span><ChevronRight /></button>
          {wdOpen.length && o.status !== "storniert" ? <button type="button" className="ir" onClick={() => openSheet({ kind: "rvwithdraw", forId: o.id })}><span className="ico"><Undo2 /></span><span className="t"><span>Dem Partner entziehen</span><b>{wdOpen.length === 1 ? `${wdOpen[0].code} · offen beim Partner` : `${wdOpen.length} offen beim Partner`}</b></span><ChevronRight /></button> : null}
          {freeN && o.status !== "storniert" ? <button type="button" className="ir" onClick={() => openSheet({ kind: "rvassign", forId: o.id })}><span className="ico"><Redo2 /></span><span className="t"><span>Dem Partner zuweisen</span><b>{freeN === 1 ? "1 Bewertung nicht beim Partner" : `${freeN} nicht beim Partner`}{wdDone ? ` · ${wdDone} entzogen` : ""}</b></span><ChevronRight /></button> : null}
          {o.status !== "storniert" ? <button type="button" className="ir" onClick={() => ctx.pushSub("addrev", o.id)}><span className="ico"><Plus /></span><span className="t"><span>Nachbestellung</span><b>Bewertung hinzufügen</b></span><ChevronRight /></button> : null}
          {o.status !== "storniert" ? <button type="button" className="ir" onClick={() => ctx.pushSub("bill", o.id)}><span className="ico"><Receipt /></span><span className="t"><span>Abrechnung</span><b>Gelöschte Bewertungen abrechnen</b></span><ChevronRight /></button> : null}</div>
      ) : null}
      <ActivityRow o={o} onOpen={() => ctx.pushAct(o.id)} />
      {stepIx >= 0 ? (
        <>
          <div className="lbl">Fortschritt</div>
          <div className="asteps">
            {[["new", "Bestellung eingegangen"], ["work", "Löschung läuft"], ["del", r ? `Gelöscht · ${r.removed}/${r.total}` : "Gelöscht"], ["pay", b === "inkasso" ? "Zahlung (Inkasso)" : "Bezahlt"]].map(([k, lb], i) => {
              // Unser Ablauf: erst löschen, dann bezahlen → Zahlung offen/Inkasso = Schritt 4 aktiv.
              // Bewertungen: solange beim Partner noch etwas läuft, steht der Auftrag bei „Löschung läuft".
              const rank = b === "new" ? 0 : b === "work" || bs.includes("work") ? 1 : b === "pay" || b === "inkasso" ? 3 : 4;
              const done = i < rank, curS = i === rank;
              return <div key={k} className={"stp" + (done ? " done" : curS ? " cur" : "")}><i>{done ? <Check /> : null}</i><b>{lb}</b>{curS ? <span>seit {fmtAge(m)}</span> : null}</div>;
            })}
          </div>
        </>
      ) : <div className="cxl"><Ban /><span><b>Storniert</b>Der Kunde zahlt nichts. Offene Partner-Aufgaben wurden zurückgezogen.</span></div>}
      {o.status !== "storniert" ? <button type="button" className="dz" onClick={() => act.storno(o)}><Ban />Auftrag stornieren</button> : null}
      <div style={{ height: 8 }} />
    </>
  );
}

/** Gründe je Bewertung (Dashboard): Kunde muss je Bewertung den Richtlinien-Verstoß angeben + bestätigen → erst dann Start.
 *  Admin kann überspringen (Gründe liegen schon vor, z. B. per Mail). */
export const REASON_L = { fake: "Kein echter Kunde / Fake", conflict: "Mitbewerber / (Ex-)Mitarbeiter", false: "Falsche Behauptungen", insult: "Beleidigung / Belästigung", offtopic: "Themenfremd", hate: "Hassrede / Diskriminierung", personal: "Persönliche Daten", offensive: "Anstößig / illegal", impersonation: "Identitätsbetrug", legal: "Rechtliche Meldung", other: "Anderer Grund" };
/** „Zahlt per Überweisung" (z. B. Telefon-Bestellung): Zahlungsart-Schritt entfällt, keine automatische Abbuchung,
 *  Erinnerungen/Auto-Storno aus → Auftrag startet (Pending → Neu). 2× tippen zur Bestätigung. */
function TransferBtn({ o, ctx }) {
  const [busy, setBusy] = React.useState(false);
  const [arm, setArm] = React.useState(false);
  const go = async () => {
    if (!arm) { setArm(true); setTimeout(() => setArm(false), 4000); return; }
    setBusy(true);
    try {
      const r = await payGateTransfer(o.id);
      const w = (r.waiting || []).length ? ` · wartet noch auf: ${r.waiting.join(" + ")}` : "";
      if (ctx.toast) ctx.toast(`Zahlt per Überweisung${r.started ? ` – ${r.started} ans Partner-Board` : ""}${w}`);
      if (ctx.reload) await ctx.reload(true); if (ctx.loadPtasks) ctx.loadPtasks();
    } catch (e) { if (ctx.toast) ctx.toast("Fehler: " + (e.message || e)); }
    setBusy(false); setArm(false);
  };
  return (
    <span className="vfy-b"><button type="button" className={arm ? "go" : ""} disabled={busy} onClick={go}>{busy ? "…" : arm ? "Wirklich? Keine Abbuchung, Rechnung per Überweisung" : "Zahlt per Überweisung"}</button></span>
  );
}

function ReasonsBox({ o, ctx }) {
  const g = o.reasons || {};
  const [busy, setBusy] = React.useState(false);
  const [arm, setArm] = React.useState(false);
  const n = Array.isArray(g.keys) ? g.keys.length : (o.reviewItems || []).length;
  const skip = async () => {
    if (!arm) { setArm(true); setTimeout(() => setArm(false), 4000); return; }
    setBusy(true);
    try { const r = await reasonsSet(o.id, "skip"); if (ctx.toast) ctx.toast(r.started ? `Übersprungen – ${r.started} ans Partner-Board` : "Übersprungen – startet, sobald sonst nichts mehr fehlt"); if (ctx.refresh) ctx.refresh(); if (ctx.loadPtasks) ctx.loadPtasks(); }
    catch (e) { if (ctx.toast) ctx.toast(e.message || "Fehler"); }
    setBusy(false); setArm(false);
  };
  return (
    <div className="disc vfy">
      <span className="di"><ShieldCheck /></span>
      <span className="t"><b>Gründe je Bewertung · wartet auf Kunde</b>
        <span>{Array.isArray(g.keys) ? `${n} nachbestellte Bewertung${n === 1 ? "" : "en"} warten` : `Ganzer Auftrag wartet (${n} Bewertung${n === 1 ? "" : "en"})`} – der Kunde tippt im Dashboard je Bewertung den Grund an und bestätigt (AGB 3.4). Erinnerungen laufen automatisch.</span>
        <span className="vfy-b"><button type="button" className={arm ? "go" : ""} disabled={busy} onClick={skip}>{busy ? "…" : arm ? "Wirklich überspringen?" : "Überspringen (Gründe liegen vor)"}</button></span>
      </span>
    </div>
  );
}

/** Inhaber-Nachweis (Bewertung mit 4–5 Sternen beauftragt): Status, Dokument ansehen, selbst freigeben/ablehnen.
 *  Freigabe → Auftrag geht aufs Partner-Board (normaler Ablauf). */
function VerifyBox({ o, ctx }) {
  const v = o.verify || {};
  const [busy, setBusy] = React.useState("");
  const [st, setSt] = React.useState(v.status);
  React.useEffect(() => setSt(v.status), [v.status]);
  const ok = st === "ok";
  const L = { pending: v.doc ? "Hochgeladen · KI nicht erreichbar – bitte selbst prüfen" : "Wartet auf Upload des Kunden", checking: "KI prüft gerade …", rejected: "Von " + (v.by === "admin" ? "uns" : "der KI") + " abgelehnt", ok: "Freigegeben" + (v.by === "admin" ? " (Admin)" : v.by === "reuse" ? ` (schon in ${v.from || "früherem Auftrag"}, gleiches Profil)` : " (KI)") };
  const vn = Array.isArray(v.keys) ? v.keys.length : null;
  const show = async () => {
    setBusy("doc");
    const w = window.open("", "_blank");
    try {
      const r = await verifyDoc(o.id);
      const bin = atob(r.data); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([u8], { type: r.mime }));
      if (w && !w.closed) w.location.href = url; else window.open(url, "_blank");
      if (r.result && ctx.toast) ctx.toast(`KI: ${r.result.approve ? "passt" : "passt nicht"} · ${Math.round((r.result.confidence || 0) * 100)} % · ${r.result.doc_type || ""}`);
    } catch (e) { if (w && !w.closed) w.close(); if (ctx.toast) ctx.toast(e.message || "Kein Dokument"); }
    setBusy("");
  };
  const set = async (action) => {
    let reason = "";
    if (action === "reject") { reason = window.prompt("Grund für den Kunden (wird im Dashboard angezeigt):", "") || ""; if (!reason.trim()) return; }
    setBusy(action);
    try { const r = await verifySet(o.id, action, reason); setSt(r.status); if (ctx.toast) ctx.toast(action === "approve" ? "Freigegeben – Auftrag ist auf dem Partner-Board" : "Abgelehnt"); if (ctx.refresh) ctx.refresh(); if (ctx.loadPtasks) ctx.loadPtasks(); }
    catch (e) { if (ctx.toast) ctx.toast(e.message || "Fehler"); }
    setBusy("");
  };
  return (
    <div className={"disc vfy" + (ok ? " ok" : "")}>
      <span className="di"><ShieldCheck /></span>
      <span className="t"><b>Inhaber-Nachweis · {L[st] || st}</b>
        {v.reason ? <span>{v.reason}</span> : null}
        {!ok ? <span>{vn != null ? `Nur ${vn} Bewertung${vn === 1 ? "" : "en"} mit 4–5 Sternen warten auf den Nachweis – die übrigen laufen (nach hinterlegter Zahlungsart) schon.` : "Bewertung mit 4–5 Sternen beauftragt → Auftrag startet erst nach dem Nachweis."}</span> : null}
        <span className="vfy-b">
          {v.doc ? <button type="button" disabled={!!busy} onClick={show}>{busy === "doc" ? "Lädt …" : "Dokument ansehen"}</button> : null}
          {!ok ? <button type="button" className="go" disabled={!!busy} onClick={() => set("approve")}>{busy === "approve" ? "…" : "Freigeben"}</button> : null}
          {!ok ? <button type="button" disabled={!!busy} onClick={() => set("reject")}>{busy === "reject" ? "…" : "Ablehnen"}</button> : null}
        </span>
      </span>
    </div>
  );
}

/** „Als bezahlt markieren" (z. B. Wise/PayPal/Überweisung): 2× tippen zur Bestätigung. Bewertungen → im Kunden-Dashboard „Bezahlt". */
const payOpen = (x, now, ptasks) => {
  if (x.status === "storniert") return false; // ganz storniert → keine offene Zahlung mehr
  const r = revState(x, (ptasks || {})[x.id]);
  if (r) return r.unpaidN > 0; // Bewertungen: offen, sobald eine gelöschte Bewertung unbezahlt ist
  const bx = bucketsOf(x, now); return bx.includes("pay") || bx.includes("inkasso") || (x.status === "done" && x.pay !== "paid");
};
export const isPayOpen = payOpen;

/** Sheet „Bestellinfo": Kontakt, Quelle, Leistung, Adresse, Screenshots – damit der Auftrag oben kompakt bleibt. */
export function OrderInfoScreen({ ctx, id }) {
  const o = ctx.orders.find((x) => x.id === id);
  React.useEffect(() => { if (o && ctx.loadShots) ctx.loadShots(o.id); }, [o && o.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!o) return null;
  const sh = ctx.shots && ctx.shots[o.id] && ctx.shots[o.id].shots ? ctx.shots[o.id].shots.find((x) => x.idx === -1 && x.status === "ok") : null;
  const close = () => {};
  const isRev = o.service === "reviews";
  const items = o.reviewItems || [];
  const created = o.createdAt ? new Date(o.createdAt).toLocaleString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
  const copy = (v, l) => { try { navigator.clipboard.writeText(v); ctx.toast(l + " kopiert"); } catch (e) { /* */ } };
  return (
    <>
      <div className="anav"><button type="button" className="circ" aria-label="Zurück" onClick={ctx.back}><ArrowLeft /></button></div>
      <div className="dh"><div><h1>Bestellinfo</h1><p>{o.id}{created ? " · bestellt " + created : ""}</p></div></div>
      <div className="info">
        <button type="button" className="ir" onClick={() => o.email && copy(o.email, "E-Mail")}><span className="ico"><Mail /></span><span className="t"><span>E-Mail · tippen zum Kopieren</span><b>{o.email || "—"}</b></span></button>
        {o.phone ? <button type="button" className="ir" onClick={() => copy(o.phone, "Telefon")}><span className="ico"><Phone /></span><span className="t"><span>Telefon · tippen zum Kopieren</span><b>{o.phone}</b></span></button> : null}
        <SourceTag o={o} />
        <div className="ir"><span className="ico">{isRev ? <MessageSquareText /> : <Store />}</span><span className="t"><span>{isRev ? "Leistung" : "Profil"}</span><b>{isRev ? `${SERVICE_L.reviews} · ${items.length} Bewertungen` : (o.profile || o.company || "—")}</b></span></div>
        {o.addr || o.mapsUri ? <a className="ir" href={o.mapsUri || `https://www.google.com/maps/search/${encodeURIComponent((o.profile || "") + " " + o.addr)}`} target="_blank" rel="noopener noreferrer"><span className="ico"><MapPin /></span><span className="t"><span>Adresse</span><b>{o.addr || "In Google Maps öffnen"}</b></span><ChevronRight /></a> : null}
        {isRev ? <PolicyRow o={o} /> : null}
        {isRev ? <RiskConsentRow o={o} /> : null}
        {isRev ? <button type="button" className="ir" onClick={() => { close(); ctx.pushReviews(o.id); }}><span className="ico"><StarOff /></span><span className="t"><span>Bewertungen & Screenshots</span><b>{items.length} eingereicht</b></span><ChevronRight /></button> : (
          <>
            <button type="button" className="ir" onClick={() => (sh ? ctx.openViewer({ src: reviewShotUrl(sh.id), dl: reviewShotUrl(sh.id, true), title: o.profile || o.company || "Profil", sub: "Screenshot" }) : ctx.toast("Noch kein Screenshot vorhanden"))}>
              <span className="ico"><ImageIcon /></span><span className="t"><span>Screenshot</span><b>{sh ? "Screenshot ansehen" : "Noch kein Screenshot"}</b></span><ChevronRight /></button>
            {sh ? <a className="ir" href={reviewShotUrl(sh.id, true)}><span className="ico"><Download /></span><span className="t"><span>Screenshot</span><b>Herunterladen</b></span><ChevronRight /></a> : null}
          </>
        )}
      </div>
    </>
  );
}

/** Zusicherung des Kunden „Bewertungen verstoßen gegen die Google-Richtlinien" (Nachweis: Zeit, IP, Gerät). */
const fmtDT2 = (v) => (v ? new Date(v).toLocaleString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
function PolicyRow({ o }) {
  const p = o.policyConsent;
  const adds = (o.policyConsentAdds || []).filter((x) => x && !x.missing);
  const ua = (s) => { const v = String(s || ""); return /iPhone|iPad/.test(v) ? "iPhone/iPad" : /Android/.test(v) ? "Android" : /Mac OS X/.test(v) ? "Mac" : /Windows/.test(v) ? "Windows" : v ? "Browser" : ""; };
  return (
    <div className="ir"><span className="ico" style={{ color: p ? "var(--success)" : "var(--g3)" }}><ShieldCheck /></span>
      <span className="t"><span>Google-Richtlinien · Zusicherung des Kunden</span>
        <b>{p ? `Bestätigt ${fmtDT2(p.at)}${p.via === "chat" ? " · Chat" : p.via === "dashboard" ? " · Dashboard" : ""}` : o.reasons && o.reasons.status === "pending" ? "Wird im Dashboard abgefragt (Gründe je Bewertung)" : "Nicht bestätigt (vor 09.10.2026 oder im Admin angelegt)"}</b>
        {p ? <span style={{ fontSize: 12, color: "var(--g3)" }}>IP {p.ip || "—"} · {ua(p.ua)} · Sprache {p.lang || "—"} · Text {p.v}</span> : null}
        {adds.length ? <span style={{ fontSize: 12, color: "var(--g3)" }}>Nachbestellung bestätigt: {adds.map((x) => fmtDT2(x.at)).join(", ")}</span> : null}
        {(o.reasonsLog || []).length ? <span style={{ fontSize: 12, color: "var(--g3)" }}>Gründe im Dashboard bestätigt: {o.reasonsLog.map((x) => `${fmtDT2(x.at)} (${x.n})`).join(", ")}</span> : null}
        {!o.reasons && o.status !== "storniert" && (o.reviewItems || []).some((it) => !it.reason) ? <ReasonsRequest o={o} /> : null}
      </span></div>
  );
}

/** Risiko-Zusicherung des Kunden: Google kann gelöschte Bewertungen wiederherstellen (§ 7.5 AGB). */
function RiskConsentRow({ o }) {
  const r = o.raw && o.raw.riskConsent;
  const adds = Array.isArray(o.raw && o.raw.riskConsentAdds) ? o.raw.riskConsentAdds : [];
  const ua = (s) => { const v = String(s || ""); return /iPhone|iPad/.test(v) ? "iPhone/iPad" : /Android/.test(v) ? "Android" : /Mac OS X/.test(v) ? "Mac" : /Windows/.test(v) ? "Windows" : v ? "Browser" : ""; };
  return (
    <div className="ir"><span className="ico" style={{ color: r ? "var(--success)" : "var(--g3)" }}><ShieldCheck /></span>
      <span className="t"><span>Bestellung auf eigenes Risiko · § 7.5 AGB</span>
        <b>{r ? `Bestätigt ${fmtDT2(r.at)}${r.via === "chat" ? " · Chat" : r.via === "dashboard" ? " · Dashboard" : ""}` : "Nicht bestätigt (vor 29.10.2026 oder im Admin angelegt)"}</b>
        {r ? <span style={{ fontSize: 12, color: "var(--g3)" }}>IP {r.ip || "—"} · {ua(r.ua)} · Text {r.v}</span> : null}
        {adds.length ? <span style={{ fontSize: 12, color: "var(--g3)" }}>Nachbestellung bestätigt: {adds.map((x) => fmtDT2(x.at)).join(", ")}</span> : null}
      </span></div>
  );
}

/** Älterer Auftrag ohne Gründe: beim Kunden nachträglich anfordern (noch nicht gestartete Bewertungen warten so lange). */
function ReasonsRequest({ o }) {
  const [st, setSt] = React.useState("");
  const go = async (e) => {
    e.stopPropagation();
    if (st === "") { setSt("arm"); setTimeout(() => setSt((x) => (x === "arm" ? "" : x)), 4000); return; }
    if (st !== "arm") return;
    setSt("busy");
    try { await reasonsSet(o.id, "request"); setSt("done"); } catch (err) { setSt("err"); }
  };
  return <button type="button" onClick={go} style={{ marginTop: 6, alignSelf: "flex-start", fontSize: 12.5, fontWeight: 700, color: "var(--info, #1a56db)", textDecoration: "underline" }}>
    {st === "arm" ? "Wirklich beim Kunden anfordern?" : st === "busy" ? "…" : st === "done" ? "Angefordert ✓ (Kunde sieht es im Dashboard)" : st === "err" ? "Fehler – nochmal?" : "Gründe beim Kunden anfordern"}</button>;
}

/** „Zahlung offen": Hauptaktion (eskaliert) + „Zahlung bereits erhalten?" – Design Okt 2026. */
function PayBlock({ o, ctx, r, group, altHref }) {
  const pm = usePayMails(o);
  return <PayActions o={o} ctx={ctx} r={r} pm={pm} group={group} altHref={altHref} />;
}
function PayInfoRows({ o, ctx }) {
  const pm = usePayMails(o);
  return <PayRows o={o} ctx={ctx} pm={pm} />;
}

/** „Zahlung korrigieren (nicht erhalten)" (12.12.2026, RR-267813): versehentlich auf bezahlt gesetzt → zurück auf offen.
 *  Innerhalb der ersten 10 Min. geht die Zahlungsbestätigung (Wise/PayPal) dann gar nicht raus. 2× tippen. */
function CorrectPayBtn({ o, ctx }) {
  const [armed, setArmed] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => { if (!armed) return undefined; const t = setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t); }, [armed]);
  const go = async () => {
    if (!armed) { setArmed(true); return; }
    setBusy(true);
    try {
      const r = await correctOrderPayment({ orderId: o.id });
      ctx.patchOrder(o.id, { pay: "pending" });
      ctx.toast(r.stopped ? "Zahlung wieder offen · Bestätigungs-Mail gestoppt (nicht gesendet)" : r.confirmSent ? "Zahlung wieder offen · Achtung: Bestätigung war schon raus – Kunde informieren" : "Zahlung wieder offen");
      if (ctx.refresh) ctx.refresh(true);
    } catch (e) { ctx.toast("Fehler: " + e.message); }
    setBusy(false); setArmed(false);
  };
  return (
    <div className="ctas pact" style={{ margin: "-4px 0 14px" }}>
      <button type="button" className={"paylk" + (armed ? " cf" : "")} disabled={busy} onClick={go}>
        {busy ? <Loader className="spin" /> : <RefreshCw />}{armed ? "Sicher? Nochmal tippen – Zahlung ist NICHT eingegangen" : "Zahlung korrigieren (nicht erhalten)"}
      </button>
    </div>
  );
}

export function Nav({ back, right, isDesk }) {
  return <div className="anav"><button type="button" className="circ" aria-label={isDesk ? "Schließen" : "Zurück"} onClick={back}>{isDesk ? <X /> : <ArrowLeft />}</button>{right || null}</div>;
}

/* ---------------- Bewertungen / Screenshots ---------------- */
const PS = {
  new: ["Beim Partner · noch nicht gestartet", "var(--g3)"], working: ["Partner arbeitet", "var(--orange-800)"], removed: ["Gelöscht", "var(--success)"],
  not_possible: ["Partner: nicht möglich", "var(--danger)"], software: ["Software · wartet auf Kunde", "var(--info)"], cancelled: ["Storniert", "var(--g3)"],
};
/** Profil + Kurzadresse („Dr. Jordan Drucker, DPM · 184 E 70th St, New York") – unterscheidet mehrere Standorte gleichen Namens. */
export const profLoc = (o) => {
  const a = String((o && o.addr) || "").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 2).join(", ");
  return [(o && (o.profile || o.company)) || "", a].filter(Boolean).join(" · ");
};
const keyOf = (it) => it.url || ((it.name || "") + "|" + (it.text || ""));
/** Dem Partner entzogene Aufgaben, deren Bewertung keine neue (aktive) Aufgabe hat → im Admin wieder frei. */
export const withdrawnFree = (pt) => {
  const active = new Set((pt || []).filter((t) => t.status !== "cancelled").map((t) => t.itemKey));
  const m = new Map();
  for (const t of pt || []) if (t.withdrawn && t.origKey && !active.has(t.origKey) && (!m.has(t.origKey) || String(t.withdrawn) > String(m.get(t.origKey).withdrawn))) m.set(t.origKey, t);
  return [...m.values()];
};
/** Bewertungen ohne aktive Partner-Aufgabe (entzogen oder nie übergeben) → „Dem Partner zuweisen".
 *  keys = gewählte Bewertungen; ohne keys alle freien, vom Admin abgelehnte (nicht in reviewsAccepted) ausgenommen. */
export const freeItems = (o, pt, keys) => {
  const items = (o && o.reviewItems) || [];
  const active = new Set((pt || []).filter((t) => t.status !== "cancelled").map((t) => t.itemKey));
  const wd = Object.fromEntries(withdrawnFree(pt).map((t) => [t.origKey, t]));
  const acc = acceptedKeys(o);
  return items.map((it) => ({ it, key: keyOf(it), wt: wd[keyOf(it)] || null }))
    .filter((x) => !active.has(x.key) && (keys ? keys.includes(x.key) : !acc || acc.has(x.key)));
};
/** Sterne einer Bewertung (aus der Bestellung bzw. der Partner-Aufgabe). */
export const rvStars = (it, t) => { const n = Math.round(Number((it && it.rating) || (t && t.rating)) || 0); return n >= 1 && n <= 5 ? n : 0; };
export function RStars({ n }) {
  if (!n) return null;
  return <span className={"rstars s" + n} aria-label={n + " Sterne"}>{"★".repeat(n)}<s>{"★".repeat(5 - n)}</s></span>;
}

export function ReviewsScreen({ ctx, id, focus }) {
  const { orders, back, ptasks, shots, loadShots, openSheet, isDesk } = ctx;
  const o = orders.find((x) => x.id === id);
  const [rf, setRf] = React.useState("all");
  React.useEffect(() => { if (o) loadShots(o.id); }, [o && o.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Aus dem Partner-Push (?review=RV-…): Bewertung markieren; genau eine → gleich öffnen, mehrere → zur ersten scrollen.
  const fCodes = React.useMemo(() => String(focus || "").split(",").map((x) => x.trim().toUpperCase()).filter(Boolean), [focus]);
  const fDone = React.useRef(false);
  const fTasks = o ? ptasks[o.id] : null;
  React.useEffect(() => {
    if (fDone.current || !o || !fCodes.length || !fTasks) return;
    const its = o.reviewItems || [];
    const hit = its.map((it, i) => ({ i, t: fTasks.find((t) => t.itemKey === keyOf(it)) })).filter((x) => x.t && fCodes.includes(String(x.t.code).toUpperCase()));
    if (!hit.length) return;
    fDone.current = true;
    if (hit.length === 1) openSheet({ kind: "rv", forId: o.id, idx: hit[0].i });
    else requestAnimationFrame(() => { const el = document.querySelector(".an .rvr.hl"); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); });
  }, [o, fTasks, fCodes]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!o) return <Nav back={back} isDesk={isDesk} />;
  const items = o.reviewItems || [];
  const acc = acceptedKeys(o);
  const ptBy = Object.fromEntries((ptasks[o.id] || []).map((t) => [t.itemKey, t]));
  const wdBy = Object.fromEntries(withdrawnFree(ptasks[o.id] || []).map((t) => [t.origKey, t])); // dem Partner entzogen, wieder frei
  const sh = shots[o.id] || null;
  const profShot = sh && sh.shots ? sh.shots.find((s) => s.idx === -1 && s.status === "ok") : null;
  const rows = items.map((it, i) => {
    const k = keyOf(it); const t = ptBy[k]; const wt = !t ? wdBy[k] || null : null;
    const dec = acc ? (acc.has(k) ? (it.old ? "old" : "ok") : "notext") : null;
    return { it, i, k, t, wt, dec };
  });
  const F2 = { all: () => true, open: (r) => !r.dec, acc: (r) => r.dec === "ok" || r.dec === "old", rej: (r) => r.dec === "notext" };
  const accN = rows.filter(F2.acc).length;
  const working = rows.filter((r) => r.t && r.t.status === "working").length;
  const removed = rows.filter((r) => r.t && r.t.status === "removed").length;
  const isRev = o.service === "reviews";
  return (
    <>
      <Nav back={back} isDesk={false} right={sh && sh.shots && sh.shots.length ? <span className="pos">{sh.shots.length} Screenshots</span> : null} />
      <div className="dh"><div><h1>{isRev ? "Bewertungen" : "Screenshots"}</h1><p>{o.id} · {o.name}</p>{o.addr ? <p className="ploc">{profLoc(o)}</p> : null}</div></div>
      {isRev ? (
        <>
          <div className="rsum"><div><b>{acc ? accN : items.length}</b><span>{acc ? "Angenommen" : "Eingereicht"}</span></div><div><b>{working}</b><span>In Arbeit</span></div><div><b>{removed}</b><span>Gelöscht</span></div></div>
          {/* Fix unter den Zahlen statt schwebend über der Liste (06.11.2026) */}
          {o.status !== "storniert" ? <div className="ctas" style={{ margin: "0 0 14px" }}><button type="button" className="cta or" onClick={() => ctx.pushSub("bill", o.id)}><Receipt />{removed ? `Rechnung senden · ${removed} gelöscht` : "Gelöschte abrechnen"}</button></div> : null}
          {acc ? <div className="achips">{[["all", "Alle"], ["open", "Offen"], ["acc", "Angenommen"], ["rej", "Abgelehnt"]].map(([k, l]) => <button key={k} type="button" className={"achip" + (rf === k ? " on" : "")} onClick={() => setRf(k)}>{l}<span className="n">{rows.filter(F2[k]).length}</span></button>)}</div> : null}
        </>
      ) : null}
      <div className="card ls">
        <button type="button" className="rvr" onClick={() => openSheet({ kind: "rv", forId: o.id, idx: -1 })}><span className="th"><Store /></span><span className="t"><b>Profil</b><span style={{ color: "var(--g3)" }}>{profShot ? "Screenshot vorhanden" : o.profile || o.company || "Google-Profil"}</span></span><ChevronRight /></button>
        {rows.filter(F2[rf]).map((r) => {
          const ps = r.t ? PS[r.t.status] || PS.new : r.wt ? [`Dem Partner entzogen (${new Date(r.wt.withdrawn).toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit" })}) · frei${r.wt.refund && !r.wt.refund.settled ? ` · Rückforderung $${r.wt.refund.usd}` : ""}`, r.wt.refund && !r.wt.refund.settled ? "var(--orange-800)" : "var(--g3)"] : ["Nicht beim Partner", "var(--g3)"];
          return (
            <button key={r.i} type="button" className={"rvr" + (r.dec === "notext" ? " off" : "") + (r.t && fCodes.includes(String(r.t.code).toUpperCase()) ? " hl" : "")} onClick={() => openSheet({ kind: "rv", forId: o.id, idx: r.i })}>
              <span className="th">{r.dec === "notext" ? <Ban /> : r.dec ? <Check /> : <MessageSquareText />}</span>
              <span className="t"><b>{r.t ? r.t.code + " · " : "#" + (r.i + 1) + " · "}{r.it.name || (r.it.url ? "Bewertung" : "—")} <RStars n={rvStars(r.it, r.t)} /></b><span style={{ color: ps[1] }}>{ps[0]}{Number(r.it.cp) > 0 ? ` · ${money(Number(r.it.cp), cur(o))}` : ""}</span>{r.it.reason ? <span style={{ color: "var(--g3)", fontSize: 12 }}>Grund: {REASON_L[r.it.reason] || r.it.reason}{r.it.reasonNote ? ` – „${r.it.reasonNote}“` : ""}</span> : null}{r.t && r.t.reportReason ? <span style={{ color: r.it.reason && r.t.reportReason !== r.it.reason ? "var(--orange-800)" : "var(--g3)", fontSize: 12 }}>Gemeldet: {REASON_L[r.t.reportReason] || r.t.reportReason}{r.t.reportNote ? ` – „${r.t.reportNote}“` : ""}{r.it.reason && r.t.reportReason !== r.it.reason ? " (anders als Kunde)" : ""}</span> : null}</span>
              {r.dec ? <span className="ac" style={{ color: r.dec === "ok" ? "var(--success)" : r.dec === "old" ? "var(--orange-800)" : "var(--g3)" }}>{r.dec === "ok" ? "Angenommen" : r.dec === "old" ? "Älter 4 Wo." : "Abgelehnt"}</span> : null}
              <ChevronRight />
            </button>
          );
        })}
        {isRev && !items.length ? <div className="aempty"><b>Keine Bewertungen</b>Am Auftrag ist nichts gespeichert.</div> : null}
      </div>
    </>
  );
}
export { keyOf };

/* Deckungsprüfung auf Knopfdruck (23.11.2026): hinterlegte Zahlungsart des Kunden über den offenen Betrag prüfen.
   Zweimal tippen (löst beim Kunden ggf. Mail + Kartenwechsel aus). Abgelehnt → Kunde bekommt sofort „Karte abgelehnt",
   die Zahlungsart wird entfernt und er muss im Dashboard eine neue Karte hinterlegen. */
function CovCheckRow({ o, ctx }) {
  const [busy, setBusy] = React.useState(false);
  const [arm, setArm] = React.useState(false);
  const [last, setLast] = React.useState(null);
  React.useEffect(() => { if (!arm) return undefined; const t = setTimeout(() => setArm(false), 4000); return () => clearTimeout(t); }, [arm]);
  const run = async () => {
    if (busy) return;
    if (!arm) { setArm(true); return; }
    setArm(false); setBusy(true);
    try {
      const r = await coverageCheckApi(o.id);
      const m = money(r.amount, r.cur === "usd" ? "$" : "€");
      const msg = r.result === "ok" ? `Deckung ok · ${m} auf ${r.label} reserviert und sofort freigegeben`
        : r.result === "declined" ? `Abgelehnt (${r.reasonText || r.why}) · ${m} · Kunde hat Mail bekommen und muss eine neue Karte hinterlegen`
        : `Nicht prüfbar${r.why ? ": " + r.why : ""}`;
      setLast(msg); ctx.toast(msg);
      if (ctx.refresh) ctx.refresh(true);
    } catch (e) { ctx.toast("Deckungsprüfung: " + e.message); }
    setBusy(false);
  };
  return (
    <button type="button" className="ir" disabled={busy} onClick={run}>
      <span className="ico"><ShieldCheck /></span>
      <span className="t"><span>Deckungsprüfung</span><b>{busy ? "Prüft …" : arm ? "Nochmal tippen – Karte jetzt prüfen" : last || "Karte jetzt prüfen · offener Betrag wird kurz reserviert"}</b></span>
      {busy ? <Loader className="spin" /> : <ChevronRight />}
    </button>
  );
}

/* Abbuchung fehlgeschlagen (27.12.2026): offene Fehlschlag-Rechnung aus ops/src/autopay.ts › payFailsByOrder.
   Liste: rotes Label; Auftrag: Kasten ganz oben mit Grund, Versuch x/7, nächstem Versuch, Mails + „Jetzt erneut abbuchen". */
const PF_REASON = { funds: "Nicht genug Guthaben / Kreditrahmen", limit: "Kartenlimit erreicht", expired: "Karte abgelaufen", wrongdata: "Kartendaten stimmen nicht (evtl. neue Karte)", blocked: "Karte gesperrt", notallowed: "Bank lässt diese Zahlungsart mit der Karte nicht zu", security: "Aus Sicherheitsgründen abgelehnt", bank: "Bank ohne Begründung" };
const pfAt = (iso) => (iso ? new Date(iso).toLocaleString("de-AT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "");
const pfCode = (msg) => (String(msg || "").match(/\(([a-z_]+)\)\s*$/) || [])[1] || "";
/** „3 offen · 2 gelöscht · 2 Aufträge" – alle Bewertungs-Aufträge des Kunden (gleiche E-Mail). */
function custRevCount(o, orders, ptasks) {
  const em = String(o.email || "").trim().toLowerCase();
  const mine = orders.filter((x) => x.service === "reviews" && x.status !== "storniert" && (x.id === o.id || (em && String(x.email || "").trim().toLowerCase() === em)));
  let open = 0, done = 0;
  for (const x of mine) {
    const by = Object.fromEntries(((ptasks || {})[x.id] || []).filter((t) => t.status !== "cancelled").map((t) => [t.itemKey, t]));
    const acc = acceptedKeys(x);
    const billed = billedSet(x);
    for (const it of x.reviewItems || []) { const t = by[keyOf(it)]; if ((t && t.status === "removed") || billed.has(keyOf(it))) done++; else if (t ? CR_OPEN.includes(t.status) : !acc || acc.has(keyOf(it))) open++; }
  }
  return `${open} offen · ${done} gelöscht${mine.length > 1 ? ` · ${mine.length} Aufträge` : ""}`;
}
function payFailTitle(o) { const f = o.payFail; return `${money(f.amount, f.cur === "usd" ? "$" : "€")} · ${PF_REASON[f.reason] || f.msg} · Versuch ${f.tries}/${f.max}`; }
function PayFailBanner({ o, ctx }) {
  const f = o.payFail;
  const [busy, setBusy] = React.useState(false);
  const [arm, setArm] = React.useState(false);
  React.useEffect(() => { if (!arm) return undefined; const t = setTimeout(() => setArm(false), 4000); return () => clearTimeout(t); }, [arm]);
  const run = async () => {
    if (busy) return;
    if (!arm) { setArm(true); return; }
    setArm(false); setBusy(true);
    try { const r = await reviewsChargeRetryApi(o.id); ctx.toast(r && r.paid ? "Bezahlt – Abbuchung hat geklappt" : "Wieder abgelehnt – Versuch ist im Verlauf vermerkt"); if (ctx.refresh) ctx.refresh(true); }
    catch (e) { ctx.toast("Abbuchung: " + e.message); }
    setBusy(false);
  };
  const code = pfCode(f.msg);
  return (
    <div className="disc fail">
      <span className="di"><AlertTriangle /></span>
      <span className="t"><b>Abbuchung fehlgeschlagen · {money(f.amount, f.cur === "usd" ? "$" : "€")}{f.label ? " · " + f.label : ""}</b>
        <span><b>Grund:</b> {PF_REASON[f.reason] || "Abgelehnt"}{code ? ` (${code})` : ""}</span>
        <span>{f.hard ? <>Harte Ablehnung – keine automatischen Versuche, Kunde muss Zahlungsart ändern</> : <>Versuch <b>{f.tries}/{f.max}</b>{f.next ? <> · nächster Versuch <b>{pfAt(f.next)}</b></> : null}</>} · offen seit {pfAt(f.since)}</span>
        <span>Kunde informiert: <b>{f.mails} Mail{f.mails === 1 ? "" : "s"}</b>{f.mailAt ? `, zuletzt ${pfAt(f.mailAt)}` : ""} · Hinweis im Kunden-Dashboard</span>
        <button type="button" className="pfb" disabled={busy} onClick={run}>{busy ? <Loader className="spin" /> : <RefreshCw />}{busy ? "Bucht ab …" : arm ? "Nochmal tippen – jetzt abbuchen" : "Jetzt erneut abbuchen"}</button></span>
    </div>
  );
}

/* Vorauszahlung PayPal/Wise (25.11.2026): Banner + Knöpfe im Auftrag. */
const ppVia = (p) => (p && p.method === "wise" ? "Wise" : "PayPal");
const ppMoney = (o, v) => money(Number(v) || 0, (o.prepay && o.prepay.cur) === "usd" || o.country === "US" ? "$" : "€");
function PrepayBanner({ o }) {
  const p = o.prepay;
  const at = (iso) => (iso ? new Date(iso).toLocaleString("de-AT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "");
  return p.status === "pending" ? (
    <div className="disc due">
      <span className="di"><Percent /></span>
      <span className="t"><b>Vorauszahlung per {ppVia(p)} offen · {ppMoney(o, p.amount)} (−{String(p.pct || 12.5).replace(".", ",")} %)</b>
        <span>Statt {ppMoney(o, p.regular)}. Zahlungsdaten hat der Kunde in der Auftragsbestätigung{o.lang !== "de" ? " und im Dashboard" : ""}. Der Auftrag geht erst zum Partner, wenn du unten „Zahlung erhalten“ drückst.</span></span>
    </div>
  ) : (
    <div className="disc">
      <span className="di"><Percent /></span>
      <span className="t"><b>Vorausbezahlt per {ppVia(p)} · {ppMoney(o, p.amount)}</b>
        <span>Zahlung bestätigt{p.paidAt ? " am " + at(p.paidAt) : ""}. Kein Zahlungslink, keine Mahnung. Klappt die Löschung nicht: Betrag per {ppVia(p)} zurückerstatten, dann stornieren.</span></span>
    </div>
  );
}
function PrepayPaidBtn({ o, ctx }) {
  const [arm, setArm] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => { if (!arm) return undefined; const t = setTimeout(() => setArm(false), 4000); return () => clearTimeout(t); }, [arm]);
  const go = async () => {
    if (busy) return;
    if (!arm) { setArm(true); return; }
    setArm(false); setBusy(true);
    try {
      const r = await prepayPaidApi(o.id);
      ctx.patchOrder(o.id, { prepay: { ...o.prepay, status: "paid", paidAt: new Date().toISOString() }, pay: "paid" });
      ctx.toast(`Zahlung bestätigt · ${r.mailed ? "Kunde informiert" : "Mail NICHT raus"} · ${r.partner ? "Auftrag an Partner" : "Auftrag kann starten"}`);
      if (ctx.refresh) ctx.refresh(true);
    } catch (e) { ctx.toast("Fehler: " + e.message); }
    setBusy(false);
  };
  return (
    <button type="button" className={"cta" + (arm ? " red" : " ok")} disabled={busy} onClick={go}>
      {busy ? <Loader className="spin" /> : <CheckCircle2 />}{busy ? "Bestätigt …" : arm ? `Sicher? ${ppMoney(o, o.prepay.amount)} per ${ppVia(o.prepay)} da – nochmal tippen` : `Zahlung erhalten → Auftrag starten`}
    </button>
  );
}
function PrepayDoneBtn({ o, ctx, back }) {
  const [arm, setArm] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => { if (!arm) return undefined; const t = setTimeout(() => setArm(false), 4000); return () => clearTimeout(t); }, [arm]);
  const go = async () => {
    if (busy) return;
    if (!arm) { setArm(true); return; }
    setArm(false); setBusy(true);
    try {
      const r = await prepayDoneApi(o.id);
      ctx.patchOrder(o.id, { status: "done", pay: "paid", doneAt: o.doneAt || new Date().toISOString() });
      ctx.toast(r.mailed ? "Erledigt · Kunde hat die Löschbestätigung (bereits bezahlt)" : "Erledigt · Mail NICHT raus");
      back();
    } catch (e) { ctx.toast("Fehler: " + e.message); setBusy(false); }
  };
  return (
    <button type="button" className={"cta" + (arm ? " red" : " ok")} disabled={busy} onClick={go}>
      {busy ? <Loader className="spin" /> : <CheckCircle2 />}{busy ? "Sendet …" : arm ? "Nochmal tippen – Löschbestätigung senden" : "Löschung abgeschlossen · vorausbezahlt"}
    </button>
  );
}
