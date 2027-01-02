"use client";
/* RapidRemove Admin (neu) — Claude-Design-Handoff „Admin-App · Aufträge & Navigation".
   Läuft unter /admin (seit 06.10.2026); das alte Admin liegt unter /admin/alt: gleicher Login, gleiche echte Daten, gleiche Backend-Aktionen.
   Mobil: schwebende Tab-Pille, Push-Screens, Bottom-Sheets. Desktop (≥ 900 px): Sidebar, Drawer von rechts, Modals. */
import React from "react";
import useLive from "@/lib/useLive";
import {
  Inbox, LayoutGrid, Radar, User, Check, CheckCircle2, Users, UserX, Mail, Zap, ChevronRight, Image as ImageIcon, ExternalLink, Download, X,
  RefreshCw, MapPin, Pause, Play, Link as LinkIcon, Plus, Store, Ban, RotateCcw, MailX, CalendarClock, MessageSquareOff, Handshake, FlaskConical,
  Search, Settings, LogOut, Activity as ActIcon, Globe,
  MessageCircle as MsgCircle,
} from "lucide-react";
import {
  fetchAdminData, fetchStripe, fetchTemplates, sendTemplate, setOrderStatus, setOrderAssignee, orderSeenApi, partnerTasks, partnerConfirmRemoved, partnerSettings, partnersList,
  fetchReviewShots, reviewShotUrl, sendReviewsStorno, partnerOrderStatus, partnerWithdraw, partnerAssign, partnerRefundSettled, monitorList, monitorScan, monitorAction, monitorInform, monitorLookup, monitorAdd, monitorShotUrl,
} from "@/lib/admin-api";
import { FORM_QUESTIONS } from "@/lib/order-form";
import { asset } from "@/lib/base";
import { STAFF, staffOf, computeOffer, readTplUsage, bumpTplUsage, STORNO_KEYS, AUTO_KEYS, isOffen, revState, cur, payPrefOf, bucketsOf, orderParts, money, pendingWhy, SERVICE_L, acceptedKeys, lastOrderAt, isFresh } from "./model";
import PaidCelebration from "./Celebrate";
import { OrdersList, OrderDetail, ReviewsScreen, CustomerReviewsScreen, keyOf, freeItems, OrderInfoScreen, isPayOpen, RStars, rvStars } from "./OrdersScreens";
import NewOrder from "./NewOrder";
import AddReviews from "./AddReviews";
import PriceEdit from "./PriceEdit";
import Bill from "./Bill";
import { CheckSheet } from "./Checks";
import { MahnSheet } from "./Mahnung";
import { DueSheet, MailHistSheet, MailsScreen, DunPauseSheet } from "./PayFlow";
import { PayLinkSheet, ChangePayLinkSheet } from "./Paylink";
import { ActivityScreen } from "./Activity";
import { AlertTriangle, Loader as LoaderIcon, Banknote, Undo2, ClipboardList, Redo2, Hourglass, Compass } from "lucide-react";
import { Overview, MonitorScreen, Account, MS, fmtDT } from "./MoreScreens";
import { useHistState, useHardLeave } from "./navHistory";
import { openGoogleLink, needsSafari } from "@/lib/open-google";

const R = { replace: true }; // Navigations-Korrektur ohne neuen Verlaufseintrag

const DESK_Q = "(min-width: 900px)";
/* Storno-Gründe je Auftragsart (Vorlagen aus dem Backend). Profil (remove/reset/express) und
   Presse auslisten (deindex, auch orm) haben eigene Texte – eine Auslistungsanfrage bekommt nie die Profil-Mail. */
const STORNO_PROFILE = [
  ["storno", "Löschung nicht möglich", "Profil nicht löschbar · keine Kosten"],
  ["kundenstorno", "Auf Kundenwunsch", "Kunde hat storniert"],
  ["keine-rueckmeldung", "Keine Rückmeldung", "Kunde meldet sich nicht mehr"],
  ["rechtestorno", "Keine Rechte am Profil", "Kunde ist nicht berechtigt"],
  ["scamstorno", "Unlautere Praktiken", "Verdacht auf Missbrauch"],
];
const STORNO_PRESS = [
  ["storno-presse", "Auslistung nicht möglich", "Inhalte nicht entfernbar · keine Kosten"],
  ["kundenstorno-presse", "Auf Kundenwunsch", "Kunde will nicht mehr"],
  ["keine-rueckmeldung-presse", "Keine Rückmeldung", "Kunde meldet sich nicht mehr"],
  ["scamstorno-presse", "Unlautere Praktiken", "Öffentliches Interesse · Verbraucherschutz"],
];
const stornoOptsOf = (o) => (o.service === "deindex" || o.service === "orm" ? STORNO_PRESS : STORNO_PROFILE);
const RV_STORNO = [
  ["impossible", "Löschung nicht möglich", "Ganze Bestellung storniert", Ban],
  ["customer", "Auf Kundenwunsch", "Kunde hat storniert", UserX],
  ["noreply", "Keine Rückmeldung", "Zahlungsart/Freigabe fehlt", Hourglass],
  ["age", "Älter als 4 Wochen", "Bewertung zu alt", CalendarClock],
  ["text", "Kein Bewertungstext", "Nur Sterne, kein Text", MessageSquareOff],
];
const LANG_L = { de: "Deutsch", en: "Englisch", fr: "Französisch", es: "Spanisch", it: "Italienisch", nl: "Niederländisch", pt: "Portugiesisch", sv: "Schwedisch", no: "Norwegisch", ja: "Japanisch" };
/* Bewertungs-Storno: Sprache der Bestellung (Deutsch inkl.). */
const rvLang = (o) => o.lang || "en";
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700;800&display=swap";

/* Fehler in einer Ansicht (z. B. ein Auftrag mit unerwarteten Daten) → kein weißer Bildschirm, sondern Fehlermeldung + Zurück. */
class ViewGuard extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err, info) { try { console.error("Admin-Ansicht abgestürzt", err, info && info.componentStack); } catch (e) { /* */ } }
  render() {
    if (!this.state.err) return this.props.children;
    const e = this.state.err;
    return (
      <div style={{ padding: 24 }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Diese Ansicht hat einen Fehler</h2>
        <p style={{ color: "var(--g3)", marginBottom: 12 }}>Bitte Screenshot an den Support – die App läuft normal weiter.</p>
        <pre style={{ whiteSpace: "pre-wrap", fontSize: 12, background: "#fff", borderRadius: 14, padding: 14, maxHeight: 260, overflow: "auto" }}>{String((e && e.message) || e)}{"\n"}{String((e && e.stack) || "").split("\n").slice(0, 6).join("\n")}</pre>
        <button type="button" className="cta" style={{ marginTop: 14 }} onClick={this.props.back}>Zurück</button>
      </div>
    );
  }
}

export default function AdminNext() {
  const [isDesk, setIsDesk] = React.useState(() => typeof window !== "undefined" && window.matchMedia(DESK_Q).matches);
  const [orders, setOrders] = React.useState([]);
  const [checks, setChecks] = React.useState([]);
  const [loaded, setLoaded] = React.useState(false);
  const [stripe, setStripe] = React.useState(null);
  const [tpls, setTpls] = React.useState(null);
  const [ptasks, setPtasks] = React.useState({});      // orderId → partner tasks
  const [shots, setShots] = React.useState({});        // orderId → review-shots response
  const [mon, setMon] = React.useState(null);
  const [auto, setAutoS] = React.useState(null);
  const [partners, setPartners] = React.useState(null);
  const [chk, setChk] = React.useState({ q: "", f: "open", src: "all", type: "all", saved: {}, sent: {}, prog: null }); // Geprüfte Profile (bleibt beim Tab-Wechsel erhalten)
  const [now, setNow] = React.useState(() => Date.now());
  const [spin, setSpin] = React.useState(false);

  const [tab, setTab] = useHistState("tab", "orders"); // Start immer: Aufträge › Neu
  const [stack, setStack] = useHistState("stack", [{ v: "list" }]); // Aufträge: list → detail → reviews
  const [moreSub, setMoreSub] = useHistState("more", null);
  useHardLeave("/admin");
  const [f, setFState] = React.useState({ scope: "open", tile: "new", type: "all", staff: "all", q: "" });
  const [sheet, setSheet] = React.useState(null);
  const [viewer, setViewer] = React.useState(null);
  const [toastS, setToastS] = React.useState(null);
  const toastT = React.useRef(null);
  const paneRefs = React.useRef({});

  const toast = React.useCallback((m) => { setToastS({ m, k: Date.now() }); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToastS(null), 2600); }, []);
  const setF = (patch) => setFState((s) => ({ ...s, ...patch }));

  /* ---- Daten ---- */
  const [ptAll, setPtAll] = React.useState(null); // alle Partner-Aufgaben (Löschquote in der Übersicht)
  const loadPtasks = React.useCallback(() => partnerTasks().then((r) => {
    const m = {}; (r.tasks || []).forEach((t) => { if (t.orderId) (m[t.orderId] = m[t.orderId] || []).push(t); }); setPtasks(m);
    setPtAll((r.tasks || []).filter((t) => !t.test));
  }).catch(() => {}), []);
  const reload = React.useCallback(async (silent) => {
    try {
      const d = await fetchAdminData();
      if (d) { setOrders(d.orders || []); setChecks(d.checks || []); }
      setLoaded(true); setNow(Date.now());
      if (!silent) toast("Aktualisiert");
    } catch (e) { setLoaded(true); toast("Laden fehlgeschlagen: " + e.message); }
  }, [toast]);
  React.useEffect(() => {
    reload(true);
    fetchStripe().then(setStripe).catch(() => setStripe({ connected: false }));
    fetchTemplates().then(setTpls).catch(() => setTpls([]));
    loadPtasks();
    partnerSettings().then(setAutoS).catch(() => {});
    partnersList().then(setPartners).catch(() => {});
    monitorList().then(setMon).catch(() => {});
    if (!document.querySelector(`link[href="${FONT_HREF}"]`)) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = FONT_HREF; document.head.appendChild(l); }
    const mq = window.matchMedia(DESK_Q); const on = () => setIsDesk(mq.matches);
    mq.addEventListener ? mq.addEventListener("change", on) : mq.addListener(on);
    const iv = setInterval(() => reload(true), 90000);
    const tick = setInterval(() => setNow(Date.now()), 60000);
    // Deep-Link ?order=RR-… öffnet direkt den Auftrag
    // ?order=RR-…&review=RV-0040[,RV-0041] (Partner-Push) → direkt in „Bewertungen", die Bewertung offen bzw. markiert
    try { const q = new URLSearchParams(window.location.search); const id = q.get("order"); const rv = q.get("review");
      if (id) { setTab("orders", R); setStack(rv ? [{ v: "list" }, { v: "detail", id }, { v: "reviews", id, focus: rv }] : [{ v: "list" }, { v: "detail", id }], R); } } catch (e) {}
    // Deep-Link ?partner=ID (Push „Neue Partner-Bewerbung") öffnet den Partner
    try { if (new URLSearchParams(window.location.search).get("partner")) { setTab("more", R); setMoreSub("partner", R); } } catch (e) {}
    return () => { clearInterval(iv); clearInterval(tick); mq.removeEventListener ? mq.removeEventListener("change", on) : mq.removeListener(on); };
  }, [reload]);

  // „Aktualisieren": Aufträge + Partner-Status + Monitor neu laden; dreht, bis alles da ist.
  const [refreshing, setRefreshing] = React.useState(false);
  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true); setSpin(false); requestAnimationFrame(() => setSpin(true));
    try { await Promise.all([reload(true), loadPtasks(), monitorList().then(setMon).catch(() => {})]); toast("Aktualisiert · " + new Date().toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" })); }
    finally { setRefreshing(false); setSpin(false); }
  };
  // Live: neue Bestellung, Partner-Status, Zahlung … → still neu laden (ohne App-Neustart).
  useLive(() => Promise.all([reload(true), loadPtasks()]));
  const monLoad = React.useCallback(() => monitorList().then(setMon).catch((e) => toast("Monitor: " + e.message)), [toast]);
  const monScan = async (id) => { try { await monitorScan(id); toast(id ? "Prüfung gestartet" : "Scan gestartet"); setTimeout(monLoad, 1500); } catch (e) { toast("Scan: " + e.message); } };
  React.useEffect(() => { if (!mon || !(mon.run || (mon.checking || []).length)) return; const t = setTimeout(monLoad, 4000); return () => clearTimeout(t); }, [mon, monLoad]);
  const loadShots = React.useCallback((id) => fetchReviewShots(id).then((r) => setShots((s) => ({ ...s, [id]: r }))).catch(() => {}), []);

  /* ---- Navigation ---- */
  const scrollTop = (k) => { const p = paneRefs.current[k]; if (p) p.scrollTop = 0; };
  const openOrder = (id, fromOtherTab) => {
    setTab("orders"); setStack([{ v: "list" }, { v: "detail", id }]);
    if (!isDesk) requestAnimationFrame(() => scrollTop("push"));
    void fromOtherTab;
  };
  const pushSub = (v, id) => { setStack((s) => [...s.filter((x) => !["reviews", "act", "mails", "info", "addrev", "prices", "bill", "creviews"].includes(x.v)), { v, id }]); requestAnimationFrame(() => scrollTop("push")); };
  const pushAct = (id) => { setStack((s) => [...s.filter((x) => x.v !== "reviews" && x.v !== "act"), { v: "act", id }]); requestAnimationFrame(() => scrollTop("push")); };
  const pushReviews = (id) => { setStack((s) => [...s.filter((x) => x.v !== "reviews"), { v: "reviews", id }]); requestAnimationFrame(() => scrollTop("push")); };
  const back = () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  const newOrder = () => { setTab("orders"); setStack([{ v: "list" }, { v: "new", id: "n" + Date.now() }]); requestAnimationFrame(() => scrollTop("push")); };
  const closeDrawer = () => setStack([{ v: "list" }]);
  const goOrders = (tile) => { setTab("orders"); setStack([{ v: "list" }]); setF({ scope: "open", tile }); };
  // Desktop: Konto-Unterpunkte direkt in der Seitenleiste ("more:<sub>")
  // Desktop hat keine Konto-Kachelseite → nie „leer“ auf "more" landen
  React.useEffect(() => { if (isDesk && tab === "more" && !moreSub) setMoreSub("checked", R); }, [isDesk, tab, moreSub]); // eslint-disable-line react-hooks/exhaustive-deps
  const switchTab = (k) => {
    if (k.startsWith("more:")) { const sub = k.slice(5); setTab("more"); setMoreSub(sub); const p = paneRefs.current.more; if (p) p.scrollTo({ top: 0 }); return; }
    if (k === tab) {
      if (k === "orders" && stack.length > 1) { setStack([{ v: "list" }]); return; }
      if (k === "more" && moreSub) { setMoreSub(null); return; }
      const p = paneRefs.current[k]; if (p) p.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setTab(k);
  };
  const openSheet = (s) => setSheet(s);
  const closeSheet = () => setSheet(null);
  const openViewer = (v) => { if (!v.keep) setSheet(null); setViewer(v); }; // keep: Sheet bleibt dahinter offen (z. B. Mahnung → Vorschau)

  /* Esc + Edge-Swipe zurück */
  React.useEffect(() => {
    const k = (e) => {
      if (e.key !== "Escape") return;
      if (viewer) { setViewer(null); return; }
      if (sheet) { setSheet(null); return; }
      if (tab === "orders" && stack.length > 1) { isDesk && stack.length === 2 ? closeDrawer() : back(); return; }
      if (tab === "more" && moreSub && !isDesk) setMoreSub(null);
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });
  const sx = React.useRef(null);
  const onDown = (e) => { if (!isDesk && e.clientX < 24 && ((tab === "orders" && stack.length > 1) || (tab === "more" && moreSub))) sx.current = e.clientX; };
  const onUp = (e) => { if (sx.current !== null && e.clientX - sx.current > 70) { if (tab === "orders") back(); else setMoreSub(null); } sx.current = null; };

  /* ---- Aktionen (echte Backend-Calls wie im alten Admin) ---- */
  const patchOrder = (id, patch) => setOrders((os) => os.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  // Auftrag offen und sichtbar → Label „Neu" weg (am Server gemerkt). Fehlgeschlagen → beim nächsten Laden erneut.
  const openId = tab === "orders" && stack.length > 1 ? stack[1].id : null;
  React.useEffect(() => {
    const o = openId && orders.find((x) => x.id === openId);
    if (!o || !isFresh(o) || document.visibilityState !== "visible") return;
    const at = new Date(lastOrderAt(o)).toISOString();
    patchOrder(o.id, { adminSeenAt: at });
    orderSeenApi(o.id, at).catch(() => {});
  }, [openId, orders, now]); // eslint-disable-line react-hooks/exhaustive-deps
  /* „Als bezahlt markieren": erst speichern, dann Feier, dann gleitet der Auftrag aus „Zahlung offen".
     Lokal sofort wie nach dem nächsten Laden: Auftrag bezahlt, bei Bewertungen alle bis jetzt gelöschten als bezahlt
     (das Backend macht dasselbe in markOrderReviewsPaidManual). */
  const [cel, setCel] = React.useState(null);
  const [leaving, setLeaving] = React.useState({});
  const paidPatch = (o) => {
    const r = revState(o, ptasks[o.id]);
    return { status: "done", pay: "paid", doneAt: o.doneAt || new Date().toISOString(), ...(r && r.unpaidKeys ? { reviewsPaidKeys: [...new Set([...(o.reviewsPaidKeys || []), ...r.unpaidKeys])] } : {}) };
  };
  const dueOf = (o) => {
    const r = revState(o, ptasks[o.id]);
    if (r) return r.unpaidAmt; // PayPal/Wise −10 % steckt schon im Preis (revState)
    const oneTime = (Number(o.amount) || 0) + (o.express ? Number(o.expressAmount) || 0 : 0) + (o.protection === "lifetime" ? Number(o.protAmount) || 0 : 0);
    if (!payPrefOf(o)) return oneTime; // Karte: Abo läuft separat über Stripe
    // PayPal/Wise wie im Angebot (computeOffer): Einmalbetrag −10 % + Schutz-Abo als Jahr zum Preis von 10 Monaten.
    const sub = (o.protection === "monthly" || o.protection === "monitor") ? (Number(o.protAmount) || 0) * 10 : o.protection === "yearly" ? (Number(o.protAmount) || 0) : 0; // Jahresabo = Jahrespreis
    if (o.prepay && o.prepay.amount) return Number(o.prepay.amount); // Vorauszahlung: genau der angefragte Betrag
    return Math.round((oneTime * (100 - (o.payPct || 10)) / 100 + sub) * 100) / 100;
  };
  const markPaid = async (list, label) => {
    const ok = [];
    for (const x of list) {
      try { await setOrderStatus({ orderId: x.id, status: "done", pay: "paid", label }); ok.push(x); }
      catch (e) { toast(`${x.id}: ${e.message}`); }
    }
    if (!ok.length) return 0;
    const first = ok[0];
    setCel({ k: Date.now(), ids: ok.map((x) => x.id), amt: ok.filter((x) => cur(x) === cur(first)).reduce((s, x) => s + dueOf(x), 0), c: cur(first), name: first.name || first.company || first.email || first.id, n: ok.length, patches: ok.map((x) => [x.id, paidPatch(x)]) });
    return ok.length;
  };
  const celRef = React.useRef(null); celRef.current = cel;
  const celDone = React.useCallback(() => {
    const c = celRef.current; if (!c) return;
    setCel(null);
    setStack([{ v: "list" }]); // Auftrag schließen …
    setLeaving(Object.fromEntries(c.ids.map((id) => [id, true]))); // … Zeile gleitet raus …
    setTimeout(() => { c.patches.forEach(([id, p]) => patchOrder(id, p)); setLeaving({}); }, 450); // … und verschwindet aus der Kachel
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const doStatus = async (o, status, extra = {}) => {
    await setOrderStatus({ orderId: o.id, status, label: extra.label, pay: extra.pay });
    patchOrder(o.id, { status, ...(extra.pay ? { pay: extra.pay } : {}), ...(status === "done" ? { doneAt: o.doneAt || new Date().toISOString() } : {}) });
  };
  const assign = async (o, who) => {
    await setOrderAssignee({ orderId: o.id, assignee: who === "none" ? null : who, force: true });
    patchOrder(o.id, { assignee: who === "none" ? null : who });
  };
  const act = {
    start: async (o, who, force) => {
      // Bewertungen beim Partner → erst warnen und den neuen Status wählen lassen
      if (!force && o.service === "reviews" && (ptasks[o.id] || []).some((t) => t.status !== "cancelled")) { openSheet({ kind: "rvstart", forId: o.id }); return; }
      if (!o.assignee && !who) { openSheet({ kind: "staff", forId: o.id, start: true }); return; }
      try { if (who) await assign(o, who); await doStatus(o, "progress", { label: "In Bearbeitung" }); toast("Bearbeitung gestartet"); }
      catch (e) { toast("Fehler: " + e.message); }
    },
    done: async (o) => {
      try { await doStatus(o, "done", { label: "Gelöscht", pay: o.pay === "paid" ? "paid" : o.pay || "pending" }); toast("Als erledigt markiert"); }
      catch (e) { toast("Fehler: " + e.message); }
    },
    remind: (o) => openSheet({ kind: "mahn", forId: o.id }),
    storno: (o) => openSheet({ kind: "storno", forId: o.id }),
    reactivate: (o) => openSheet({ kind: "react", forId: o.id }),
  };
  /* Stornieren wie im bisherigen Admin: Storno-Mail (Vorlage bzw. Bewertungs-Storno) + Status „storniert".
     Der Server zieht dabei offene Partner-Aufgaben des Auftrags automatisch zurück. */
  const doStorno = async (o, c) => {
    try {
      if (c.type === "rv") {
        await sendReviewsStorno({ orderId: o.id, email: o.email, name: o.name, lang: rvLang(o), reason: c.reason, items: o.reviewItems || [] });
        await doStatus(o, "storniert", { label: "Storniert" });
        closeDrawer(); // nach dem Stornieren Auftrag schließen
        toast(`Storno (${c.label}) gesendet · storniert`);
      } else if (c.type === "tpl") {
        await sendTpl(o, c.key, c.label);
      } else {
        await doStatus(o, "storniert", { label: "Storniert" });
        closeDrawer();
        toast("Auftrag storniert");
      }
    } catch (e) { toast("Storno fehlgeschlagen: " + e.message); }
  };
  const doReactivate = async (o, withMail) => {
    if (withMail) { await sendTpl(o, "reaktivierung", "Auftrag wieder aktiviert"); return; }
    try { await doStatus(o, "progress", { label: "Reaktiviert" }); toast("Auftrag reaktiviert"); } catch (e) { toast("Fehler: " + e.message); }
  };
  const sendTpl = async (o, key, label) => {
    try {
      // „Keine Rechte": Aufpreis 290 in Auftragswährung ($ bei US, sonst €); netto-Hinweis nur bei €.
      const kr = key === "keine-rechte" ? { extra: cur(o) === "$" ? "$290" : "290 €", net: cur(o) !== "$" } : {};
      await sendTemplate({ key, to: o.email, orderId: o.id, lang: o.lang || "de", name: o.name || "", service: o.service, hasSub: o.protection === "monthly" || o.protection === "monitor" || o.protection === "yearly", hasProtection: !!(o.protection && o.protection !== "none"), offer: computeOffer(o), ...kr });
      bumpTplUsage(key);
      let note = "";
      if (STORNO_KEYS.includes(key)) { await doStatus(o, "storniert", { label: "Storniert" }); note = " · storniert"; closeDrawer(); }
      else if (key === "reaktivierung") { await doStatus(o, "progress", { label: "Reaktiviert" }); note = " · reaktiviert"; }
      else if (key === "mahnung" && o.status === "done") { await doStatus(o, "done", { pay: "mahnung", label: "Mahnung" }); }
      toast(`„${label}“ gesendet${note}`);
    } catch (e) { toast("Senden fehlgeschlagen: " + e.message); }
  };
  const setAuto = async (k, v) => {
    setAutoS((a) => ({ ...a, [k]: v }));
    try { const r = await partnerSettings({ [k]: v }); setAutoS(r); toast(k.startsWith("disc") ? `PayPal/Wise −12,5 % (Vorauszahlung) · ${k === "discReviews" ? "Bewertungen" : "Profil-Löschungen"}: ${v ? "an" : "aus"}` : `${k === "autoReviews" ? "Bewertungen" : "Profile"}: Weiterleitung ${v ? "an" : "aus"}`); }
    catch (e) { toast("Fehler: " + e.message); partnerSettings().then(setAutoS).catch(() => {}); }
  };
  const logout = () => { try { localStorage.removeItem("rr_admin_token"); sessionStorage.removeItem("rr_admin_token"); localStorage.removeItem("rr_admin_faceid"); } catch (e) {} window.location.reload(); };

  const ctx = {
    loadPtasks, orders, checks, loaded, now, stripe, ptasks, shots, loadShots, mon, monLoad, monScan, auto, setAuto, partners, isDesk, spin, refreshing,
    f, setF, openOrder, pushReviews, back: isDesk && stack.length === 2 ? closeDrawer : back, openSheet, openViewer, act, refresh, goOrders,
    moreSub, setMoreSub, logout, toast, loadPartners: () => partnersList().then(setPartners).catch(() => {}), tplCount: tpls ? tpls.length : 0, selId: stack.length > 1 ? stack[1].id : null,
    newOrder, scrollPush: () => scrollTop("push"), chk, setChk, patchOrder, pushAct, pushSub, loadPtasks, doStatus, ptAll, markPaid, leaving, reload, closeDrawer,
  };

  const top = stack[stack.length - 1];
  const pushBody = top.v === "detail" ? <OrderDetail ctx={ctx} id={top.id} /> : top.v === "reviews" ? <ReviewsScreen ctx={{ ...ctx, back }} id={top.id} focus={top.focus} />
    : top.v === "creviews" ? <CustomerReviewsScreen ctx={{ ...ctx, back }} id={top.id} />
    : top.v === "act" ? <ActivityScreen ctx={{ ...ctx, back }} id={top.id} />
    : top.v === "mails" ? <MailsScreen ctx={{ ...ctx, back }} id={top.id} payOpen={(x) => isPayOpen(x, now, ptasks)} />
    : top.v === "info" ? <OrderInfoScreen ctx={{ ...ctx, back }} id={top.id} />
    : top.v === "addrev" ? <AddReviews ctx={{ ...ctx, back }} id={top.id} />
    : top.v === "prices" ? <PriceEdit ctx={{ ...ctx, back }} id={top.id} />
    : top.v === "bill" ? <Bill ctx={{ ...ctx, back }} id={top.id} />
    : top.v === "new" ? <NewOrder key={top.id} ctx={{ ...ctx, back: isDesk ? closeDrawer : back }} /> : null;
  const inFlow = tab === "orders" && (top.v === "new" || top.v === "addrev" || top.v === "prices" || top.v === "bill");
  const nNew = orders.filter((o) => !o.test && bucketsOf(o, now, ptasks[o.id]).includes("new")).length; // wie die Kachel „Neu", ohne Tests
  const nFound = mon ? (mon.profiles || []).filter((p) => p.status === "found").length : 0;
  const tabs = [["orders", Inbox, "Aufträge", nNew, ""], ["home", LayoutGrid, "Übersicht"], ["monitor", Radar, "Monitor", nFound, "red"], ["more", User, "Konto"]];
  // Desktop: keine Konto-Kachelseite – alle Punkte direkt in der Seitenleiste
  const deskTabs = [["orders", Inbox, "Aufträge", nNew, ""], ["home", LayoutGrid, "Übersicht"], ["monitor", Radar, "Monitor", nFound, "red"],
    ["more:checked", Search, "Geprüfte Profile"], ["more:sources", Compass, "Quellen"], ["more:activity", ActIcon, "Aktivitäten"], ["more:chats", MsgCircle, "Website-Chats"], ["more:partner", Handshake, "Partner"], ["more:pricing", Banknote, "Kunden & Preise"], ["more:settings", Settings, "Einstellungen"], ["more:tests", FlaskConical, "Tests"]];
  const isOn = (k) => (k.startsWith("more:") ? tab === "more" && moreSub === k.slice(5) : tab === k);
  const toOld = (view) => { try { localStorage.setItem("rr_admin_view", view); } catch (e) { /* */ } window.location.href = "/admin/alt"; };
  const pane = (k, body, extra = "") => (
    <main key={k} className={"scr" + extra} ref={(el) => { paneRefs.current[k] = el; }} style={{ display: tab === k ? undefined : "none" }}
      onPointerDown={onDown} onPointerUp={onUp}>{body}</main>
  );

  return (
    <div className={"an" + (isDesk ? " desk" : " mob") + (inFlow ? " flow" : "")}>
      <nav className="tabbar">
        {isDesk ? <img className="logo" src={asset("/assets/admin/logo-full.webp")} alt="RapidRemove" /> : null}
        {(isDesk ? deskTabs : tabs).map(([k, I, l, n, c], i) => (
          <React.Fragment key={k}>
            {isDesk && i === 3 ? <div className="tsec">Verwaltung</div> : null}
            <button type="button" className={"tb" + (isOn(k) ? " on" : "")} onClick={() => switchTab(k)} aria-label={l} title={l}>
              <I /><span>{l}</span>{n ? <span className={"bd " + (c || "")}>{isDesk ? n : ""}</span> : null}
            </button>
          </React.Fragment>
        ))}
        {isDesk ? (
          <>
            <button type="button" className="tb" onClick={() => toOld("templates")} aria-label="Vorlagen" title="Vorlagen (bisheriges Admin)"><Mail /><span>Vorlagen</span><ExternalLink className="ext" /></button>
            <button type="button" className="tb" onClick={() => toOld("customers")} aria-label="Kunden" title="Kunden (bisheriges Admin)"><Users /><span>Kunden</span><ExternalLink className="ext" /></button>
            <button type="button" className="tb rf" onClick={refresh} aria-label="Aktualisieren" title="Aktualisieren"><RefreshCw className={refreshing ? "spin" : ""} /><span>Aktualisieren</span></button>
            <a className="tb old" href="/admin/alt" title="Bisheriges Admin"><ExternalLink /><span>Bisheriges Admin</span></a>
            <button type="button" className="tb" onClick={logout} aria-label="Abmelden" title="Abmelden"><LogOut /><span>Abmelden</span></button>
          </>
        ) : null}
      </nav>

      {pane("orders", <OrdersList ctx={ctx} />, " list" + (!isDesk && stack.length > 1 ? " hidden" : ""))}
      {pane("home", <Overview ctx={ctx} />, " col")}
      {pane("monitor", <MonitorScreen ctx={ctx} />, " col")}
      {pane("more", <Account ctx={ctx} />, " col" + (moreSub ? " anim" : ""))}

      {/* Auftrag / Bewertungen: mobil als Push-Screen, Desktop als Drawer */}
      {isDesk ? (
        <>
          <div className={"dscrim" + (tab === "orders" && pushBody ? " open" : "")} onClick={closeDrawer} />
          <main className={"scr dpane" + (tab === "orders" && pushBody ? " open" : "")} ref={(el) => { paneRefs.current.push = el; }}>{tab === "orders" ? pushBody : null}</main>
        </>
      ) : tab === "orders" && pushBody ? (
        <main key={top.v + top.id} className="scr push anim" ref={(el) => { paneRefs.current.push = el; }} onPointerDown={onDown} onPointerUp={onUp}><ViewGuard key={top.v + top.id} back={back}>{pushBody}</ViewGuard></main>
      ) : null}

      <Sheet ctx={ctx} sheet={sheet} close={closeSheet} tpls={tpls} sendTpl={sendTpl} assign={assign} isDesk={isDesk} orders={orders} doStorno={doStorno} doReactivate={doReactivate} />
      <div className={"vw" + (viewer ? " show" : "")}>
        {viewer ? (
          <>
            <div className="vt"><button type="button" className="circ" aria-label="Schließen" onClick={() => setViewer(null)}><X /></button><div><b>{viewer.title}</b><span>{viewer.sub}</span></div>
              {viewer.dl ? <a className="circ" href={viewer.dl} aria-label="Herunterladen"><Download /></a> : <span />}</div>
            <div className={"vi" + (viewer.html ? " mail" : "")}>{viewer.html ? <iframe title="E-Mail" srcDoc={viewer.html} sandbox="allow-popups allow-popups-to-escape-sandbox" /> : <img src={viewer.src} alt="" />}</div>
            {viewer.open ? <div className="va"><a className="cta gh" href={viewer.open} target="_blank" rel="noopener noreferrer" onClick={(e) => { if (needsSafari(viewer.open)) { e.preventDefault(); openGoogleLink(viewer.open, () => toast("Link kopiert – in Safari einfügen")); } }}><ExternalLink />Bewertung öffnen</a></div> : null}
          </>
        ) : null}
      </div>
      <div className={"atoast" + (toastS ? " show" : "")}><CheckCircle2 /><span>{toastS ? toastS.m : ""}</span></div>
      <PaidCelebration data={cel} onDone={celDone} />
    </div>
  );
}

/* ---------------- Bottom-Sheets / Modals ---------------- */
/** „Als gelöscht bestätigen" (Team hat auf Google kontrolliert) – 2× tippen. Kunde wird wie bei Lenas Prüfung abgerechnet. */
function ConfirmRemoved({ t, toast, done }) {
  const [arm, setArm] = React.useState(false), [busy, setBusy] = React.useState(false);
  React.useEffect(() => { if (!arm) return undefined; const x = setTimeout(() => setArm(false), 4000); return () => clearTimeout(x); }, [arm]);
  const go = async () => {
    if (!arm) { setArm(true); return; }
    setBusy(true);
    try { await partnerConfirmRemoved(t.id); toast(`${t.code} als gelöscht bestätigt`); done(); }
    catch (e) { toast("Fehler: " + e.message); setBusy(false); setArm(false); }
  };
  return (
    <div className="ctas" style={{ marginTop: 12 }}>
      <button type="button" className={"cta" + (arm ? "" : " gh")} disabled={busy} onClick={go}><Check />{busy ? "Wird gespeichert …" : arm ? "Nochmal tippen: Kunde wird abgerechnet" : "Als gelöscht bestätigen"}</button>
    </div>
  );
}

/** Datum (TT.MM.) für Hinweise. */
const t0Date = (v) => (v ? new Date(v).toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric" }) : "");
/** Partner-Status, aus denen der Admin entziehen kann (wie ops/src/partner.ts › WITHDRAWABLE). */
const WITHDRAWABLE = ["new", "working", "software", "not_possible"];
const WD_ST = { new: "nicht gestartet", working: "Partner arbeitet", software: "Software", not_possible: "nicht möglich" };

/** „Dem Partner entziehen" – einzelne Bewertung (ids) oder alle offenen des Auftrags (ids = null).
 *  Partner: Aufgabe → „Cancelled" (kein Working/Removed/Software/Not possible mehr, nicht abrechenbar).
 *  Kunde: nichts – keine Belastung, keine Nachricht, Auftrag bleibt In Bearbeitung. Bewertung ist danach wieder frei. */
function WithdrawSheet({ o, ids, ctx, close }) {
  const { ptasks, toast } = ctx;
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const list = (ptasks[o.id] || []).filter((t) => WITHDRAWABLE.includes(t.status) && !(t.payoutId && !t.paid) && (!ids || ids.includes(t.id)));
  // Schon an den Partner gezahlt (Board-Auszahlung → vorausgefüllt; Vorauszahlung außerhalb → hier eintragen) → Rückforderung, steht in der Partner-Mail.
  const [paidUsd, setPaidUsd] = React.useState(() => Object.fromEntries(list.filter((t) => t.paid).map((t) => [t.id, String(t.price)])));
  const refundOf = (t) => { const v = Number(String(paidUsd[t.id] || "").replace(",", ".")); return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0; };
  const refundSum = list.reduce((a, t) => a + refundOf(t), 0);
  const sw = list.filter((t) => t.status === "software").length;
  const run = async () => {
    setBusy(true);
    try {
      const refunds = Object.fromEntries(list.map((t) => [t.id, refundOf(t)]));
      const r = await partnerWithdraw(ids ? { ids: list.map((t) => t.id), note, refunds } : { orderId: o.id, note, refunds });
      const n = (r.withdrawn || []).length, sk = r.skipped || [];
      toast(n ? `${n === 1 ? r.withdrawn[0].code : n + " Bewertungen"} dem Partner entzogen${sk.length ? ` · ${sk.length} übersprungen` : ""}` : `Nichts entzogen${sk[0] ? " – " + sk[0].why : ""}`);
      if (ctx.loadPtasks) await ctx.loadPtasks();
      close();
    } catch (e) { toast("Fehler: " + e.message); setBusy(false); }
  };
  return (
    <><span className="shx"><Undo2 /></span>
      <h3 style={{ paddingBottom: 6 }}>{ids && list.length === 1 ? `${list[0].code} dem Partner entziehen?` : "Dem Partner entziehen?"}</h3>
      {!list.length ? <p className="shp">Beim Partner ist nichts mehr offen (gelöschte oder abgerechnete Bewertungen kann man nicht entziehen).</p> : (
        <>
          <p className="shp">{list.length === 1 ? "Diese Bewertung" : `Diese ${list.length} Bewertungen`} {list.length === 1 ? "geht" : "gehen"} beim Partner auf „Cancelled“. Er kann sie nicht mehr bearbeiten oder abrechnen. Danach {list.length === 1 ? "ist sie" : "sind sie"} im Admin wieder frei – mit „Dem Partner zuweisen“ jederzeit zurück.</p>
          <div className="opts" style={{ marginBottom: 12 }}>
            {list.slice(0, 20).map((t) => <div key={t.id} className="aopt"><span className="ico"><Handshake /></span><span className="ol"><b>{t.code}</b> · {t.name || t.reviewer || "Bewertung"}<br /><small>{WD_ST[t.status] || t.status}{t.paid ? ` · an Partner ausbezahlt ($${t.price})` : ""}</small></span>
              <label className="cpin" title="Schon an den Partner gezahlt (USD) – wird zurückgefordert" style={{ marginLeft: "auto" }}><span>bezahlt $</span><input inputMode="decimal" placeholder="0" value={paidUsd[t.id] || ""} onChange={(e) => { const v = e.target.value; setPaidUsd((m) => ({ ...m, [t.id]: v })); }} style={{ width: 54 }} /></label></div>)}
            {list.length > 20 ? <p className="shp" style={{ margin: "6px 4px 0" }}>+ {list.length - 20} weitere{ids ? "" : " (Rückforderung nur bei ausbezahlten automatisch)"}</p> : null}
          </div>
          <p className="shp" style={{ fontSize: 13, color: "var(--g3)", marginTop: -4 }}>„bezahlt $“ nur ausfüllen, wenn der Partner für den Job schon Geld bekommen hat (z. B. Software-Vorauszahlung). Der Betrag steht dann als Rückforderung in seiner Mail und im Partner-Board.</p>
          {refundSum ? <p className="shn warn"><AlertTriangle />Rückforderung an den Partner: <b>&nbsp;${Math.round(refundSum * 100) / 100}</b></p> : null}
          <p className="shn"><CheckCircle2 />Kunde merkt nichts: keine Belastung, keine Nachricht, der Auftrag bleibt „In Bearbeitung“. Der Partner bekommt eine E-Mail (Englisch) mit Job-Nummer und Link.</p>
          {sw ? <p className="shn warn"><AlertTriangle />{sw === 1 ? "1 Bewertung steht" : sw + " Bewertungen stehen"} auf Software. Hat der Kunde die Software-Entscheidung noch offen, bitte selbst mit ihm klären.</p> : null}
          <div className="usrch in-sheet" style={{ margin: "4px 0 14px" }}><ClipboardList /><input placeholder="Notiz (optional, nur intern)" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        </>
      )}
      <div className="ctas2"><button type="button" className="cta gh" onClick={close}>Abbrechen</button>
        <button type="button" className="cta red" disabled={busy || !list.length} onClick={run}>{busy ? <LoaderIcon className="spin" /> : <Undo2 />}{busy ? "Wird entzogen …" : "Entziehen"}</button></div></>
  );
}

/** Offene Rückforderung an den Partner (entzogener, schon bezahlter Job) – „Erstattet" markiert sie als erledigt. */
function RefundBox({ t, ctx, done }) {
  const [busy, setBusy] = React.useState(false);
  const go = async () => {
    setBusy(true);
    try { await partnerRefundSettled(t.id); ctx.toast(`${t.code}: Rückforderung als erstattet markiert`); if (ctx.loadPtasks) await ctx.loadPtasks(); if (done) done(); }
    catch (e) { ctx.toast("Fehler: " + e.message); setBusy(false); }
  };
  return (
    <div className="shn warn" style={{ marginTop: 12, alignItems: "center" }}><AlertTriangle /><span style={{ flex: 1 }}>Offene Rückforderung an den Partner: <b>${t.refund.usd}</b> ({t.code})</span>
      <button type="button" className="cta gh" style={{ width: "auto", height: 36, padding: "0 12px", fontSize: 13 }} disabled={busy} onClick={go}>{busy ? "…" : "Erstattet"}</button></div>
  );
}

/** „Dem Partner zuweisen" – Bewertung(en) ohne aktive Partner-Aufgabe an einen Partner (Auswahl): entzogene (gleicher Partner →
 *  gleiche RV-Nummer wieder aktiv; anderer → neue Aufgabe zu seinen Preisen) und nie übergebene (z. B. Weiterleitung aus). */
function AssignSheet({ o, keys, ctx, close }) {
  const { ptasks, toast, partners } = ctx;
  const [busy, setBusy] = React.useState(false);
  const pt = ptasks[o.id] || [];
  const free = freeItems(o, pt, keys);
  const list = free.filter((x) => x.wt).map((x) => x.wt); // entzogene (mit RV-Nummer)
  const fresh = free.filter((x) => !x.wt); // noch nie beim Partner
  const opts = ((partners && partners.partners) || []).filter((p) => p.active && (p.status || "active") === "active");
  const prev = list[0] && list[0].partnerId;
  const gates = pendingWhy(o);
  const [pid, setPid] = React.useState(() => (opts.some((p) => p.id === prev) ? prev : opts[0] ? opts[0].id : null));
  React.useEffect(() => { if (!partners && ctx.loadPartners) ctx.loadPartners(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (pid == null && opts.length) setPid(opts.some((p) => p.id === prev) ? prev : opts[0].id); }, [opts.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const run = async () => {
    setBusy(true);
    try {
      const r = await partnerAssign({ orderId: o.id, partnerId: pid, keys: free.map((x) => x.key) });
      const n = (r.assigned || []).length, nm = (opts.find((p) => p.id === pid) || {}).name || "Partner";
      toast(`${n === 1 ? r.assigned[0].code : n + " Bewertungen"} → ${nm}${(r.skipped || []).length ? ` · ${r.skipped.length} übersprungen` : ""}`);
      if (ctx.loadPtasks) await ctx.loadPtasks();
      close();
    } catch (e) { toast("Fehler: " + e.message); setBusy(false); }
  };
  return (
    <><span className="shx"><Redo2 /></span>
      <h3 style={{ paddingBottom: 6 }}>{free.length === 1 ? `${list[0] ? list[0].code : free[0].it.name || "Bewertung"} dem Partner zuweisen` : `${free.length} Bewertungen dem Partner zuweisen`}</h3>
      {!free.length ? <p className="shp">Alles liegt schon beim Partner.</p> : (
        <>
          <p className="shp">{list.length ? "Entzogene Jobs sind danach wieder aktiv – gleicher Partner wie vorher: gleiche RV-Nummer, anderer Partner: neue Nummer zu seinen Preisen. " : ""}{fresh.length ? `${fresh.length === 1 ? "1 Bewertung war" : fresh.length + " Bewertungen waren"} noch nie beim Partner und ${fresh.length === 1 ? "bekommt" : "bekommen"} eine neue RV-Nummer.` : ""}</p>
          {gates.length ? <p className="shn warn"><AlertTriangle />Auftrag wartet noch auf: {gates.join(", ")}. Zuweisen startet die Bewertungen trotzdem beim Partner.</p> : null}
          <p className="shl">Partner</p>
          <div className="opts" style={{ marginBottom: 12 }}>
            {!opts.length ? <p className="shp">{partners ? "Kein aktiver Partner." : "Lädt …"}</p> : opts.map((p) => (
              <button key={p.id} type="button" className="aopt" onClick={() => setPid(p.id)}><span className="ico"><Handshake /></span><span className="ol">{p.name}{p.id === prev ? <><br /><small>hatte den Job vorher</small></> : null}</span>{pid === p.id ? <span className="ck"><Check /></span> : null}</button>
            ))}
          </div>
          <p className="shn"><CheckCircle2 />Kunde merkt nichts – keine Belastung, keine Nachricht. Der Partner bekommt eine E-Mail (Englisch) mit Job-Nummer und Link.</p>
          {list.some((t) => t.refund && !t.refund.settled && t.partnerId === pid) ? <p className="shn warn"><AlertTriangle />Offene Rückforderung entfällt, weil der Job wieder zum selben Partner geht.</p> : null}
        </>
      )}
      <div className="ctas2"><button type="button" className="cta gh" onClick={close}>Abbrechen</button>
        <button type="button" className="cta or" disabled={busy || !free.length || !pid} onClick={run}>{busy ? <LoaderIcon className="spin" /> : <Redo2 />}{busy ? "Wird zugewiesen …" : "Zuweisen"}</button></div></>
  );
}

/* Monitor → „Informieren": E-Mail/Name/Sprache direkt hier hinterlegen (manuell aufgenommene Profile haben keinen Auftrag → keine Mail).
   Geänderter Kontakt wird vor dem Versand am Monitor-Profil gespeichert. */
const MON_LANGS = [["de", "Deutsch"], ["en", "Englisch"], ["fr", "Französisch"], ["it", "Italienisch"], ["es", "Spanisch"], ["nl", "Niederländisch"], ["pt", "Portugiesisch"], ["sv", "Schwedisch"], ["da", "Dänisch"], ["no", "Norwegisch"], ["ja", "Japanisch"]];
const MAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/;
function MonInform({ p, busy, run, close }) {
  const [email, setEmail] = React.useState(p.custEmail || "");
  const [name, setName] = React.useState(p.custName || "");
  const [lang, setLang] = React.useState(p.lang || "de");
  const em = email.trim().toLowerCase();
  const valid = MAIL_RE.test(em);
  const changed = em !== (p.custEmail || "") || name.trim() !== (p.custName || "") || lang !== (p.lang || "de");
  const save = () => monitorAction(p.id, "contact", { custEmail: em, custName: name.trim(), lang });
  const send = (kind, msg) => run(async () => { if (changed) await save(); await monitorInform(p.id, kind); }, msg + " · " + em);
  return (
    <><p className="shp">{p.custEmail ? "Kunde per Mail informieren – Adresse bei Bedarf anpassen." : "Für dieses Profil ist noch keine E-Mail hinterlegt (manuell aufgenommen). Hier eintragen – wird am Profil gespeichert."}</p>
      <div className="usrch in-sheet" style={{ marginBottom: 8 }}><Mail /><input type="email" inputMode="email" autoComplete="off" placeholder="E-Mail des Kunden" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus={!p.custEmail} /></div>
      <div className="usrch in-sheet" style={{ marginBottom: 8 }}><User /><input placeholder="Name (optional)" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div className="usrch in-sheet" style={{ marginBottom: 12 }}><Globe /><select value={lang} onChange={(e) => setLang(e.target.value)} style={{ flex: 1, border: 0, background: "transparent", font: "inherit", outline: "none" }} aria-label="Sprache der Mail">{MON_LANGS.map(([k, l]) => <option key={k} value={k}>Mail auf {l}</option>)}</select></div>
      {email && !valid ? <p className="shp" style={{ color: "var(--danger)", marginTop: -4 }}>E-Mail-Adresse prüfen</p> : null}
      <div className="opts">
        <button type="button" className="aopt" disabled={busy || !valid} onClick={() => send("removed", "Kunde informiert · bereits wieder entfernt")}><span className="ico"><CheckCircle2 /></span><span><b>Bereits wieder entfernt</b><br /><small>Mit Screenshot{p.lastShotId ? "" : " (keiner vorhanden)"} + Link zum Profil · Status → Erneut entfernt</small></span></button>
        <button type="button" className="aopt" disabled={busy || !valid} onClick={() => send(undefined, "Kunde informiert")}><span className="ico"><Mail /></span><span><b>Wieder online – wir kümmern uns</b><br /><small>Ohne Screenshot · Löschung läuft noch</small></span></button>
      </div>
      <div className="ctas2">
        <button type="button" className="cta gh" onClick={close}>Abbrechen</button>
        {changed && (valid || !em) ? <button type="button" className="cta gh" disabled={busy} onClick={() => run(save, em ? "Kontakt gespeichert" : "E-Mail entfernt")}>Nur speichern</button> : null}
      </div></>
  );
}

function Sheet({ ctx, sheet, close, tpls, sendTpl, assign, isDesk, orders, doStorno, doReactivate }) {
  const { f, setF, act, toast, ptasks, shots, openViewer, mon, monLoad, monScan, now, doStatus, reload, closeDrawer } = ctx; // doStatus/reload/closeDrawer: „Löschung abgeschlossen & abbuchen"
  const [cat, setCat] = React.useState(null);
  const [confirm, setConfirm] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [link, setLink] = React.useState("");
  const [place, setPlace] = React.useState(null);
  React.useEffect(() => { setCat(null); setConfirm(null); setBusy(false); setLink(""); setPlace(null); }, [sheet]);
  const o = sheet && sheet.forId ? orders.find((x) => x.id === sheet.forId) : null;
  let body = null;
  const Opt = ({ children, onClick, on, right, red, disabled }) => <button type="button" className={"aopt" + (red ? " red" : "")} disabled={disabled} onClick={onClick}>{children}{right || null}{on ? <span className="ck"><Check /></span> : null}</button>;

  if (sheet && sheet.kind === "scope") {
    const cnt = (k) => orders.filter((x) => (k === "open" ? isOffen(x) : k === "closed" ? !isOffen(x) : true)).length;
    body = <><h3>Anzeigen</h3><div className="opts">{[["open", "Offen"], ["closed", "Abgeschlossen"], ["all", "Alle"]].map(([k, l]) => <Opt key={k} on={f.scope === k} onClick={() => { setF({ scope: k, tile: null }); close(); }} right={<span className="c">{cnt(k)}</span>}>{l}</Opt>)}</div></>;
  } else if (sheet && sheet.kind === "staff") {
    const curS = o ? (o.assignee || "none") : f.staff;
    const opts = [...(o ? [] : [["all", "Alle Betreuer", null, orders.length]]), ...STAFF.map((s) => [s.id, s.name, s.src, orders.filter((x) => x.assignee === s.id).length]), ["none", o ? "Niemand" : "Nicht zugewiesen", null, orders.filter((x) => !x.assignee).length]];
    const pick = async (k) => {
      close();
      if (!o) { setF({ staff: k }); return; }
      if (sheet.start) { await act.start(o, k === "none" ? null : k, true); return; }
      try { await assign(o, k); toast(k === "none" ? "Zuweisung entfernt" : "Zugewiesen an " + staffOf(k).name); } catch (e) { toast("Fehler: " + e.message); }
    };
    body = (
      <><h3>{o ? (sheet.start ? "Wer übernimmt?" : "Betreuer zuweisen") : "Betreuer filtern"}</h3>
        <div className="opts">{opts.filter(([k]) => !(sheet.start && k === "none")).map(([k, l, img, n]) => (
          <Opt key={k} on={curS === k} onClick={() => pick(k)} right={o ? null : <span className="c">{n}</span>}>{img ? <img src={img} alt="" /> : <span className="ico">{k === "all" ? <Users /> : <UserX />}</span>}{l}</Opt>
        ))}</div></>
    );
  } else if (sheet && (sheet.kind === "tpl" || sheet.kind === "tplsend") && o) {
    const sendNow = async (key, label) => { setBusy(true); await sendTpl(o, key, label); setBusy(false); close(); };
    const c = confirm || (sheet.kind === "tplsend" ? { key: sheet.key, label: sheet.label } : null);
    if (c) {
      body = (
        <><h3>Vorlage senden?</h3><p className="shp">„{c.label}“ an <b>{o.name || o.email}</b> ({o.email}){STORNO_KEYS.includes(c.key) ? " · der Auftrag wird dabei storniert" : ""}.</p>
          <div className="ctas2"><button type="button" className="cta gh" onClick={() => (sheet.kind === "tplsend" ? close() : setConfirm(null))}>Abbrechen</button><button type="button" className="cta" disabled={busy || !o.email} onClick={() => sendNow(c.key, c.label)}><Mail />{busy ? "Sendet …" : "Senden"}</button></div></>
      );
    } else {
      const usage = readTplUsage();
      const list = (tpls || []).filter((t) => !["storno-reviews", "storno-reviews-all", "kundenstorno-reviews", "keine-rueckmeldung-reviews", "mahnung", "mahnung-reviews"].includes(t.key)); // Mahnungen: eigener Ablauf (Mahnung senden)
      const top = [...list].sort((a, b) => (usage[b.key] || 0) - (usage[a.key] || 0)).slice(0, 5);
      const groups = ["Mitwirkung", "Storno", "Schutz", "Bestellung"].map((g) => [g, list.filter((t) => t.group === g)]).filter(([, l]) => l.length);
      const row = (t) => <Opt key={t.key} onClick={() => setConfirm({ key: t.key, label: t.label })} right={AUTO_KEYS.includes(t.key) ? <span className="zp" title="Wird sonst automatisch versendet"><Zap /></span> : null}><span className="ico"><Mail /></span><span className="ol">{t.label}</span></Opt>;
      body = (
        <><h3>Vorlage senden</h3>
          {!tpls ? <p className="shp">Lädt …</p> : (
            <>
              {!cat ? <><p className="shl">Am häufigsten</p><div className="opts">{top.map(row)}</div></> : <><p className="shl">{cat}</p><div className="opts">{list.filter((t) => t.group === cat).map(row)}</div></>}
              <p className="shl" style={{ paddingTop: 16 }}>Alle Vorlagen</p>
              <div className="cats">{groups.map(([g, l]) => <button key={g} type="button" className={"achip" + (cat === g ? " on" : "")} onClick={() => setCat(cat === g ? null : g)}>{g}<span className="n">{l.length}</span></button>)}</div>
            </>
          )}</>
      );
    }
  } else if (sheet && sheet.kind === "pick") {
    body = (
      <><h3>{sheet.title}</h3>
        <div className="opts">{sheet.opts.map(([k, l, img, n]) => <Opt key={k} on={sheet.cur === k} onClick={() => { sheet.onPick(k); close(); }} right={n != null ? <span className="c">{n}</span> : null}>{img ? <img src={img} alt="" /> : null}{l}</Opt>)}</div></>
    );
  } else if (sheet && sheet.kind === "rvstart" && o) {
    const pt = (ptasks[o.id] || []).filter((t) => t.status !== "cancelled");
    const open = pt.filter((t) => t.status !== "removed" && !t.paid);
    const sym = o.country === "US" ? "$" : "€";
    const OPTS = [
      ["working", "Löschbar, in Bearbeitung", "Kunde sieht „In Bearbeitung“"],
      ["software", `Nur mit Spezialsoftware`, `250er: sofort freigegeben (Kunde merkt nichts) · 199er (Bestand: 179er/99er): Kunde entscheidet (250 ${sym}) · alte Aufträge: 300 ${sym}`],
      ["not_possible", "Nicht löschbar", "Kunde wird informiert: Löschung nicht möglich"],
    ];
    const pick = confirm && confirm.rv;
    const run = async () => {
      setBusy(true);
      try {
        const r = await partnerOrderStatus(o.id, pick);
        if (o.status === "new") await ctx.doStatus(o, "progress", { label: "In Bearbeitung" });
        await ctx.loadPtasks();
        toast(`${OPTS.find((x) => x[0] === pick)[1]} · ${r.changed} von ${r.total} Bewertung(en) geändert`);
        close();
      } catch (e) { toast("Fehler: " + e.message); }
      setBusy(false);
    };
    body = (
      <><span className="shx"><AlertTriangle /></span>
        <h3 style={{ paddingBottom: 6 }}>Achtung, Partner bearbeitet diese Bestellung</h3>
        <p className="shp">{pt.length} {pt.length === 1 ? "Bewertung liegt" : "Bewertungen liegen"} beim Partner{open.length !== pt.length ? ` (${open.length} noch offen)` : ""}. Sicher den Status ändern? Der neue Status gilt für alle offenen Bewertungen – wie wenn der Partner ihn setzt.</p>
        <div className="opts">
          {OPTS.map(([k, l, d]) => <Opt key={k} on={pick === k} onClick={() => setConfirm({ rv: k })}><span className="ol">{l}<br /><small>{d}</small></span></Opt>)}
        </div>
        <div className="ctas2" style={{ marginTop: 14 }}><button type="button" className="cta gh" onClick={close}>Abbrechen</button>
          <button type="button" className={"cta" + (pick === "not_possible" ? " red" : " or")} disabled={!pick || busy || !open.length} onClick={run}>{busy ? <LoaderIcon className="spin" /> : null}Status ändern</button></div>
        {!open.length ? <p className="shp" style={{ marginTop: 10 }}>Alle Bewertungen sind bereits erledigt (gelöscht oder bezahlt).</p> : null}
        <button type="button" className="lnkb" onClick={() => act.start(o, null, true)}>Nur den Auftrag auf „In Bearbeitung“ setzen</button></>
    );
  } else if (sheet && sheet.kind === "mahn" && o) {
    body = <MahnSheet key={o.id + "|" + (sheet.stage || "")} o={o} ctx={ctx} close={close} initialStage={sheet.stage} direct={sheet.direct} />;
  } else if (sheet && sheet.kind === "due" && o) {
    body = <DueSheet key={o.id} o={o} ctx={ctx} close={close} />;
  } else if (sheet && sheet.kind === "dunpause" && o) {
    body = <DunPauseSheet key={o.id} o={o} ctx={ctx} close={close} pause={sheet.pause || null} onDone={sheet.onDone} />;
  } else if (sheet && sheet.kind === "mailhist" && o) {
    body = <MailHistSheet key={o.id} o={o} ctx={ctx} close={close} payOpen={!!sheet.payOpen} />;

  } else if (sheet && sheet.kind === "autodone" && o) {
    const pp = orderParts(o);
    const sub = (o.protection === "monthly" || o.protection === "monitor" || o.protection === "yearly") && Number(o.protAmount) > 0;
    const run = async () => {
      setBusy(true);
      try {
        await doStatus(o, "done", { label: "Profil gelöscht" });
        toast("Löschung abgeschlossen · Abbuchung läuft");
        setTimeout(() => { reload(true); }, 6000); // Abbuchung (Stripe) läuft im Hintergrund → Zahlstatus nachladen
        close(); closeDrawer();
      } catch (e) { toast("Fehler: " + e.message); }
      setBusy(false);
    };
    body = (
      <><h3>Löschung abgeschlossen?</h3>
        <p className="shp">Profil von <b>{o.name || o.email}</b> gelöscht. Wir buchen <b>{money(pp.total, pp.c)}</b> (netto, zzgl. Steuer laut Rechnung{sub ? <>, inkl. 1. {o.protection === "yearly" ? "Jahr" : "Monat"} Schutz</> : null}) automatisch von der hinterlegten Zahlungsart ab{sub ? <> und starten das Abo – danach <b>{money(o.protAmount, pp.c)}/{o.protection === "yearly" ? "Jahr" : "Monat"}</b> ({o.protection === "monitor" ? "Schutz + Monitoring" : "Schutz"})</> : null}. Der Kunde bekommt die Rechnung automatisch per Mail.</p>
        <p className="shp" style={{ fontSize: 13, color: "var(--g3)" }}>Klappt die Abbuchung nicht, bekommst du eine Push – dann wie gewohnt den Zahlungslink senden.</p>
        <div className="ctas2"><button type="button" className="cta gh" onClick={close}>Abbrechen</button><button type="button" className="cta ok" disabled={busy} onClick={run}><CheckCircle2 />{busy ? "Läuft …" : "Jetzt abbuchen"}</button></div></>
    );
  } else if (sheet && sheet.kind === "paylink" && o) {
    body = <PayLinkSheet key={o.id} o={o} ctx={ctx} close={close} />;
  } else if (sheet && sheet.kind === "paylinkchg" && o) {
    body = <ChangePayLinkSheet key={o.id} o={o} ctx={ctx} close={close} />;
  } else if (sheet && sheet.kind === "chk" && sheet.c) {
    body = <CheckSheet key={sheet.c.id} c={sheet.c} ctx={ctx} close={close} />;
  } else if (sheet && sheet.kind === "storno" && o) {
    const isRev = o.service === "reviews";
    const openPt = (ptasks[o.id] || []).filter((t) => t.status === "new" || t.status === "working").length;
    const run = async () => { setBusy(true); await doStorno(o, confirm); setBusy(false); close(); };
    if (confirm) {
      const lang = confirm.type === "rv" ? rvLang(o) : (o.lang || "de");
      body = (
        <><span className="shx"><Ban /></span><h3 style={{ paddingBottom: 6 }}>Auftrag stornieren?</h3>
          <p className="shp">{confirm.type === "none"
            ? <>Der Auftrag <b>{o.id}</b> wird ohne E-Mail auf „Storniert“ gesetzt. {o.name || o.email} erfährt davon nichts.</>
            : <>„{confirm.label}“ geht an <b>{o.name || o.email}</b> ({o.email}) auf {LANG_L[lang] || lang.toUpperCase()}. Der Auftrag wird storniert, dem Kunden entstehen keine Kosten.</>}</p>
          {isRev && openPt ? <p className="shn"><Handshake />{openPt === 1 ? "1 offene Bewertung wird" : openPt + " offene Bewertungen werden"} beim Partner automatisch zurückgezogen.</p> : null}
          <div className="ctas2"><button type="button" className="cta gh" onClick={() => setConfirm(null)}>Zurück</button><button type="button" className="cta red" disabled={busy || (confirm.type !== "none" && !o.email)} onClick={run}><Ban />{busy ? "Storniert …" : confirm.type === "none" ? "Stornieren" : "Storno senden"}</button></div></>
      );
    } else {
      const stTpl = stornoOptsOf(o).map(([key, l, sub]) => { const t = (tpls || []).find((x) => x.key === key); return t || !tpls ? { key, label: l, sub } : null; }).filter(Boolean);
      body = (
        <><h3 style={{ paddingBottom: 2 }}>Auftrag stornieren</h3>
          <p className="shp">{o.name || o.email} · {o.id} · <b>{SERVICE_L[o.service] || o.service || "—"}</b> — Grund wählen, der Kunde bekommt die passende Storno-Mail.</p>
          <p className="shl">Grund</p>
          <div className="opts" style={{ marginBottom: 16 }}>
            {isRev
              ? RV_STORNO.map(([reason, l, sub, I]) => <Opt key={reason} red disabled={!o.email} onClick={() => setConfirm({ type: "rv", reason, label: l })} right={<ChevronRight className="chev" />}><span className="ico"><I /></span><span className="ol">{l}<br /><small>{sub} · Mail auf {LANG_L[rvLang(o)]}</small></span></Opt>)
              : stTpl.map((t) => <Opt key={t.key} red disabled={!o.email} onClick={() => setConfirm({ type: "tpl", key: t.key, label: t.label })} right={<ChevronRight className="chev" />}><span className="ico"><Mail /></span><span className="ol">{t.label}<br /><small>{t.sub} · Mail auf {LANG_L[o.lang || "de"] || (o.lang || "de").toUpperCase()}</small></span></Opt>)}
          </div>
          <div className="opts"><Opt onClick={() => setConfirm({ type: "none" })} right={<ChevronRight className="chev" />}><span className="ico"><MailX /></span><span className="ol">Ohne E-Mail stornieren<br /><small>z. B. Test- oder Doppelbestellung</small></span></Opt></div></>
      );
    }
  } else if (sheet && sheet.kind === "react" && o) {
    const run = async (withMail) => { setBusy(true); await doReactivate(o, withMail); setBusy(false); close(); };
    body = (
      <><h3 style={{ paddingBottom: 2 }}>Auftrag reaktivieren</h3>
        <p className="shp">{o.name || o.email} · {o.id} — der Auftrag geht zurück auf „In Bearbeitung“.</p>
        <div className="opts">
          <Opt disabled={busy || !o.email} onClick={() => run(true)}><span className="ico"><Mail /></span><span className="ol">Mit E-Mail an Kunde<br /><small>„Auftrag wieder aktiviert“ an {o.email || "—"}</small></span></Opt>
          <Opt disabled={busy} onClick={() => run(false)}><span className="ico"><RotateCcw /></span><span className="ol">Ohne E-Mail<br /><small>Nur den Status zurücksetzen</small></span></Opt>
        </div></>
    );
  } else if (sheet && sheet.kind === "fb" && o) {
    const fo = o.form || {};
    const filled = !!fo.filledAt;
    body = (
      <><h3 style={{ paddingBottom: 2 }}>Fragebogen</h3><p className="shp" style={{ color: filled ? "var(--success)" : "var(--g3)", fontWeight: 600 }}>{filled ? "Ausgefüllt" : "Nicht ausgefüllt"}</p>
        <div className="opts">{FORM_QUESTIONS.map((q) => { const v = fo[q.key]; return <div key={q.key} className="fbr"><span>{q.short}</span><b style={{ color: v === "ja" ? "var(--success)" : v === "nein" ? "var(--danger)" : "#bbb" }}>{v === "ja" ? "Ja" : v === "nein" ? "Nein" : "—"}</b></div>; })}
          {o.lang !== "de" ? <div className="fbr"><span>PayPal-Zahlung (10 % Rabatt)</span><b style={{ color: fo.paypal ? "var(--info)" : "#bbb" }}>{fo.paypal || "—"}</b></div> : null}</div>
        {!filled ? <div className="ctas" style={{ marginTop: 12 }}><button type="button" className="cta" onClick={() => ctx.openSheet({ kind: "tplsend", forId: o.id, key: "fragebogen", label: "Fragebogen anfordern" })}><Mail />Per Mail anfordern</button></div> : null}</>
    );
  } else if (sheet && sheet.kind === "rv" && o) {
    const items = o.reviewItems || [];
    const it = sheet.idx >= 0 ? items[sheet.idx] : null;
    const t = it ? (ptasks[o.id] || []).find((x) => x.itemKey === keyOf(it)) : null;
    // Dem Partner entzogen (Schlüssel umbenannt, origKey = Bewertung) – frei, bis sie wieder zugewiesen wird.
    const wt = it && !t ? (ptasks[o.id] || []).filter((x) => x.withdrawn && x.origKey === keyOf(it)).sort((a, b) => String(b.withdrawn).localeCompare(String(a.withdrawn)))[0] || null : null;
    const sh = (shots[o.id] && shots[o.id].shots || []).find((s) => s.idx === sheet.idx && s.status === "ok");
    const acc = acceptedKeys(o);
    const dec = it && acc ? (acc.has(keyOf(it)) ? (it.old ? "Angenommen · älter 4 Wo." : "Angenommen") : "Abgelehnt") : null;
    const title = it ? (t ? t.code + " · " : "#" + (sheet.idx + 1) + " · ") + (it.name || "Bewertung") : "Profil";
    body = (
      <><h3 style={{ paddingBottom: 2 }}>{title} <RStars n={rvStars(it, t)} /></h3>
        <p className="shp" style={{ fontWeight: 600 }}>{it ? [t ? ({ new: "Beim Partner · noch nicht gestartet", working: "Partner arbeitet", removed: "Gelöscht", not_possible: "Partner: nicht möglich", software: "Software · wartet auf Kunde", cancelled: "Storniert" })[t.status] : wt ? `Dem Partner entzogen (${t0Date(wt.withdrawn)}) · frei` : "Nicht beim Partner", dec].filter(Boolean).join(" · ") : (o.profile || o.company || "Google-Profil")}</p>
        {it && it.text ? <p className="shq">„{it.text}“</p> : null}
        <div className="opts" style={{ marginTop: 12 }}>
          <Opt onClick={() => (sh ? openViewer({ src: reviewShotUrl(sh.id), dl: reviewShotUrl(sh.id, true), title, sub: "Screenshot", open: it && it.url }) : toast("Noch kein Screenshot vorhanden"))} right={<ChevronRight className="chev" />}><span className="ico"><ImageIcon /></span>Screenshot ansehen</Opt>
          {it && it.url ? <a className="aopt" href={it.url} target="_blank" rel="noopener noreferrer" onClick={(e) => { if (needsSafari(it.url)) { e.preventDefault(); openGoogleLink(it.url, () => toast("Link kopiert – in Safari einfügen")); } }}><span className="ico"><ExternalLink /></span>Bewertung öffnen<ChevronRight className="chev" /></a> : null}
          {!it && (o.mapsUri) ? <a className="aopt" href={o.mapsUri} target="_blank" rel="noopener noreferrer"><span className="ico"><MapPin /></span>In Google Maps öffnen<ChevronRight className="chev" /></a> : null}
          {sh ? <a className="aopt" href={reviewShotUrl(sh.id, true)}><span className="ico"><Download /></span>Herunterladen<ChevronRight className="chev" /></a> : null}
        </div>
        {t && ["new", "working", "not_possible"].includes(t.status) ? <ConfirmRemoved t={t} toast={toast} done={() => { ctx.loadPtasks && ctx.loadPtasks(); close(); }} /> : null}
        {t && WITHDRAWABLE.includes(t.status) && !t.paid && !t.payoutId ? <div className="ctas" style={{ marginTop: 8 }}><button type="button" className="cta gh" onClick={() => ctx.openSheet({ kind: "rvwithdraw", forId: o.id, ids: [t.id] })}><Undo2 />Dem Partner entziehen</button></div> : null}
        {it && !t && o.service === "reviews" && o.status !== "storniert" ? <div className="ctas" style={{ marginTop: 8 }}><button type="button" className="cta or" onClick={() => ctx.openSheet({ kind: "rvassign", forId: o.id, keys: [keyOf(it)] })}><Redo2 />Dem Partner zuweisen</button></div> : null}
        {wt && wt.refund && !wt.refund.settled ? <RefundBox t={wt} ctx={ctx} done={close} /> : null}
        {wt && wt.adminNote ? <p className="shp" style={{ marginTop: 10, fontSize: 13, color: "var(--g3)" }}>{wt.code}: {wt.adminNote.split(" · ").filter((x) => x.startsWith("Dem Partner entzogen")).pop()}</p> : null}
        {it ? <p className="shp" style={{ marginTop: 12 }}>Annehmen / Ablehnen und Abrechnung laufen vorerst noch im bisherigen Admin.</p> : null}</>
    );
  } else if (sheet && sheet.kind === "rvwithdraw" && o) {
    body = <WithdrawSheet key={o.id + "|" + (sheet.ids || []).join(",")} o={o} ids={sheet.ids || null} ctx={ctx} close={close} />;
  } else if (sheet && sheet.kind === "rvassign" && o) {
    body = <AssignSheet key={o.id + "|" + (sheet.keys || []).join(",")} o={o} keys={sheet.keys || null} ctx={ctx} close={close} />;
  } else if (sheet && sheet.kind === "mon") {
    const p = mon && (mon.profiles || []).find((x) => x.id === sheet.id);
    if (p) {
      const s = MS[p.status] || MS.ok;
      const paused = p.status === "paused" || p.status === "exp";
      const run = async (fn, okMsg) => { setBusy(true); try { await fn(); toast(okMsg); monLoad(); } catch (e) { toast("Fehler: " + e.message); } setBusy(false); close(); };
      body = (
        <><h3 style={{ paddingBottom: 2 }}>{p.name}</h3><p className="shp" style={{ color: s[1], fontWeight: 600 }}>{s[0]} · zuletzt {fmtDT(p.lastCheckAt || p.foundAt)}</p>
          {p.status === "fail" && p.lastNote ? <p className="shp" style={{ fontSize: 13, wordBreak: "break-word" }}>{p.lastNote}</p> : null}
          {sheet.inform ? (
            <MonInform key={p.id} p={p} busy={busy} run={run} close={close} />
          ) : (
            <div className="opts">
              <Opt onClick={() => (p.lastShotId ? openViewer({ src: monitorShotUrl(p.lastShotId), dl: monitorShotUrl(p.lastShotId, true), title: p.name, sub: "Screenshot · " + fmtDT(p.foundAt || p.lastCheckAt) }) : toast("Kein Screenshot vorhanden"))}><span className="ico"><ImageIcon /></span>Screenshot ansehen</Opt>
              <Opt onClick={() => { close(); monScan(p.id); }}><span className="ico"><RefreshCw /></span>Jetzt prüfen</Opt>
              {p.mapsUrl || p.foundUrl ? <a className="aopt" href={p.foundUrl || p.mapsUrl} target="_blank" rel="noopener noreferrer"><span className="ico"><MapPin /></span>In Google Maps öffnen</a> : null}
              <Opt onClick={() => ctx.openSheet({ kind: "mon", id: p.id, inform: true })}><span className="ico"><Mail /></span><span>Kunde informieren<br /><small>{p.custEmail || "Noch keine E-Mail – im nächsten Schritt hinterlegen"}</small></span></Opt>
              <Opt onClick={() => run(() => monitorAction(p.id, paused ? "resume" : "pause"), paused ? "Fortgesetzt" : "Pausiert")}><span className="ico">{paused ? <Play /> : <Pause />}</span>{paused ? "Fortsetzen" : "Pausieren"}</Opt>
            </div>
          )}</>
      );
    }
  } else if (sheet && sheet.kind === "madd") {
    const look = async () => { setBusy(true); setPlace(null); try { const r = await monitorLookup({ link: link.trim() }); if (r.place) setPlace(r.place); else toast("Kein Profil gefunden"); } catch (e) { toast("Suche: " + e.message); } setBusy(false); };
    const add = async () => { setBusy(true); try { await monitorAdd({ name: place.name, address: place.address, placeId: place.placeId, mapsUrl: place.mapsUrl, type: "monthly" }); toast("Profil wird überwacht"); monLoad(); close(); } catch (e) { toast("Hinzufügen: " + e.message); setBusy(false); } };
    body = (
      <><h3>Profil überwachen</h3>
        <div className="usrch in-sheet"><LinkIcon /><input autoFocus placeholder="Google-Maps-Link einfügen" value={link} onChange={(e) => { setLink(e.target.value); setPlace(null); }} onKeyDown={(e) => e.key === "Enter" && link.trim().length > 6 && look()} /></div>
        {place ? <div className="opts" style={{ marginBottom: 12 }}><div className="aopt"><span className="ico"><Store /></span><span className="ol"><b>{place.name}</b><br /><small>{place.hidden ? "Aktuell nicht öffentlich bei Google (z. B. schon gelöscht) – wird trotzdem überwacht" : place.address}</small></span></div></div> : null}
        <div className="ctas">{place ? <button type="button" className="cta" disabled={busy} onClick={add}><Plus />Hinzufügen</button> : <button type="button" className="cta" disabled={busy || link.trim().length < 7} onClick={look}>{busy ? "Sucht …" : "Profil suchen"}</button>}</div></>
    );
  }
  return (
    <>
      <div className={"bg" + (sheet ? " show" : "")} onClick={close} />
      <div className={"asheet" + (sheet && body ? " show" : "")} role="dialog">{!isDesk ? <div className="grab" /> : <button type="button" className="sx" onClick={close} aria-label="Schließen"><X /></button>}{body}</div>
    </>
  );
}
