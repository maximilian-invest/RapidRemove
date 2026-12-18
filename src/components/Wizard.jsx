"use client";
import React from "react";
import { asset } from "@/lib/base";
import { Icon } from "@/components/Icons";
import useSwipeClose from "@/components/dashboard/useSwipeClose";
import { useLang } from "@/lib/lang-context";
import { money, profileFor, bfProfileStr, ppPaused, reviewQuote, reviewMethod, addrCountry, vatNote, REVIEW_OLD_DAYS, REVIEW_OLD_SURCHARGE, REVIEW_NOTEXT_PRICE, listPriceV2, isPausedReview, reviewPauseText, reviewPauseErr, PRICE_V2_FRESH, PRICE_V2_OTHER, freshPriceFor, fromPrice, profilePricesStr, EXPRESS_FEE, EXPRESS_HOURS, expressWeekend, expressDueMs } from "@/lib/pricing";
import { xpCopy, fmtXDue, fmtXDueShort } from "@/lib/express-copy";
import { useExpressOn, useExpressHours, useDurations } from "@/lib/express-status";
import { maxDays } from "@/lib/durations";
/* Balkenlänge „Typische Dauer": im Verhältnis zur längsten Standard-Dauer (mind. 18 %). */
const durBarW = (t, d) => Math.max(18, Math.round((maxDays(t) / Math.max(maxDays(d.fresh), maxDays(d.other))) * 100)) + "%";
import { searchProfiles, placesEnabled, manualCandidate } from "@/lib/places";
import { requestOffer } from "@/lib/order";
import { offerUi, readOfferCtx, setOfferCtx } from "@/lib/offer-copy";
import { submitOrder, submitCheck, submitOrderSource, reviewsPickerEnabled, fetchProfileReviews, findReviewByLink, fetchPayDiscount, fetchFreshPrice, fetchPriceQuote } from "@/lib/order";
import { industryOf, isPremiumIndustry } from "@/lib/industry";
import { isBigProfile, profileBigStr } from "@/lib/pricing";
import { readAttribution, readLastTouch, attributionPayload } from "@/lib/attribution";
import { saveWizardSnapshot, clearResumeProfile } from "@/lib/resume";
import { TrustpilotLive, PressBand } from "@/components/Proof";
import OrderForm from "@/components/OrderForm";
import { mountIngestionAnim } from "@/lib/ingestion-anim";
import { pagePath } from "@/lib/page-routes";
import { localePath } from "@/lib/locales-meta";
import { track, trackContact, newEventId, readFbp, fbcFrom, hasMarketingConsent } from "@/lib/metaPixel";
import { oaiLead, oaiOrder } from "@/lib/openaiPixel";
import { reviewsBlocked, reviewsAllowedFor } from "@/lib/reviews-product";
import { bpCopy } from "@/lib/bestell-copy";
import { ArrowRight as LArrowRight, ArrowUpRight as LArrowUpRight, Star as LStar, Building2 as LBuilding, Search as LSearch, MapPin as LMapPin, Check as LCheck, CircleCheck as LCircleCheck, Link as LLink, Layers as LLayers, ArrowLeft as LArrowLeft, RefreshCw as LRefresh, ShieldCheck as LShieldCheck, Info as LInfo, TriangleAlert as LAlert, RotateCcw as LRotate, Smartphone as LPhone, Database as LDb, Plus as LPlus, Pencil as LPencil, Sparkles as LSparkles, X as LX, Lock as LLock, MessageCircle as LMsg, Phone as LTel, MessagesSquare as LChat, Mail as LMail, ChevronDown as LChevron, Eye as LEye, Globe as LGlobe, Clock as LClock, Trash2 as LTrash, FileText as LFile, Zap as LZap } from "lucide-react";

/* ---- mandatory privacy / terms consent label, per locale ---- */
/* Checkbox 1: AGB + Widerrufsbelehrung gelesen & akzeptiert (zwei Links: /agb + /widerruf).
   Die verlinkten Texte sind die deutsche Fassung (Vertragssprache Deutsch, Punkt 12.3 AGB);
   lokalisierte Fassungen folgen nach anwaltlicher Freigabe. */
/* Hinweis „Bewertung bereits beauftragt" (Doppelbestellung derselben Bewertung). */
const DUP_TXT = {
  en: { t: "You've already ordered this review", p: (o) => `We're already working on it in your order ${o} – no need to order it again.`, l: "Open my dashboard" },
  de: { t: "Diese Bewertung wurde bereits beauftragt", p: (o) => `Wir bearbeiten sie schon in Ihrem Auftrag ${o} – eine zweite Bestellung ist nicht nötig.`, l: "Zum Dashboard" },
  es: { t: "Ya has encargado esta reseña", p: (o) => `Ya estamos trabajando en ella en tu pedido ${o}; no hace falta volver a pedirla.`, l: "Abrir mi panel" },
  fr: { t: "Tu as déjà commandé cet avis", p: (o) => `Nous y travaillons déjà dans ta commande ${o} – inutile de la recommander.`, l: "Ouvrir mon tableau de bord" },
  it: { t: "Hai già ordinato questa recensione", p: (o) => `Ci stiamo già lavorando nel tuo ordine ${o}: non serve ordinarla di nuovo.`, l: "Apri la dashboard" },
  nl: { t: "U heeft deze review al besteld", p: (o) => `We werken er al aan in uw bestelling ${o} – opnieuw bestellen is niet nodig.`, l: "Mijn dashboard openen" },
  pt: { t: "Já encomendaste esta avaliação", p: (o) => `Já estamos a tratar dela na tua encomenda ${o} – não é preciso encomendar outra vez.`, l: "Abrir o meu painel" },
  ja: { t: "この口コミはすでにご注文済みです", p: (o) => `ご注文 ${o} で対応中です。再度ご注文いただく必要はありません。`, l: "ダッシュボードを開く" },
  sv: { t: "Du har redan beställt det här omdömet", p: (o) => `Vi arbetar redan med det i din beställning ${o} – du behöver inte beställa igen.`, l: "Öppna min dashboard" },
  da: { t: "Du har allerede bestilt denne anmeldelse", p: (o) => `Vi arbejder allerede på den i din ordre ${o} – du behøver ikke bestille igen.`, l: "Åbn mit dashboard" },
  no: { t: "Du har allerede bestilt denne omtalen", p: (o) => `Vi jobber allerede med den i bestillingen din ${o} – du trenger ikke bestille på nytt.`, l: "Åpne dashbordet mitt" },
};
import { AGB_CONSENT, FAGG_CONSENT, RISK_CONSENT, RISK_CONSENT_VERSION } from "@/lib/consents";
import { dashHref } from "@/lib/portal";

// Schutz-Frage Ja/Nein ist seit 09.11.2026 Standard. ?schutzfrage=0 schaltet für Tests das alte Verhalten (Jahresabo vorausgewählt) ein, ?schutzfrage=1 wieder aus.
// Sofort beim Laden lesen – App.jsx räumt die URL auf, bevor der Wizard rendert.
function readSchutzfrageParam() { try { const q = new URLSearchParams(window.location.search).get("schutzfrage"); if (q === "0") sessionStorage.setItem("rr_schutzfrage", "0"); if (q === "1") sessionStorage.removeItem("rr_schutzfrage"); } catch (e) {} }
if (typeof window !== "undefined") readSchutzfrageParam();
// Länder mit Pflicht-Wortlaut am Bestell-Button (EU + EWR + UK + CH).
const BUTTON_LAW_CC = new Set(["AT","BE","BG","CY","CZ","DE","DK","EE","ES","FI","FR","GR","HR","HU","IE","IT","LT","LU","LV","MT","NL","PL","PT","RO","SE","SI","SK","IS","LI","NO","GB","UK","CH"]);
/* Schutz (06.11.2026): „Automatische Überwachung" (69,90) entfällt, dafür Jahresabo (299) – Monitoring ist bei jedem Schutz inklusive. */
const YEARLY_COPY = {
  de: { name: "Jährlicher Schutz", tier: "Jährlich", desc: "Wie monatlich, inkl. wöchentlicher Prüfung – 2 Monate gratis.", sm: "jährlich kündbar", per: " / Jahr", monthly: "Wöchentliche Prüfung inklusive – erneute Löschung kostenlos." },
  en: { name: "Yearly protection", tier: "Yearly", desc: "Same as monthly incl. weekly checks – 2 months free.", sm: "cancel yearly", per: " / year", monthly: "Weekly checks included – free re-removal." },
  es: { name: "Protección anual", tier: "Anual", desc: "Como la mensual, con revisión semanal: 2 meses gratis.", sm: "cancelable cada año", per: " / año", monthly: "Revisión semanal incluida: nueva eliminación gratuita." },
  fr: { name: "Protection annuelle", tier: "Annuel", desc: "Comme la mensuelle, contrôle hebdomadaire inclus – 2 mois offerts.", sm: "résiliable chaque année", per: " / an", monthly: "Contrôle hebdomadaire inclus – nouvelle suppression gratuite." },
  it: { name: "Protezione annuale", tier: "Annuale", desc: "Come la mensile, con controllo settimanale – 2 mesi gratis.", sm: "disdetta annuale", per: " / anno", monthly: "Controllo settimanale incluso – nuova rimozione gratuita." },
  nl: { name: "Jaarlijkse bescherming", tier: "Jaarlijks", desc: "Zoals maandelijks, incl. wekelijkse controle – 2 maanden gratis.", sm: "jaarlijks opzegbaar", per: " / jaar", monthly: "Wekelijkse controle inbegrepen – gratis opnieuw verwijderen." },
  pt: { name: "Proteção anual", tier: "Anual", desc: "Como a mensal, com verificação semanal – 2 meses grátis.", sm: "cancelável anualmente", per: " / ano", monthly: "Verificação semanal incluída – nova remoção gratuita." },
  ja: { name: "年間保護", tier: "年間", desc: "月額と同じ内容（毎週チェック付き）– 2か月分お得。", sm: "年単位で解約可", per: " / 年", monthly: "毎週のチェック込み – 再削除は無料。" },
  sv: { name: "Årligt skydd", tier: "Årligen", desc: "Som månadsvis, inkl. veckokontroll – 2 månader gratis.", sm: "uppsägning årsvis", per: " / år", monthly: "Veckokontroll ingår – ny borttagning gratis." },
  da: { name: "Årlig beskyttelse", tier: "Årligt", desc: "Som månedlig, inkl. ugentlig kontrol – 2 måneder gratis.", sm: "kan opsiges årligt", per: " / år", monthly: "Ugentlig kontrol inkluderet – gratis fornyet fjernelse." },
  no: { name: "Årlig beskyttelse", tier: "Årlig", desc: "Som månedlig, inkl. ukentlig kontroll – 2 måneder gratis.", sm: "kan sies opp årlig", per: " / år", monthly: "Ukentlig kontroll inkludert – gratis ny fjerning." },
};
const yc = (code) => YEARLY_COPY[code] || YEARLY_COPY.en;
/* Schutz-Schritt neu (06.11.2026): eine Abo-Karte mit Umschalter Jährlich | Monatlich, Jahresabo hervorgehoben. */
const ABO_COPY = {
  de: { badge: "Meist gewählt", title: "Schutz-Abo", desc: "Erneute Löschung kostenlos – inklusive Überwachung", aria: "Abrechnungszeitraum", y: "Jährlich", m: "Monatlich", free: "2 Monate gratis", freeS: "2 Mon. gratis", perY: "/ Jahr", perM: "/ Monat", onlyPm: (v) => ["Nur ", v, " pro Monat – einmal jährlich abgerechnet"], save: "Sie sparen", saveSub: "pro Jahr ggü. monatlich", mSub: (v) => `Monatlich kündbar · ${v} pro Jahr`, swY: "Jährlich zahlen", swYB: (v) => `${v} sparen`, feats: ["Erneute Löschung kostenlos – so oft nötig", "Automatische Überwachung Ihres Profils", "Wöchentlicher Prüfbericht per E-Mail", "Status jederzeit im Kundenportal"], footY: "Abrechnung erst ab erfolgreicher Löschung · kündbar zum Ende der Laufzeit", footM: "Abrechnung erst ab erfolgreicher Löschung · monatlich kündbar", sumSave: "Ersparnis ggü. monatlich", sumSaveV: (v) => `−${v} / Jahr`, barSave: (v) => `Sie sparen ${v} pro Jahr`, nameY: "Jahresschutz", nameM: "Monatsschutz" },
  en: { badge: "Most chosen", title: "Protection plan", desc: "Free re-removal – monitoring included", aria: "Billing period", y: "Yearly", m: "Monthly", free: "2 months free", freeS: "2 mo. free", perY: "/ year", perM: "/ month", onlyPm: (v) => ["Just ", v, " per month – billed once a year"], save: "You save", saveSub: "per year vs. monthly", mSub: (v) => `Cancel monthly · ${v} per year`, swY: "Pay yearly", swYB: (v) => `Save ${v}`, feats: ["Free re-removal – as often as needed", "Automatic monitoring of your profile", "Weekly check report by email", "Status anytime in your customer portal"], footY: "Billed only after a successful removal · cancel by the end of the term", footM: "Billed only after a successful removal · cancel monthly", sumSave: "Savings vs. monthly", sumSaveV: (v) => `−${v} / year`, barSave: (v) => `You save ${v} per year`, nameY: "Yearly protection", nameM: "Monthly protection" },
  es: { badge: "El más elegido", title: "Plan de protección", desc: "Nueva eliminación gratis – supervisión incluida", aria: "Periodo de facturación", y: "Anual", m: "Mensual", free: "2 meses gratis", freeS: "2 meses gratis", perY: "/ año", perM: "/ mes", onlyPm: (v) => ["Solo ", v, " al mes – facturado una vez al año"], save: "Ahorras", saveSub: "al año frente al mensual", mSub: (v) => `Cancelable cada mes · ${v} al año`, swY: "Pagar anualmente", swYB: (v) => `Ahorra ${v}`, feats: ["Nueva eliminación gratis – las veces necesarias", "Supervisión automática de tu perfil", "Informe semanal por correo", "Estado siempre visible en tu portal"], footY: "Facturación solo tras la eliminación · cancelable al final del periodo", footM: "Facturación solo tras la eliminación · cancelable cada mes", sumSave: "Ahorro frente al mensual", sumSaveV: (v) => `−${v} / año`, barSave: (v) => `Ahorras ${v} al año`, nameY: "Protección anual", nameM: "Protección mensual" },
  fr: { badge: "Le plus choisi", title: "Abonnement protection", desc: "Nouvelle suppression gratuite – surveillance incluse", aria: "Période de facturation", y: "Annuel", m: "Mensuel", free: "2 mois offerts", freeS: "2 mois offerts", perY: "/ an", perM: "/ mois", onlyPm: (v) => ["Seulement ", v, " par mois – facturé une fois par an"], save: "Vous économisez", saveSub: "par an vs. mensuel", mSub: (v) => `Résiliable chaque mois · ${v} par an`, swY: "Payer à l’année", swYB: (v) => `Économisez ${v}`, feats: ["Nouvelle suppression gratuite – aussi souvent que nécessaire", "Surveillance automatique de votre fiche", "Rapport de contrôle hebdomadaire par e-mail", "Statut à tout moment dans votre espace client"], footY: "Facturation après suppression réussie · résiliable en fin de période", footM: "Facturation après suppression réussie · résiliable chaque mois", sumSave: "Économie vs. mensuel", sumSaveV: (v) => `−${v} / an`, barSave: (v) => `Vous économisez ${v} par an`, nameY: "Protection annuelle", nameM: "Protection mensuelle" },
  it: { badge: "Il più scelto", title: "Abbonamento protezione", desc: "Nuova rimozione gratuita – monitoraggio incluso", aria: "Periodo di fatturazione", y: "Annuale", m: "Mensile", free: "2 mesi gratis", freeS: "2 mesi gratis", perY: "/ anno", perM: "/ mese", onlyPm: (v) => ["Solo ", v, " al mese – fatturato una volta all’anno"], save: "Risparmi", saveSub: "all’anno rispetto al mensile", mSub: (v) => `Disdetta mensile · ${v} all’anno`, swY: "Paga annualmente", swYB: (v) => `Risparmia ${v}`, feats: ["Nuova rimozione gratuita – tutte le volte necessarie", "Monitoraggio automatico del tuo profilo", "Report di controllo settimanale via e-mail", "Stato sempre visibile nell’area clienti"], footY: "Fatturazione solo dopo la rimozione · disdetta a fine periodo", footM: "Fatturazione solo dopo la rimozione · disdetta mensile", sumSave: "Risparmio rispetto al mensile", sumSaveV: (v) => `−${v} / anno`, barSave: (v) => `Risparmi ${v} all’anno`, nameY: "Protezione annuale", nameM: "Protezione mensile" },
  nl: { badge: "Meest gekozen", title: "Beschermingsabonnement", desc: "Gratis opnieuw verwijderen – monitoring inbegrepen", aria: "Factureringsperiode", y: "Jaarlijks", m: "Maandelijks", free: "2 maanden gratis", freeS: "2 mnd. gratis", perY: "/ jaar", perM: "/ maand", onlyPm: (v) => ["Slechts ", v, " per maand – één keer per jaar gefactureerd"], save: "U bespaart", saveSub: "per jaar t.o.v. maandelijks", mSub: (v) => `Maandelijks opzegbaar · ${v} per jaar`, swY: "Jaarlijks betalen", swYB: (v) => `${v} besparen`, feats: ["Gratis opnieuw verwijderen – zo vaak als nodig", "Automatische monitoring van uw profiel", "Wekelijks controlerapport per e-mail", "Status altijd in uw klantenportaal"], footY: "Facturering pas na geslaagde verwijdering · opzegbaar tegen einde looptijd", footM: "Facturering pas na geslaagde verwijdering · maandelijks opzegbaar", sumSave: "Besparing t.o.v. maandelijks", sumSaveV: (v) => `−${v} / jaar`, barSave: (v) => `U bespaart ${v} per jaar`, nameY: "Jaarbescherming", nameM: "Maandbescherming" },
  pt: { badge: "O mais escolhido", title: "Plano de proteção", desc: "Nova remoção gratuita – monitorização incluída", aria: "Período de faturação", y: "Anual", m: "Mensal", free: "2 meses grátis", freeS: "2 meses grátis", perY: "/ ano", perM: "/ mês", onlyPm: (v) => ["Apenas ", v, " por mês – faturado uma vez por ano"], save: "Poupa", saveSub: "por ano face ao mensal", mSub: (v) => `Cancelável mensalmente · ${v} por ano`, swY: "Pagar anualmente", swYB: (v) => `Poupe ${v}`, feats: ["Nova remoção gratuita – sempre que necessário", "Monitorização automática do seu perfil", "Relatório semanal por e-mail", "Estado sempre visível no portal do cliente"], footY: "Faturação só após remoção bem-sucedida · cancelável no fim do período", footM: "Faturação só após remoção bem-sucedida · cancelável mensalmente", sumSave: "Poupança face ao mensal", sumSaveV: (v) => `−${v} / ano`, barSave: (v) => `Poupa ${v} por ano`, nameY: "Proteção anual", nameM: "Proteção mensal" },
  ja: { badge: "一番人気", title: "保護プラン", desc: "再削除無料 – 監視付き", aria: "請求期間", y: "年間", m: "月額", free: "2か月分無料", freeS: "2か月無料", perY: "/ 年", perM: "/ 月", onlyPm: (v) => ["月あたりわずか ", v, " – 年1回請求"], save: "お得額", saveSub: "月額プランと比べて年間", mSub: (v) => `毎月解約可 · 年間 ${v}`, swY: "年払いにする", swYB: (v) => `${v} お得`, feats: ["再削除は無料 – 何度でも", "プロフィールを自動監視", "毎週のチェックレポートをメールで", "ステータスはいつでも顧客ポータルで"], footY: "削除成功後に請求 · 期間満了時に解約可", footM: "削除成功後に請求 · 毎月解約可", sumSave: "月額との差額", sumSaveV: (v) => `−${v} / 年`, barSave: (v) => `年間 ${v} お得`, nameY: "年間保護", nameM: "月額保護" },
  sv: { badge: "Mest valt", title: "Skyddsabonnemang", desc: "Ny borttagning gratis – bevakning ingår", aria: "Faktureringsperiod", y: "Årligen", m: "Månadsvis", free: "2 månader gratis", freeS: "2 mån. gratis", perY: "/ år", perM: "/ månad", onlyPm: (v) => ["Bara ", v, " per månad – faktureras en gång per år"], save: "Du sparar", saveSub: "per år jämfört med månadsvis", mSub: (v) => `Uppsägning månadsvis · ${v} per år`, swY: "Betala årsvis", swYB: (v) => `Spara ${v}`, feats: ["Ny borttagning gratis – så ofta som behövs", "Automatisk bevakning av din profil", "Veckovis kontrollrapport via e-post", "Status alltid i kundportalen"], footY: "Fakturering först efter lyckad borttagning · uppsägning vid periodens slut", footM: "Fakturering först efter lyckad borttagning · uppsägning månadsvis", sumSave: "Besparing mot månadsvis", sumSaveV: (v) => `−${v} / år`, barSave: (v) => `Du sparar ${v} per år`, nameY: "Årligt skydd", nameM: "Månadsskydd" },
  da: { badge: "Mest valgt", title: "Beskyttelsesabonnement", desc: "Gratis fornyet fjernelse – overvågning inkluderet", aria: "Faktureringsperiode", y: "Årligt", m: "Månedligt", free: "2 måneder gratis", freeS: "2 mdr. gratis", perY: "/ år", perM: "/ måned", onlyPm: (v) => ["Kun ", v, " om måneden – faktureres én gang om året"], save: "Du sparer", saveSub: "om året ift. månedligt", mSub: (v) => `Kan opsiges månedligt · ${v} om året`, swY: "Betal årligt", swYB: (v) => `Spar ${v}`, feats: ["Gratis fornyet fjernelse – så ofte som nødvendigt", "Automatisk overvågning af din profil", "Ugentlig kontrolrapport på e-mail", "Status altid i kundeportalen"], footY: "Faktureres først efter vellykket fjernelse · kan opsiges ved periodens udløb", footM: "Faktureres først efter vellykket fjernelse · kan opsiges månedligt", sumSave: "Besparelse ift. månedligt", sumSaveV: (v) => `−${v} / år`, barSave: (v) => `Du sparer ${v} om året`, nameY: "Årlig beskyttelse", nameM: "Månedlig beskyttelse" },
  no: { badge: "Mest valgt", title: "Beskyttelsesabonnement", desc: "Gratis ny fjerning – overvåking inkludert", aria: "Faktureringsperiode", y: "Årlig", m: "Månedlig", free: "2 måneder gratis", freeS: "2 mnd. gratis", perY: "/ år", perM: "/ måned", onlyPm: (v) => ["Bare ", v, " per måned – faktureres én gang i året"], save: "Du sparer", saveSub: "per år mot månedlig", mSub: (v) => `Kan sies opp månedlig · ${v} per år`, swY: "Betal årlig", swYB: (v) => `Spar ${v}`, feats: ["Gratis ny fjerning – så ofte det trengs", "Automatisk overvåking av profilen din", "Ukentlig kontrollrapport på e-post", "Status alltid i kundeportalen"], footY: "Faktureres først etter vellykket fjerning · kan sies opp ved periodens slutt", footM: "Faktureres først etter vellykket fjerning · kan sies opp månedlig", sumSave: "Besparelse mot månedlig", sumSaveV: (v) => `−${v} / år`, barSave: (v) => `Du sparer ${v} per år`, nameY: "Årlig beskyttelse", nameM: "Månedlig beskyttelse" },
};
const abc = (code) => ABO_COPY[code] || ABO_COPY.en;
/* Schutz-Schritt Ja/Nein (09.11.2026): erst die Frage, Optionen nur nach „Ja“. pm = Preis pro Monat beim Jahresabo. */
const ASK_COPY = {
  de: { why: "Jeder kann bei Google einen Ort neu vorschlagen – Kunden, Local Guides oder Mitbewerber. Google übernimmt außerdem Daten aus anderen Verzeichnissen. Bei rund 5–10 % der Unternehmen taucht so später ein neues, leeres Profil auf.", yes: "Ja, mit Schutz", yesD: (pm) => `Ab ${pm} pro Monat – erneute Löschung kostenlos, inklusive Überwachung`, no: "Nein, ohne Schutz weiter", noD: "Kann später jederzeit hinzugebucht werden" },
  en: { why: "Anyone can suggest a place on Google – customers, Local Guides or competitors – and Google also imports data from other directories. For about 5–10 % of businesses a new, empty profile appears later.", yes: "Yes, add protection", yesD: (pm) => `From ${pm} per month – free re-removal, monitoring included`, no: "No, continue without protection", noD: "You can add it any time later" },
  es: { why: "Cualquiera puede sugerir un lugar en Google – clientes, Local Guides o competidores – y Google también importa datos de otros directorios. En un 5–10 % de las empresas aparece más tarde un perfil nuevo y vacío.", yes: "Sí, con protección", yesD: (pm) => `Desde ${pm} al mes – nueva eliminación gratis, supervisión incluida`, no: "No, continuar sin protección", noD: "Se puede añadir más tarde en cualquier momento" },
  fr: { why: "Tout le monde peut proposer un lieu sur Google – clients, Local Guides ou concurrents – et Google reprend aussi des données d’autres annuaires. Pour environ 5–10 % des entreprises, une nouvelle fiche vide réapparaît plus tard.", yes: "Oui, avec protection", yesD: (pm) => `À partir de ${pm} par mois – nouvelle suppression gratuite, surveillance incluse`, no: "Non, continuer sans protection", noD: "Peut être ajoutée plus tard à tout moment" },
  it: { why: "Chiunque può suggerire un luogo su Google – clienti, Local Guide o concorrenti – e Google importa anche dati da altri elenchi. Per circa il 5–10 % delle aziende compare più tardi un nuovo profilo vuoto.", yes: "Sì, con protezione", yesD: (pm) => `Da ${pm} al mese – nuova rimozione gratuita, monitoraggio incluso`, no: "No, continua senza protezione", noD: "Si può aggiungere in qualsiasi momento" },
  nl: { why: "Iedereen kan bij Google een plek voorstellen – klanten, Local Guides of concurrenten – en Google neemt ook gegevens uit andere gidsen over. Bij zo’n 5–10 % van de bedrijven verschijnt later een nieuw, leeg profiel.", yes: "Ja, met bescherming", yesD: (pm) => `Vanaf ${pm} per maand – gratis opnieuw verwijderen, monitoring inbegrepen`, no: "Nee, doorgaan zonder bescherming", noD: "Kan later altijd nog worden toegevoegd" },
  pt: { why: "Qualquer pessoa pode sugerir um local no Google – clientes, Local Guides ou concorrentes – e o Google também importa dados de outros diretórios. Em cerca de 5–10 % das empresas surge mais tarde um perfil novo e vazio.", yes: "Sim, com proteção", yesD: (pm) => `A partir de ${pm} por mês – nova remoção grátis, monitorização incluída`, no: "Não, continuar sem proteção", noD: "Pode ser adicionada mais tarde a qualquer momento" },
  ja: { why: "Googleでは誰でも場所を提案できます（顧客、ローカルガイド、競合など）。Googleは他のディレクトリのデータも取り込みます。そのため約5〜10％の企業で、後から新しい空のプロフィールが表示されます。", yes: "はい、保護を追加する", yesD: (pm) => `月あたり${pm}から – 再削除は無料、監視付き`, no: "いいえ、保護なしで続行", noD: "後からいつでも追加できます" },
  sv: { why: "Vem som helst kan föreslå en plats på Google – kunder, Local Guides eller konkurrenter – och Google hämtar även data från andra kataloger. För cirka 5–10 % av företagen dyker en ny, tom profil upp senare.", yes: "Ja, med skydd", yesD: (pm) => `Från ${pm} per månad – ny borttagning gratis, övervakning ingår`, no: "Nej, fortsätt utan skydd", noD: "Kan läggas till när som helst senare" },
  da: { why: "Alle kan foreslå et sted på Google – kunder, Local Guides eller konkurrenter – og Google henter også data fra andre kataloger. Hos ca. 5–10 % af virksomhederne dukker en ny, tom profil op senere.", yes: "Ja, med beskyttelse", yesD: (pm) => `Fra ${pm} om måneden – gratis ny fjernelse, overvågning inkluderet`, no: "Nej, fortsæt uden beskyttelse", noD: "Kan altid tilføjes senere" },
  no: { why: "Hvem som helst kan foreslå et sted på Google – kunder, Local Guides eller konkurrenter – og Google henter også data fra andre kataloger. Hos rundt 5–10 % av bedriftene dukker en ny, tom profil opp senere.", yes: "Ja, med beskyttelse", yesD: (pm) => `Fra ${pm} per måned – gratis ny fjerning, overvåking inkludert`, no: "Nei, fortsett uten beskyttelse", noD: "Kan legges til når som helst senere" },
};
const askc = (code) => ASK_COPY[code] || ASK_COPY.en;
/* ---- numeric helpers ---- */
const num = (v) => parseFloat(String(v).replace(/\s/g, "").replace(/\.(?=\d{3}\b)/g, "").replace(",", ".")) || 0;
function fmtMoney(lang, n) {
  const p = profileFor(lang);
  const loc = lang === "en" ? "en-US" : "de-DE";
  const s = Number.isInteger(n) ? n.toLocaleString(loc) : n.toLocaleString(loc, { minimumFractionDigits: 2 });
  return p.suffix ? `${s} ${p.sym}` : `${p.sym}${s}`;
}

/* ---- conversion copy (de + en, fallback en). Self-contained so locale files stay untouched ---- */
const CONV = {
  de: {
    rating: "4,9", reviewsN: "260+ Bewertungen", trustpilot: "Trustpilot",
    counterBase: 1024, counterLabel: "Profile gelöscht", successRate: "98 % Erfolgsquote",
    avgTime: "Ø 24 h", liveNow: "gerade aktiv",
    activityPre: "Gerade gelöscht",
    ago: (m) => `vor ${m} Min.`,
    activity: [
      { biz: "Zahnarztpraxis", city: "München", min: 2 },
      { biz: "Friseursalon", city: "Hamburg", min: 6 },
      { biz: "Restaurant", city: "Köln", min: 11 },
      { biz: "Autohaus", city: "Berlin", min: 14 },
      { biz: "Fitnessstudio", city: "Wien", min: 19 },
      { biz: "Hotel", city: "Stuttgart", min: 24 },
      { biz: "Kosmetikstudio", city: "Frankfurt", min: 29 },
      { biz: "Handwerksbetrieb", city: "Zürich", min: 33 },
    ],
    quotes: [
      { q: "Wir kämpften seit Jahren mit dem Google-Profil. Dank RapidRemove und dem freundlichen Service war es innerhalb von einem Tag gelöscht.", a: "Martin K.", r: "Praxisinhaber, München" },
      { q: "Endlich wieder ruhig schlafen. Die haben mir das komplett abgenommen.", a: "Sabine R.", r: "Restaurantbesitzerin, Köln" },
      { q: "Schnell, diskret, professionell — und Zahlung wirklich erst nach Erfolg.", a: "Tobias W.", r: "Geschäftsführer, Berlin" },
    ],
    expEyebrow: "Schneller fertig?",
    expTitle: "Express-Löschung",
    expDesc: "Ihr Fall springt an den Anfang der Warteschlange — gelöscht in 6–12 Stunden statt ~24 Stunden.",
    expGuarantee: "Schaffen wir die 12 Stunden nicht, entfällt der Express-Aufpreis automatisch. Null Risiko.",
    expSlots: (n) => `Heute noch ${n} Express-Slots frei`,
    expAdd: "Express dazubuchen", expOn: "Express aktiv",
    protEyebrow: "Empfohlen — fast alle behalten ihn",
    protH: "Schutz vor erneuter Eintragung",
    protSub: "Dritte — oft Mitbewerber — können Ihr Profil jederzeit wieder bei Google eintragen. Auch Google selbst trägt Profile durch Website-Einträge oder Nutzerdaten neu ein. Mit Schutz entfernen wir es dauerhaft kostenlos erneut.",
    tierMonthlyLabel: "Monatlich", tierMonitorLabel: "Automatische Überwachung", tierLifetimeLabel: "Lebenslang",
    tierMonthlyDesc: "Wir überwachen monatlich und entfernen erneute Einträge kostenlos.",
    tierMonitorDesc: "Tägliche Überwachung, sofortige Entfernung & Monats-Report. Maximale Sicherheit.",
    tierLifetimeDesc: "Einmal zahlen, nie wieder Sorgen — dauerhafter Schutz ohne laufende Kosten.",
    tierMonitorBadge: "Beliebteste", tierLifetimeBadge: "Best Value", protPopularBadge: "Von 90 % der Kunden gewählt",
    lifetimeMath: "Günstiger als 4 Jahre Monatsschutz — danach nie wieder zahlen.",
    monitorMath: "Für alle, die ganz sichergehen wollen.",
    expTimeOn: "Gelöscht in 6–12 Std.", expTimeOff: "In 6–12 Std. statt ~24 Std.",
    protSectionLabel: "Schutz vor erneuter Eintragung",
    protLead: "Dritte – oft Mitbewerber – können Ihr Profil jederzeit wieder eintragen. Mit Schutz entfernen wir es kostenlos erneut.",
    protMonthlyName: "Monatlicher Schutz", protMonthlyShort: "Keine laufende Überwachung – Sie melden uns einen erneuten Eintrag, wir entfernen ihn gratis.",
    protMonitorName: "Automatische Überwachung", protMonitorShort: "Tägl. Überwachung & Sofort-Entfernung.",
    protLifetimeName: "Lebenslanger Schutz", protLifetimeShort: "Einmal zahlen, nie wieder Sorgen — dauerhaft.", protNoneName: "Kein Schutz", protNoneDesc: "Kann auch später gewählt werden.", checkingH: "Profil wird geprüft …", checkSteps: ["Profil gefunden", "Bewertungen analysiert", "Löschbarkeit bestätigt"], protOffContinue: "Ohne Schutz fortfahren", delOk: "Profil kann gelöscht werden", expertCta: "Sprechen Sie mit den Google-Experten", mostChosen: "Meistgewählt",
    protToggleOn: "Aktiviert", protToggleOff: "Deaktiviert",
    protOffTitle: "Ungeschützt – das ist riskant",
    protOffBody: "Ohne Schutz entfernen wir ein erneut eingetragenes Profil NICHT kostenlos. Dritte – oft Mitbewerber – tragen es erfahrungsgemäß häufig wieder ein. Das Risiko tragen dann Sie allein.",
    protOffAck: "Risiko verstanden – ohne Schutz fortfahren", protOffAcked: "Ohne Schutz bestätigt",
    perMonthShort: "/ Mon.", onceShort: "einmalig", perMonthAffix: "mtl.", perMonthPre: true, cancelAnytime: "Jederzeit kündbar",
    keepProt: "9 von 10 Kunden behalten den Schutz",
    noProtLink: "Ich brauche keinen Schutz",
    noProtTitle: "Kein Schutz gewählt",
    noProtBody: "Ohne Schutz entfernen wir ein erneut eingetragenes Profil nicht kostenlos. Das passiert leider häufig.",
    addProtBack: "Schutz doch hinzufügen",
    sumExpress: "Express-Löschung (6–12 Std.)", sumAfter: "danach",
    lastChanceTitle: "Letzte Chance: Express dazubuchen",
    lastChanceDesc: "Profil in 6–12 Std. statt ~24 Std. gelöscht — kein Aufpreis, falls wir die 12 Std. verfehlen.",
    afterSuccess: "Alles erst nach Erfolg fällig.",
    protStepLabel: "Schutz · Schritt 5", subtotal: "Zwischensumme",
    toProtect: "Weiter", toCheckout: "Weiter",
    totalAfter: "Gesamt nach Erfolg",
    doneCrossH: "Noch mehr für Ihren Ruf?",
    doneCrossSub: "Optional, jederzeit — unsere Ergänzungen rund um Ihre Online-Reputation.",
    xsOrmTitle: "Reputation verbessern", xsOrmDesc: "Negative Ergebnisse aus Google verdrängen lassen.", xsOrmPrice: "Auf Anfrage",
    xsPressTitle: "Presseartikel auslisten", xsPressDesc: "Unerwünschte Artikel aus den Suchergebnissen entfernen.", xsPressPrice: "Auf Anfrage",
    asideBadges: ["DSGVO-konform", "Server in der EU"],
  },
  en: {
    rating: "4.9", reviewsN: "260+ reviews", trustpilot: "Trustpilot",
    counterBase: 1024, counterLabel: "profiles removed", successRate: "98% success rate",
    avgTime: "avg. 24 h", liveNow: "active now",
    activityPre: "Just removed",
    ago: (m) => `${m} min ago`,
    activity: [
      { biz: "Dental practice", city: "Munich", min: 2 },
      { biz: "Hair salon", city: "Hamburg", min: 6 },
      { biz: "Restaurant", city: "Cologne", min: 11 },
      { biz: "Car dealership", city: "Berlin", min: 14 },
      { biz: "Gym", city: "Vienna", min: 19 },
      { biz: "Hotel", city: "Stuttgart", min: 24 },
      { biz: "Beauty studio", city: "Frankfurt", min: 29 },
      { biz: "Trades business", city: "Zurich", min: 33 },
    ],
    quotes: [
      { q: "We struggled for years with the Google profile. Thanks to RapidRemove and the friendly service it was deleted within a single day.", a: "Martin K.", r: "Practice owner, Munich" },
      { q: "Finally sleeping well again. They took the whole thing off my hands.", a: "Sabine R.", r: "Restaurant owner, Cologne" },
      { q: "Fast, discreet, professional — and you really pay only after success.", a: "Tobias W.", r: "Managing director, Berlin" },
    ],
    expEyebrow: "Want it faster?",
    expTitle: "Express removal",
    expDesc: "Your case jumps to the front of the queue — removed in 6–12 hours instead of ~24.",
    expGuarantee: "If we miss the 12 hours, the express surcharge is waived automatically. Zero risk.",
    expSlots: (n) => `${n} express slots left today`,
    expAdd: "Add express", expOn: "Express active",
    protEyebrow: "Recommended — almost everyone keeps it",
    protH: "Protection against re-listing",
    protSub: "Third parties — often competitors — can re-list your profile on Google anytime. Even Google itself re-lists profiles via website entries or user data. With protection we remove it again for free, permanently.",
    tierMonthlyLabel: "Monthly", tierMonitorLabel: "Automatic monitoring", tierLifetimeLabel: "Lifetime",
    tierMonthlyDesc: "We monitor monthly and remove any re-listings for free.",
    tierMonitorDesc: "Daily monitoring, instant removal & monthly report. Maximum safety.",
    tierLifetimeDesc: "Pay once, never worry again — permanent protection with no recurring cost.",
    tierMonitorBadge: "Most popular", tierLifetimeBadge: "Best value", protPopularBadge: "Chosen by 90% of customers",
    lifetimeMath: "Cheaper than 4 years of monthly protection — then never pay again.",
    monitorMath: "For those who want to be completely safe.",
    expTimeOn: "Removed in 6–12 h", expTimeOff: "In 6–12 h instead of ~24 h",
    protSectionLabel: "Protection against re-listing",
    protLead: "Third parties — often competitors — can re-list your profile anytime. With protection we remove it again for free.",
    protMonthlyName: "Monthly protection", protMonthlyShort: "No active monitoring — you report a re-listing and we remove it for free.",
    protMonitorName: "Automatic monitoring", protMonitorShort: "Daily monitoring & instant removal.",
    protLifetimeName: "Lifetime protection", protLifetimeShort: "Pay once, never worry again — permanent.", protNoneName: "No protection", protNoneDesc: "Can also be added later.", checkingH: "Checking profile …", checkSteps: ["Profile found", "Reviews analyzed", "Removability confirmed"], protOffContinue: "Continue without protection", delOk: "Profile can be removed", expertCta: "Talk to the Google experts", mostChosen: "Most chosen",
    protToggleOn: "On", protToggleOff: "Off",
    protOffTitle: "Unprotected — this is risky",
    protOffBody: "Without protection we will NOT remove a re-listed profile for free. Third parties — often competitors — frequently re-list it. You'd carry that risk alone.",
    protOffAck: "I understand the risk — continue without protection", protOffAcked: "Continuing without protection",
    perMonthShort: "/ mo.", onceShort: "once", perMonthAffix: "/mo.", perMonthPre: false, cancelAnytime: "Cancel anytime",
    keepProt: "9 in 10 customers keep protection",
    noProtLink: "I don't need protection",
    noProtTitle: "No protection selected",
    noProtBody: "Without protection we won't remove a re-listed profile for free. Unfortunately this happens often.",
    addProtBack: "Add protection after all",
    sumExpress: "Express removal (6–12 h)", sumAfter: "then",
    lastChanceTitle: "Last chance: add express",
    lastChanceDesc: "Profile removed in 6–12 h instead of ~24 — no surcharge if we miss the 12 h.",
    afterSuccess: "Everything due only after success.",
    protStepLabel: "Protection · Step 5", subtotal: "Subtotal",
    toProtect: "Continue", toCheckout: "Continue",
    totalAfter: "Total after success",
    doneCrossH: "More for your reputation?",
    doneCrossSub: "Optional, anytime — our add-ons around your online reputation.",
    xsOrmTitle: "Improve reputation", xsOrmDesc: "Push negative results out of Google search.", xsOrmPrice: "On request",
    xsPressTitle: "De-index press articles", xsPressDesc: "Remove unwanted articles from search results.", xsPressPrice: "On request",
    asideBadges: ["GDPR-compliant", "EU servers"],
  },
  es: {
    rating: "4,9", reviewsN: "260+ reseñas", trustpilot: "Trustpilot",
    counterBase: 1024, counterLabel: "perfiles eliminados", successRate: "98 % de éxito",
    avgTime: "≈ 24 h", liveNow: "activos ahora",
    activityPre: "Recién eliminado",
    ago: (m) => `hace ${m} min`,
    activity: [
      { biz: "Clínica dental", city: "Madrid", min: 2 },
      { biz: "Peluquería", city: "Barcelona", min: 6 },
      { biz: "Restaurante", city: "Valencia", min: 11 },
      { biz: "Concesionario", city: "Sevilla", min: 14 },
      { biz: "Gimnasio", city: "Málaga", min: 19 },
      { biz: "Hotel", city: "Bilbao", min: 24 },
      { biz: "Centro de estética", city: "Zaragoza", min: 29 },
      { biz: "Empresa de reformas", city: "Murcia", min: 33 },
    ],
    quotes: [
      { q: "Llevábamos años luchando con el perfil de Google. Gracias a RapidRemove y a su amable servicio, se eliminó en un solo día.", a: "Martín G.", r: "Propietario de clínica, Madrid" },
      { q: "Por fin vuelvo a dormir tranquila. Se encargaron de todo.", a: "Sara R.", r: "Dueña de restaurante, Valencia" },
      { q: "Rápido, discreto, profesional — y de verdad se paga solo tras el éxito.", a: "Tomás V.", r: "Director general, Barcelona" },
    ],
    expEyebrow: "¿Lo quieres más rápido?",
    expTitle: "Eliminación exprés",
    expDesc: "Tu caso pasa al principio de la cola — eliminado en 6–12 horas en lugar de ~24.",
    expGuarantee: "Si no cumplimos las 12 horas, el recargo exprés se anula automáticamente. Sin riesgo.",
    expSlots: (n) => `Hoy quedan ${n} plazas exprés`,
    expAdd: "Añadir exprés", expOn: "Exprés activo",
    protEyebrow: "Recomendado — casi todos lo mantienen",
    protH: "Protección contra una nueva publicación",
    protSub: "Terceros — a menudo competidores — pueden volver a publicar tu perfil en Google en cualquier momento. Incluso Google vuelve a crear perfiles a partir de datos de sitios web o de usuarios. Con protección lo eliminamos de nuevo gratis, de forma permanente.",
    tierMonthlyLabel: "Mensual", tierMonitorLabel: "Monitorización automática", tierLifetimeLabel: "De por vida", protMonitorName: "Monitorización automática", protMonthlyName: "Protección mensual", protLifetimeName: "Protección de por vida",
    tierMonthlyDesc: "Vigilamos cada mes y eliminamos las nuevas publicaciones gratis.",
    tierMonitorDesc: "Vigilancia diaria, eliminación inmediata e informe mensual. Máxima seguridad.",
    tierLifetimeDesc: "Paga una vez y olvídate — protección permanente sin costes recurrentes.",
    tierMonitorBadge: "Más popular", tierLifetimeBadge: "Mejor valor", protPopularBadge: "Elegido por el 90 % de los clientes",
    lifetimeMath: "Más barato que 4 años de protección mensual — y luego nunca más pagas.",
    monitorMath: "Para quienes quieren ir totalmente sobre seguro.",
    perMonthShort: "/ mes", onceShort: "único", perMonthAffix: "/mes", perMonthPre: false, cancelAnytime: "Cancelable en cualquier momento",
    keepProt: "9 de cada 10 clientes mantienen la protección",
    noProtLink: "No necesito protección",
    noProtTitle: "Sin protección seleccionada",
    noProtBody: "Sin protección no eliminamos gratis un perfil que se vuelva a publicar. Por desgracia ocurre a menudo.",
    addProtBack: "Añadir protección de todos modos",
    sumExpress: "Eliminación exprés (6–12 h)", sumAfter: "después",
    lastChanceTitle: "Última oportunidad: añade exprés",
    lastChanceDesc: "Perfil eliminado en 6–12 h en lugar de ~24 — sin recargo si no cumplimos las 12 h.",
    afterSuccess: "Todo se paga solo tras el éxito.",
    protStepLabel: "Protección · Paso 5", subtotal: "Subtotal", mostChosen: "Más elegido", protNoneName: "Sin protección", protNoneDesc: "También se puede elegir más tarde.", checkingH: "Comprobando el perfil …", checkSteps: ["Perfil encontrado", "Reseñas analizadas", "Eliminación confirmada"], protOffContinue: "Continuar sin protección", delOk: "El perfil se puede eliminar", expertCta: "Habla con los expertos en Google",
    toProtect: "Continuar", toCheckout: "Continuar",
    totalAfter: "Total tras el éxito",
    doneCrossH: "¿Aún más para tu reputación?",
    doneCrossSub: "Opcional, cuando quieras — nuestros complementos para tu reputación online.",
    xsOrmTitle: "Mejorar la reputación", xsOrmDesc: "Desplaza los resultados negativos de Google.", xsOrmPrice: "Bajo consulta",
    xsPressTitle: "Desindexar artículos de prensa", xsPressDesc: "Elimina artículos no deseados de los resultados de búsqueda.", xsPressPrice: "Bajo consulta",
    asideBadges: ["Conforme al RGPD", "Servidores en la UE"],
  },
  fr: {
    rating: "4,9", reviewsN: "260+ avis", trustpilot: "Trustpilot",
    counterBase: 1024, counterLabel: "profils supprimés", successRate: "98 % de réussite",
    avgTime: "≈ 24 h", liveNow: "actifs maintenant",
    activityPre: "Vient d'être supprimé",
    ago: (m) => `il y a ${m} min`,
    activity: [
      { biz: "Cabinet dentaire", city: "Paris", min: 2 },
      { biz: "Salon de coiffure", city: "Lyon", min: 6 },
      { biz: "Restaurant", city: "Marseille", min: 11 },
      { biz: "Concession auto", city: "Toulouse", min: 14 },
      { biz: "Salle de sport", city: "Nice", min: 19 },
      { biz: "Hôtel", city: "Bordeaux", min: 24 },
      { biz: "Institut de beauté", city: "Lille", min: 29 },
      { biz: "Entreprise artisanale", city: "Genève", min: 33 },
    ],
    quotes: [
      { q: "Nous nous battions depuis des années avec la fiche Google. Grâce à RapidRemove et à son service aimable, elle a été supprimée en une seule journée.", a: "Martin C.", r: "Gérant de cabinet, Paris" },
      { q: "Je dors enfin tranquille. Ils ont tout pris en charge.", a: "Sophie R.", r: "Restauratrice, Marseille" },
      { q: "Rapide, discret, professionnel — et on ne paie vraiment qu'après le succès.", a: "Thomas V.", r: "Directeur général, Lyon" },
    ],
    expEyebrow: "Vous le voulez plus vite ?",
    expTitle: "Suppression express",
    expDesc: "Votre dossier passe en tête de file — supprimé en 6 à 12 heures au lieu de ~24.",
    expGuarantee: "Si nous dépassons les 12 heures, le supplément express est annulé automatiquement. Aucun risque.",
    expSlots: (n) => `Encore ${n} créneaux express aujourd'hui`,
    expAdd: "Ajouter l'express", expOn: "Express activé",
    protEyebrow: "Recommandé — presque tout le monde le garde",
    protH: "Protection contre une nouvelle publication",
    protSub: "Des tiers — souvent des concurrents — peuvent réinscrire votre fiche sur Google à tout moment. Google lui-même réinscrit des fiches via les données de sites web ou d'utilisateurs. Avec la protection, nous la supprimons à nouveau gratuitement, durablement.",
    tierMonthlyLabel: "Mensuel", tierMonitorLabel: "Surveillance automatique", tierLifetimeLabel: "À vie", protMonitorName: "Surveillance automatique", protMonthlyName: "Protection mensuelle", protLifetimeName: "Protection à vie",
    tierMonthlyDesc: "Nous surveillons chaque mois et supprimons gratuitement toute réinscription.",
    tierMonitorDesc: "Surveillance quotidienne, suppression immédiate et rapport mensuel. Sécurité maximale.",
    tierLifetimeDesc: "Payez une fois, ne vous inquiétez plus — protection permanente sans frais récurrents.",
    tierMonitorBadge: "Le plus choisi", tierLifetimeBadge: "Meilleur rapport", protPopularBadge: "Choisi par 90 % des clients",
    lifetimeMath: "Moins cher que 4 ans de protection mensuelle — ensuite, plus jamais de paiement.",
    monitorMath: "Pour celles et ceux qui veulent une sécurité totale.",
    perMonthShort: "/ mois", onceShort: "unique", perMonthAffix: "/mois", perMonthPre: false, cancelAnytime: "Résiliable à tout moment",
    keepProt: "9 clients sur 10 gardent la protection",
    noProtLink: "Je n'ai pas besoin de protection",
    noProtTitle: "Aucune protection sélectionnée",
    noProtBody: "Sans protection, nous ne supprimons pas gratuitement une fiche réinscrite. Cela arrive malheureusement souvent.",
    addProtBack: "Ajouter quand même la protection",
    sumExpress: "Suppression express (6–12 h)", sumAfter: "ensuite",
    lastChanceTitle: "Dernière chance : ajouter l'express",
    lastChanceDesc: "Fiche supprimée en 6–12 h au lieu de ~24 — sans supplément si nous dépassons les 12 h.",
    afterSuccess: "Tout n'est dû qu'après le succès.",
    protStepLabel: "Protection · Étape 5", subtotal: "Sous-total", mostChosen: "Le plus choisi", protNoneName: "Sans protection", protNoneDesc: "Peut aussi être choisi plus tard.", checkingH: "Vérification de la fiche …", checkSteps: ["Fiche trouvée", "Avis analysés", "Suppression confirmée"], protOffContinue: "Continuer sans protection", delOk: "La fiche peut être supprimée", expertCta: "Parlez aux experts Google",
    toProtect: "Continuer", toCheckout: "Continuer",
    totalAfter: "Total après le succès",
    doneCrossH: "Encore plus pour votre réputation ?",
    doneCrossSub: "En option, à tout moment — nos compléments pour votre réputation en ligne.",
    xsOrmTitle: "Améliorer la réputation", xsOrmDesc: "Faites reculer les résultats négatifs dans Google.", xsOrmPrice: "Sur demande",
    xsPressTitle: "Désindexer des articles de presse", xsPressDesc: "Retirez les articles indésirables des résultats de recherche.", xsPressPrice: "Sur demande",
    asideBadges: ["Conforme au RGPD", "Serveurs dans l'UE"],
  },
  it: {
    rating: "4,9", reviewsN: "260+ recensioni", trustpilot: "Trustpilot",
    counterBase: 1024, counterLabel: "profili eliminati", successRate: "98% di successo",
    avgTime: "≈ 24 h", liveNow: "attivi ora",
    activityPre: "Appena eliminato",
    ago: (m) => `${m} min fa`,
    activity: [
      { biz: "Studio dentistico", city: "Milano", min: 2 },
      { biz: "Parrucchiere", city: "Roma", min: 6 },
      { biz: "Ristorante", city: "Napoli", min: 11 },
      { biz: "Concessionaria", city: "Torino", min: 14 },
      { biz: "Palestra", city: "Bologna", min: 19 },
      { biz: "Hotel", city: "Firenze", min: 24 },
      { biz: "Centro estetico", city: "Verona", min: 29 },
      { biz: "Impresa artigiana", city: "Palermo", min: 33 },
    ],
    quotes: [
      { q: "Lottavamo da anni con il profilo Google. Grazie a RapidRemove e al servizio cortese, è stato eliminato in un solo giorno.", a: "Marco G.", r: "Titolare di studio, Milano" },
      { q: "Finalmente dormo di nuovo serena. Hanno fatto tutto loro.", a: "Sara R.", r: "Ristoratrice, Napoli" },
      { q: "Veloce, discreto, professionale — e si paga davvero solo dopo il successo.", a: "Tommaso V.", r: "Amministratore, Roma" },
    ],
    expEyebrow: "Lo vuoi più in fretta?",
    expTitle: "Rimozione express",
    expDesc: "Il tuo caso passa in cima alla coda — rimosso in 6–12 ore invece di ~24.",
    expGuarantee: "Se non rispettiamo le 12 ore, il supplemento express viene annullato automaticamente. Zero rischi.",
    expSlots: (n) => `Oggi restano ${n} posti express`,
    expAdd: "Aggiungi express", expOn: "Express attivo",
    protEyebrow: "Consigliato — quasi tutti lo mantengono",
    protH: "Protezione da una nuova pubblicazione",
    protSub: "Terzi — spesso concorrenti — possono ripubblicare il tuo profilo su Google in qualsiasi momento. Anche Google ricrea profili tramite dati di siti web o degli utenti. Con la protezione lo rimuoviamo di nuovo gratis, in modo permanente.",
    tierMonthlyLabel: "Mensile", tierMonitorLabel: "Monitoraggio automatico", tierLifetimeLabel: "A vita", protMonitorName: "Monitoraggio automatico", protMonthlyName: "Protezione mensile", protLifetimeName: "Protezione a vita",
    tierMonthlyDesc: "Monitoriamo ogni mese e rimuoviamo gratis le nuove pubblicazioni.",
    tierMonitorDesc: "Monitoraggio quotidiano, rimozione immediata e report mensile. Massima sicurezza.",
    tierLifetimeDesc: "Paghi una volta e non ci pensi più — protezione permanente senza costi ricorrenti.",
    tierMonitorBadge: "Più scelto", tierLifetimeBadge: "Miglior valore", protPopularBadge: "Scelto dal 90% dei clienti",
    lifetimeMath: "Più conveniente di 4 anni di protezione mensile — poi non paghi mai più.",
    monitorMath: "Per chi vuole andare davvero sul sicuro.",
    perMonthShort: "/ mese", onceShort: "una tantum", perMonthAffix: "/mese", perMonthPre: false, cancelAnytime: "Annullabile in qualsiasi momento",
    keepProt: "9 clienti su 10 mantengono la protezione",
    noProtLink: "Non mi serve la protezione",
    noProtTitle: "Nessuna protezione selezionata",
    noProtBody: "Senza protezione non rimuoviamo gratis un profilo ripubblicato. Purtroppo capita spesso.",
    addProtBack: "Aggiungi comunque la protezione",
    sumExpress: "Rimozione express (6–12 h)", sumAfter: "poi",
    lastChanceTitle: "Ultima occasione: aggiungi express",
    lastChanceDesc: "Profilo rimosso in 6–12 h invece di ~24 — nessun supplemento se non rispettiamo le 12 h.",
    afterSuccess: "Tutto dovuto solo dopo il successo.",
    protStepLabel: "Protezione · Passo 5", subtotal: "Subtotale", mostChosen: "Più scelto", protNoneName: "Nessuna protezione", protNoneDesc: "Può essere scelto anche in seguito.", checkingH: "Verifica del profilo …", checkSteps: ["Profilo trovato", "Recensioni analizzate", "Rimozione confermata"], protOffContinue: "Continua senza protezione", delOk: "Il profilo può essere rimosso", expertCta: "Parla con gli esperti di Google",
    toProtect: "Continua", toCheckout: "Continua",
    totalAfter: "Totale dopo il successo",
    doneCrossH: "Ancora di più per la tua reputazione?",
    doneCrossSub: "Opzionale, quando vuoi — i nostri servizi aggiuntivi per la tua reputazione online.",
    xsOrmTitle: "Migliorare la reputazione", xsOrmDesc: "Fai retrocedere i risultati negativi su Google.", xsOrmPrice: "Su richiesta",
    xsPressTitle: "Deindicizzare articoli di stampa", xsPressDesc: "Rimuovi gli articoli indesiderati dai risultati di ricerca.", xsPressPrice: "Su richiesta",
    asideBadges: ["Conforme al GDPR", "Server nell'UE"],
  },
  nl: {
    rating: "4,9", reviewsN: "260+ beoordelingen", trustpilot: "Trustpilot",
    counterBase: 1024, counterLabel: "profielen verwijderd", successRate: "98% succes",
    avgTime: "ø 24 u", liveNow: "nu actief",
    activityPre: "Net verwijderd",
    ago: (m) => `${m} min geleden`,
    activity: [
      { biz: "Tandartspraktijk", city: "Amsterdam", min: 2 },
      { biz: "Kapsalon", city: "Rotterdam", min: 6 },
      { biz: "Restaurant", city: "Den Haag", min: 11 },
      { biz: "Autobedrijf", city: "Utrecht", min: 14 },
      { biz: "Sportschool", city: "Eindhoven", min: 19 },
      { biz: "Hotel", city: "Antwerpen", min: 24 },
      { biz: "Schoonheidssalon", city: "Gent", min: 29 },
      { biz: "Klusbedrijf", city: "Brugge", min: 33 },
    ],
    quotes: [
      { q: "We worstelden al jaren met het Google-profiel. Dankzij RapidRemove en de vriendelijke service was het binnen één dag verwijderd.", a: "Mark V.", r: "Praktijkhouder, Amsterdam" },
      { q: "Eindelijk weer rustig slapen. Ze hebben het volledig uit handen genomen.", a: "Sanne R.", r: "Restauranthouder, Den Haag" },
      { q: "Snel, discreet, professioneel — en je betaalt echt pas na succes.", a: "Tom W.", r: "Directeur, Rotterdam" },
    ],
    expEyebrow: "Sneller klaar?",
    expTitle: "Express-verwijdering",
    expDesc: "Uw zaak gaat vooraan in de wachtrij — verwijderd in 6–12 uur in plaats van ~24.",
    expGuarantee: "Halen we de 12 uur niet, dan vervalt de express-toeslag automatisch. Geen risico.",
    expSlots: (n) => `Vandaag nog ${n} express-plekken vrij`,
    expAdd: "Express toevoegen", expOn: "Express actief",
    protEyebrow: "Aanbevolen — bijna iedereen houdt het",
    protH: "Bescherming tegen opnieuw plaatsen",
    protSub: "Derden — vaak concurrenten — kunnen uw profiel op elk moment opnieuw op Google plaatsen. Zelfs Google maakt profielen opnieuw aan via website- of gebruikersgegevens. Met bescherming verwijderen we het opnieuw gratis, permanent.",
    tierMonthlyLabel: "Maandelijks", tierMonitorLabel: "Automatische monitoring", tierLifetimeLabel: "Levenslang", protMonitorName: "Automatische monitoring", protMonthlyName: "Maandelijkse bescherming", protLifetimeName: "Levenslange bescherming",
    tierMonthlyDesc: "We monitoren maandelijks en verwijderen nieuwe plaatsingen gratis.",
    tierMonitorDesc: "Dagelijkse monitoring, directe verwijdering & maandrapport. Maximale zekerheid.",
    tierLifetimeDesc: "Eén keer betalen, nooit meer zorgen — permanente bescherming zonder vaste kosten.",
    tierMonitorBadge: "Populairst", tierLifetimeBadge: "Beste waarde", protPopularBadge: "Gekozen door 90% van de klanten",
    lifetimeMath: "Goedkoper dan 4 jaar maandbescherming — daarna nooit meer betalen.",
    monitorMath: "Voor wie helemaal zeker wil zijn.",
    perMonthShort: "/ mnd", onceShort: "eenmalig", perMonthAffix: "/mnd", perMonthPre: false, cancelAnytime: "Op elk moment opzegbaar",
    keepProt: "9 van de 10 klanten houden de bescherming",
    noProtLink: "Ik heb geen bescherming nodig",
    noProtTitle: "Geen bescherming gekozen",
    noProtBody: "Zonder bescherming verwijderen we een opnieuw geplaatst profiel niet gratis. Dat gebeurt helaas vaak.",
    addProtBack: "Toch bescherming toevoegen",
    sumExpress: "Express-verwijdering (6–12 u)", sumAfter: "daarna",
    lastChanceTitle: "Laatste kans: express toevoegen",
    lastChanceDesc: "Profiel verwijderd in 6–12 u in plaats van ~24 — geen toeslag als we de 12 u niet halen.",
    afterSuccess: "Alles pas verschuldigd na succes.",
    protStepLabel: "Bescherming · Stap 5", subtotal: "Subtotaal", mostChosen: "Meest gekozen", protNoneName: "Geen bescherming", protNoneDesc: "Kan ook later worden gekozen.", checkingH: "Profiel wordt gecontroleerd …", checkSteps: ["Profiel gevonden", "Reviews geanalyseerd", "Verwijdering bevestigd"], protOffContinue: "Doorgaan zonder bescherming", delOk: "Profiel kan worden verwijderd", expertCta: "Praat met de Google-experts",
    toProtect: "Verder", toCheckout: "Verder",
    totalAfter: "Totaal na succes",
    doneCrossH: "Nog meer voor uw reputatie?",
    doneCrossSub: "Optioneel, altijd — onze aanvullingen voor uw online reputatie.",
    xsOrmTitle: "Reputatie verbeteren", xsOrmDesc: "Negatieve resultaten uit Google wegdrukken.", xsOrmPrice: "Op aanvraag",
    xsPressTitle: "Persartikelen de-indexeren", xsPressDesc: "Verwijder ongewenste artikelen uit de zoekresultaten.", xsPressPrice: "Op aanvraag",
    asideBadges: ["AVG-conform", "Servers in de EU"],
  },
  pt: {
    rating: "4,9", reviewsN: "260+ avaliações", trustpilot: "Trustpilot",
    counterBase: 1024, counterLabel: "perfis eliminados", successRate: "98% de sucesso",
    avgTime: "≈ 24 h", liveNow: "ativos agora",
    activityPre: "Acabado de eliminar",
    ago: (m) => `há ${m} min`,
    activity: [
      { biz: "Clínica dentária", city: "Lisboa", min: 2 },
      { biz: "Cabeleireiro", city: "Porto", min: 6 },
      { biz: "Restaurante", city: "Braga", min: 11 },
      { biz: "Stand automóvel", city: "Coimbra", min: 14 },
      { biz: "Ginásio", city: "Faro", min: 19 },
      { biz: "Hotel", city: "Aveiro", min: 24 },
      { biz: "Centro de estética", city: "Funchal", min: 29 },
      { biz: "Empresa de remodelações", city: "Setúbal", min: 33 },
    ],
    quotes: [
      { q: "Lutávamos há anos com o perfil do Google. Graças à RapidRemove e ao serviço simpático, foi eliminado num único dia.", a: "Miguel G.", r: "Proprietário de clínica, Lisboa" },
      { q: "Finalmente volto a dormir descansada. Trataram de tudo por mim.", a: "Sara R.", r: "Dona de restaurante, Braga" },
      { q: "Rápido, discreto, profissional — e paga-se mesmo só após o sucesso.", a: "Tomás V.", r: "Diretor-geral, Porto" },
    ],
    expEyebrow: "Quer mais rápido?",
    expTitle: "Eliminação expresso",
    expDesc: "O seu caso passa para o início da fila — eliminado em 6–12 horas em vez de ~24.",
    expGuarantee: "Se não cumprirmos as 12 horas, a taxa expresso é anulada automaticamente. Risco zero.",
    expSlots: (n) => `Hoje ainda há ${n} vagas expresso`,
    expAdd: "Adicionar expresso", expOn: "Expresso ativo",
    protEyebrow: "Recomendado — quase todos o mantêm",
    protH: "Proteção contra nova publicação",
    protSub: "Terceiros — muitas vezes concorrentes — podem voltar a publicar o seu perfil no Google a qualquer momento. Até o próprio Google recria perfis a partir de dados de sites ou de utilizadores. Com proteção, removemo-lo de novo gratuitamente, de forma permanente.",
    tierMonthlyLabel: "Mensal", tierMonitorLabel: "Monitorização automática", tierLifetimeLabel: "Vitalícia", protMonitorName: "Monitorização automática", protMonthlyName: "Proteção mensal", protLifetimeName: "Proteção vitalícia",
    tierMonthlyDesc: "Monitorizamos mensalmente e removemos novas publicações gratuitamente.",
    tierMonitorDesc: "Monitorização diária, remoção imediata e relatório mensal. Segurança máxima.",
    tierLifetimeDesc: "Pague uma vez e nunca mais se preocupe — proteção permanente sem custos recorrentes.",
    tierMonitorBadge: "Mais escolhido", tierLifetimeBadge: "Melhor valor", protPopularBadge: "Escolhido por 90% dos clientes",
    lifetimeMath: "Mais barato do que 4 anos de proteção mensal — depois nunca mais paga.",
    monitorMath: "Para quem quer ficar totalmente descansado.",
    perMonthShort: "/ mês", onceShort: "única", perMonthAffix: "/mês", perMonthPre: false, cancelAnytime: "Cancele quando quiser",
    keepProt: "9 em cada 10 clientes mantêm a proteção",
    noProtLink: "Não preciso de proteção",
    noProtTitle: "Nenhuma proteção selecionada",
    noProtBody: "Sem proteção não removemos gratuitamente um perfil que seja republicado. Infelizmente acontece com frequência.",
    addProtBack: "Afinal adicionar proteção",
    sumExpress: "Eliminação expresso (6–12 h)", sumAfter: "depois",
    lastChanceTitle: "Última oportunidade: adicionar expresso",
    lastChanceDesc: "Perfil removido em 6–12 h em vez de ~24 — sem taxa se não cumprirmos as 12 h.",
    afterSuccess: "Tudo só é devido após o sucesso.",
    protStepLabel: "Proteção · Passo 5", subtotal: "Subtotal", mostChosen: "Mais escolhido", protNoneName: "Sem proteção", protNoneDesc: "Também pode ser escolhido mais tarde.", checkingH: "A verificar o perfil …", checkSteps: ["Perfil encontrado", "Avaliações analisadas", "Remoção confirmada"], protOffContinue: "Continuar sem proteção", delOk: "O perfil pode ser removido", expertCta: "Fale com os especialistas em Google",
    toProtect: "Continuar", toCheckout: "Continuar",
    totalAfter: "Total após o sucesso",
    doneCrossH: "Ainda mais para a sua reputação?",
    doneCrossSub: "Opcional, quando quiser — os nossos complementos para a sua reputação online.",
    xsOrmTitle: "Melhorar a reputação", xsOrmDesc: "Faça recuar os resultados negativos do Google.", xsOrmPrice: "Sob consulta",
    xsPressTitle: "Desindexar artigos de imprensa", xsPressDesc: "Remova artigos indesejados dos resultados de pesquisa.", xsPressPrice: "Sob consulta",
    asideBadges: ["Conforme o RGPD", "Servidores na UE"],
  },
  ja: {
    rating: "4.9", reviewsN: "260件以上のレビュー", trustpilot: "Trustpilot",
    counterBase: 1024, counterLabel: "件のプロフィールを削除", successRate: "98% 成功率",
    avgTime: "平均24時間", liveNow: "対応中",
    activityPre: "削除完了",
    ago: (m) => `${m}分前`,
    activity: [
      { biz: "歯科医院", city: "東京", min: 2 },
      { biz: "美容室", city: "大阪", min: 6 },
      { biz: "レストラン", city: "横浜", min: 11 },
      { biz: "自動車販売店", city: "名古屋", min: 14 },
      { biz: "ジム", city: "札幌", min: 19 },
      { biz: "ホテル", city: "福岡", min: 24 },
      { biz: "エステサロン", city: "神戸", min: 29 },
      { biz: "工務店", city: "京都", min: 33 },
    ],
    quotes: [
      { q: "Googleプロフィールに何年も悩まされていました。RapidRemoveと親切なサポートのおかげで、たった1日で削除できました。", a: "佐藤 健", r: "クリニック経営、東京" },
      { q: "ようやく安心して眠れます。すべて任せられました。", a: "鈴木 さや", r: "レストラン経営、横浜" },
      { q: "迅速・慎重・プロフェッショナル。しかも本当に成功後のみのお支払いです。", a: "高橋 亮", r: "代表取締役、大阪" },
    ],
    expEyebrow: "もっと早く?",
    expTitle: "エクスプレス削除",
    expDesc: "あなたの案件が列の先頭へ — 約24時間ではなく6〜12時間で削除します。",
    expGuarantee: "12時間に間に合わなければ、エクスプレス料金は自動的に無料になります。リスクはありません。",
    expSlots: (n) => `本日残り${n}枠のエクスプレス`,
    expAdd: "エクスプレスを追加", expOn: "エクスプレス有効",
    protEyebrow: "おすすめ — ほぼ全員が継続",
    protH: "再登録からの保護",
    protSub: "第三者(多くは競合)はいつでもあなたのプロフィールをGoogleに再登録できます。Google自身も、ウェブサイトの情報やユーザーデータからプロフィールを再登録することがあります。保護があれば、何度でも無料で永続的に削除します。",
    tierMonthlyLabel: "月額", tierMonitorLabel: "自動モニタリング", tierLifetimeLabel: "永久", protMonitorName: "自動モニタリング", protMonthlyName: "月額保護", protLifetimeName: "永久保護",
    tierMonthlyDesc: "毎月監視し、再登録を無料で削除します。",
    tierMonitorDesc: "毎日の監視、即時削除、月次レポート。最大限の安心。",
    tierLifetimeDesc: "一度のお支払いで以後安心 — 継続費用なしの永続保護。",
    tierMonitorBadge: "人気No.1", tierLifetimeBadge: "最もお得", protPopularBadge: "お客様の90%が選択",
    lifetimeMath: "月額保護4年分より安く — その後は二度と支払い不要。",
    monitorMath: "完全に万全を期したい方へ。",
    perMonthShort: "/ 月", onceShort: "一回", perMonthAffix: "月額", perMonthPre: true, cancelAnytime: "いつでも解約可能",
    keepProt: "10人中9人のお客様が保護を継続",
    noProtLink: "保護は不要です",
    noProtTitle: "保護が選択されていません",
    noProtBody: "保護がない場合、再登録されたプロフィールを無料では削除しません。残念ながら頻繁に起こります。",
    addProtBack: "やはり保護を追加",
    sumExpress: "エクスプレス削除(6〜12時間)", sumAfter: "その後",
    lastChanceTitle: "最後のチャンス:エクスプレス追加",
    lastChanceDesc: "約24時間ではなく6〜12時間で削除 — 12時間に間に合わなければ追加料金なし。",
    afterSuccess: "お支払いはすべて成功後のみ。",
    protStepLabel: "保護 · ステップ5", subtotal: "小計", mostChosen: "最も選ばれている", protNoneName: "保護なし", protNoneDesc: "後からでも選択できます。", checkingH: "プロフィールを確認中 …", checkSteps: ["プロフィールを確認", "レビューを分析", "削除可能を確認"], protOffContinue: "保護なしで続行", delOk: "プロフィールは削除可能です", expertCta: "Googleの専門家に相談",
    toProtect: "次へ", toCheckout: "次へ",
    totalAfter: "成功後の合計",
    doneCrossH: "評判のためにさらに?",
    doneCrossSub: "任意・いつでも — オンライン評判に関する追加サービス。",
    xsOrmTitle: "評判を改善", xsOrmDesc: "Googleの否定的な検索結果を押し下げます。", xsOrmPrice: "お問い合わせ",
    xsPressTitle: "報道記事の登録解除", xsPressDesc: "不要な記事を検索結果から削除します。", xsPressPrice: "お問い合わせ",
    asideBadges: ["GDPR準拠", "EUのサーバー"],
  },
  sv: {
    rating: "4,9", reviewsN: "260+ omdömen", trustpilot: "Trustpilot",
    counterBase: 1024, counterLabel: "profiler borttagna", successRate: "98 % lyckade",
    avgTime: "ø 24 h", liveNow: "aktiva nu",
    activityPre: "Nyss borttaget",
    ago: (m) => `${m} min sedan`,
    activity: [
      { biz: "Tandläkarmottagning", city: "Stockholm", min: 2 },
      { biz: "Frisörsalong", city: "Göteborg", min: 6 },
      { biz: "Restaurang", city: "Malmö", min: 11 },
      { biz: "Bilhandlare", city: "Uppsala", min: 14 },
      { biz: "Gym", city: "Västerås", min: 19 },
      { biz: "Hotell", city: "Örebro", min: 24 },
      { biz: "Skönhetssalong", city: "Linköping", min: 29 },
      { biz: "Hantverksföretag", city: "Helsingborg", min: 33 },
    ],
    quotes: [
      { q: "Vi kämpade i åratal med Google-profilen. Tack vare RapidRemove och den vänliga servicen var den borttagen på en enda dag.", a: "Martin K.", r: "Mottagningsägare, Stockholm" },
      { q: "Äntligen sover jag gott igen. De tog hand om allt.", a: "Sara R.", r: "Restaurangägare, Malmö" },
      { q: "Snabbt, diskret, professionellt — och man betalar verkligen först efter resultat.", a: "Tobias V.", r: "VD, Göteborg" },
    ],
    expEyebrow: "Vill du ha det snabbare?",
    expTitle: "Expressborttagning",
    expDesc: "Ditt ärende hamnar först i kön — borttaget på 6–12 timmar i stället för ~24.",
    expGuarantee: "Klarar vi inte de 12 timmarna slopas expresstillägget automatiskt. Noll risk.",
    expSlots: (n) => `${n} expressplatser kvar idag`,
    expAdd: "Lägg till express", expOn: "Express aktiv",
    protEyebrow: "Rekommenderas — nästan alla behåller det",
    protH: "Skydd mot ny publicering",
    protSub: "Tredje part — ofta konkurrenter — kan när som helst lägga upp din profil igen på Google. Även Google återskapar profiler via webbplats- eller användardata. Med skydd tar vi bort den gratis igen, permanent.",
    tierMonthlyLabel: "Månadsvis", tierMonitorLabel: "Automatisk övervakning", tierLifetimeLabel: "Livstid", protMonitorName: "Automatisk övervakning", protMonthlyName: "Månadsskydd", protLifetimeName: "Livstidsskydd",
    tierMonthlyDesc: "Vi övervakar varje månad och tar bort nya publiceringar gratis.",
    tierMonitorDesc: "Daglig övervakning, omedelbar borttagning och månadsrapport. Maximal trygghet.",
    tierLifetimeDesc: "Betala en gång, slipp oroa dig — permanent skydd utan löpande kostnad.",
    tierMonitorBadge: "Populärast", tierLifetimeBadge: "Bäst värde", protPopularBadge: "Vald av 90 % av kunderna",
    lifetimeMath: "Billigare än 4 års månadsskydd — sedan betalar du aldrig igen.",
    monitorMath: "För dig som vill vara helt på den säkra sidan.",
    perMonthShort: "/ mån", onceShort: "engång", perMonthAffix: "/mån", perMonthPre: false, cancelAnytime: "Avsluta när som helst",
    keepProt: "9 av 10 kunder behåller skyddet",
    noProtLink: "Jag behöver inget skydd",
    noProtTitle: "Inget skydd valt",
    noProtBody: "Utan skydd tar vi inte bort en återpublicerad profil gratis. Tyvärr händer det ofta.",
    addProtBack: "Lägg till skydd ändå",
    sumExpress: "Expressborttagning (6–12 h)", sumAfter: "därefter",
    lastChanceTitle: "Sista chansen: lägg till express",
    lastChanceDesc: "Profil borttagen på 6–12 h i stället för ~24 — inget tillägg om vi missar de 12 h.",
    afterSuccess: "Allt betalas först efter resultat.",
    protStepLabel: "Skydd · Steg 5", subtotal: "Delsumma", mostChosen: "Mest vald", protNoneName: "Inget skydd", protNoneDesc: "Kan även väljas senare.", checkingH: "Kontrollerar profilen …", checkSteps: ["Profil hittad", "Omdömen analyserade", "Borttagning bekräftad"], protOffContinue: "Fortsätt utan skydd", delOk: "Profilen kan tas bort", expertCta: "Prata med Google-experterna",
    toProtect: "Fortsätt", toCheckout: "Fortsätt",
    totalAfter: "Totalt efter resultat",
    doneCrossH: "Ännu mer för ditt rykte?",
    doneCrossSub: "Valfritt, när som helst — våra tillägg för ditt rykte online.",
    xsOrmTitle: "Förbättra ryktet", xsOrmDesc: "Tryck ner negativa resultat i Google.", xsOrmPrice: "På förfrågan",
    xsPressTitle: "Avindexera pressartiklar", xsPressDesc: "Ta bort oönskade artiklar från sökresultaten.", xsPressPrice: "På förfrågan",
    asideBadges: ["GDPR-förenligt", "Servrar inom EU"],
  },
  da: {
    rating: "4,9", reviewsN: "260+ anmeldelser", trustpilot: "Trustpilot",
    counterBase: 1024, counterLabel: "profiler fjernet", successRate: "98 % succes",
    avgTime: "ø 24 t", liveNow: "aktive nu",
    activityPre: "Lige fjernet",
    ago: (m) => `for ${m} min. siden`,
    activity: [
      { biz: "Tandlægeklinik", city: "København", min: 2 },
      { biz: "Frisørsalon", city: "Aarhus", min: 6 },
      { biz: "Restaurant", city: "Odense", min: 11 },
      { biz: "Bilforhandler", city: "Aalborg", min: 14 },
      { biz: "Fitnesscenter", city: "Esbjerg", min: 19 },
      { biz: "Hotel", city: "Randers", min: 24 },
      { biz: "Skønhedsklinik", city: "Kolding", min: 29 },
      { biz: "Håndværksvirksomhed", city: "Vejle", min: 33 },
    ],
    quotes: [
      { q: "Vi kæmpede i årevis med Google-profilen. Takket være RapidRemove og den venlige service var den slettet på én enkelt dag.", a: "Martin K.", r: "Klinikejer, København" },
      { q: "Endelig sover jeg godt igen. De tog sig af det hele.", a: "Sara R.", r: "Restaurantejer, Odense" },
      { q: "Hurtigt, diskret, professionelt — og man betaler virkelig først efter resultat.", a: "Tobias V.", r: "Direktør, Aarhus" },
    ],
    expEyebrow: "Vil du have det hurtigere?",
    expTitle: "Ekspresfjernelse",
    expDesc: "Din sag ryger forrest i køen — fjernet på 6–12 timer i stedet for ~24.",
    expGuarantee: "Når vi ikke de 12 timer, bortfalder ekspresgebyret automatisk. Nul risiko.",
    expSlots: (n) => `${n} eksprespladser tilbage i dag`,
    expAdd: "Tilføj ekspres", expOn: "Ekspres aktiv",
    protEyebrow: "Anbefales — næsten alle beholder det",
    protH: "Beskyttelse mod ny oprettelse",
    protSub: "Tredjeparter — ofte konkurrenter — kan til enhver tid oprette din profil igen på Google. Selv Google genopretter profiler via websteds- eller brugerdata. Med beskyttelse fjerner vi den igen gratis, permanent.",
    tierMonthlyLabel: "Månedligt", tierMonitorLabel: "Automatisk overvågning", tierLifetimeLabel: "Livsvarig", protMonitorName: "Automatisk overvågning", protMonthlyName: "Månedlig beskyttelse", protLifetimeName: "Livsvarig beskyttelse",
    tierMonthlyDesc: "Vi overvåger månedligt og fjerner nye oprettelser gratis.",
    tierMonitorDesc: "Daglig overvågning, øjeblikkelig fjernelse og månedsrapport. Maksimal sikkerhed.",
    tierLifetimeDesc: "Betal én gang, og vær fri for bekymringer — permanent beskyttelse uden løbende udgifter.",
    tierMonitorBadge: "Mest valgte", tierLifetimeBadge: "Bedste værdi", protPopularBadge: "Valgt af 90 % af kunderne",
    lifetimeMath: "Billigere end 4 års månedsbeskyttelse — derefter betaler du aldrig igen.",
    monitorMath: "For dig, der vil være helt på den sikre side.",
    perMonthShort: "/ md.", onceShort: "engang", perMonthAffix: "/md.", perMonthPre: false, cancelAnytime: "Opsig når som helst",
    keepProt: "9 ud af 10 kunder beholder beskyttelsen",
    noProtLink: "Jeg har ikke brug for beskyttelse",
    noProtTitle: "Ingen beskyttelse valgt",
    noProtBody: "Uden beskyttelse fjerner vi ikke en genoprettet profil gratis. Det sker desværre ofte.",
    addProtBack: "Tilføj beskyttelse alligevel",
    sumExpress: "Ekspresfjernelse (6–12 t)", sumAfter: "derefter",
    lastChanceTitle: "Sidste chance: tilføj ekspres",
    lastChanceDesc: "Profil fjernet på 6–12 t i stedet for ~24 — intet gebyr, hvis vi ikke når de 12 t.",
    afterSuccess: "Alt forfalder først efter resultat.",
    protStepLabel: "Beskyttelse · Trin 5", subtotal: "Subtotal", mostChosen: "Mest valgt", protNoneName: "Ingen beskyttelse", protNoneDesc: "Kan også vælges senere.", checkingH: "Tjekker profilen …", checkSteps: ["Profil fundet", "Anmeldelser analyseret", "Fjernelse bekræftet"], protOffContinue: "Fortsæt uden beskyttelse", delOk: "Profilen kan fjernes", expertCta: "Tal med Google-eksperterne",
    toProtect: "Videre", toCheckout: "Videre",
    totalAfter: "I alt efter resultat",
    doneCrossH: "Endnu mere for dit omdømme?",
    doneCrossSub: "Valgfrit, når som helst — vores tillæg til dit online omdømme.",
    xsOrmTitle: "Forbedr omdømmet", xsOrmDesc: "Skub negative resultater ned i Google.", xsOrmPrice: "På forespørgsel",
    xsPressTitle: "Afindeksér presseartikler", xsPressDesc: "Fjern uønskede artikler fra søgeresultaterne.", xsPressPrice: "På forespørgsel",
    asideBadges: ["GDPR-overholdelse", "Servere i EU"],
  },
  no: {
    rating: "4,9", reviewsN: "260+ anmeldelser", trustpilot: "Trustpilot",
    counterBase: 1024, counterLabel: "profiler fjernet", successRate: "98 % suksess",
    avgTime: "ø 24 t", liveNow: "aktive nå",
    activityPre: "Nettopp fjernet",
    ago: (m) => `for ${m} min siden`,
    activity: [
      { biz: "Tannlegekontor", city: "Oslo", min: 2 },
      { biz: "Frisørsalong", city: "Bergen", min: 6 },
      { biz: "Restaurant", city: "Trondheim", min: 11 },
      { biz: "Bilforhandler", city: "Stavanger", min: 14 },
      { biz: "Treningssenter", city: "Drammen", min: 19 },
      { biz: "Hotell", city: "Fredrikstad", min: 24 },
      { biz: "Skjønnhetssalong", city: "Kristiansand", min: 29 },
      { biz: "Håndverksbedrift", city: "Tromsø", min: 33 },
    ],
    quotes: [
      { q: "Vi kjempet i årevis med Google-profilen. Takket være RapidRemove og den vennlige servicen var den slettet på én enkelt dag.", a: "Martin K.", r: "Klinikkeier, Oslo" },
      { q: "Endelig sover jeg godt igjen. De tok seg av alt.", a: "Sara R.", r: "Restauranteier, Trondheim" },
      { q: "Raskt, diskré, profesjonelt — og du betaler virkelig først etter resultat.", a: "Tobias V.", r: "Daglig leder, Bergen" },
    ],
    expEyebrow: "Vil du ha det raskere?",
    expTitle: "Ekspressfjerning",
    expDesc: "Saken din havner først i køen — fjernet på 6–12 timer i stedet for ~24.",
    expGuarantee: "Når vi ikke de 12 timene, bortfaller ekspresstillegget automatisk. Null risiko.",
    expSlots: (n) => `${n} ekspressplasser igjen i dag`,
    expAdd: "Legg til ekspress", expOn: "Ekspress aktiv",
    protEyebrow: "Anbefalt — nesten alle beholder det",
    protH: "Beskyttelse mot ny oppføring",
    protSub: "Tredjeparter — ofte konkurrenter — kan når som helst legge ut profilen din på Google igjen. Selv Google gjenoppretter profiler via nettsteds- eller brukerdata. Med beskyttelse fjerner vi den gratis igjen, permanent.",
    tierMonthlyLabel: "Månedlig", tierMonitorLabel: "Automatisk overvåking", tierLifetimeLabel: "Livsvarig", protMonitorName: "Automatisk overvåking", protMonthlyName: "Månedlig beskyttelse", protLifetimeName: "Livsvarig beskyttelse",
    tierMonthlyDesc: "Vi overvåker månedlig og fjerner nye oppføringer gratis.",
    tierMonitorDesc: "Daglig overvåking, umiddelbar fjerning og månedsrapport. Maksimal trygghet.",
    tierLifetimeDesc: "Betal én gang, slipp å bekymre deg — permanent beskyttelse uten løpende kostnad.",
    tierMonitorBadge: "Mest valgt", tierLifetimeBadge: "Best verdi", protPopularBadge: "Valgt av 90 % av kundene",
    lifetimeMath: "Billigere enn 4 års månedsbeskyttelse — deretter betaler du aldri igjen.",
    monitorMath: "For deg som vil være helt på den sikre siden.",
    perMonthShort: "/ mnd", onceShort: "engang", perMonthAffix: "/mnd", perMonthPre: false, cancelAnytime: "Avslutt når som helst",
    keepProt: "9 av 10 kunder beholder beskyttelsen",
    noProtLink: "Jeg trenger ikke beskyttelse",
    noProtTitle: "Ingen beskyttelse valgt",
    noProtBody: "Uten beskyttelse fjerner vi ikke en ny oppføring gratis. Dessverre skjer det ofte.",
    addProtBack: "Legg til beskyttelse likevel",
    sumExpress: "Ekspressfjerning (6–12 t)", sumAfter: "deretter",
    lastChanceTitle: "Siste sjanse: legg til ekspress",
    lastChanceDesc: "Profil fjernet på 6–12 t i stedet for ~24 — ingen tillegg hvis vi ikke når de 12 t.",
    afterSuccess: "Alt forfaller først etter resultat.",
    protStepLabel: "Beskyttelse · Trinn 5", subtotal: "Delsum", mostChosen: "Mest valgt", protNoneName: "Ingen beskyttelse", protNoneDesc: "Kan også velges senere.", checkingH: "Sjekker profilen …", checkSteps: ["Profil funnet", "Omtaler analysert", "Fjerning bekreftet"], protOffContinue: "Fortsett uten beskyttelse", delOk: "Profilen kan fjernes", expertCta: "Snakk med Google-ekspertene",
    toProtect: "Videre", toCheckout: "Videre",
    totalAfter: "Totalt etter resultat",
    doneCrossH: "Enda mer for omdømmet ditt?",
    doneCrossSub: "Valgfritt, når som helst — våre tillegg for omdømmet ditt på nett.",
    xsOrmTitle: "Forbedre omdømmet", xsOrmDesc: "Skyv negative resultater ned i Google.", xsOrmPrice: "På forespørsel",
    xsPressTitle: "Avindekser presseartikler", xsPressDesc: "Fjern uønskede artikler fra søkeresultatene.", xsPressPrice: "På forespørsel",
    asideBadges: ["GDPR-samsvar", "Servere i EU"],
  },
};
function convFor(code) { return { ...CONV.en, ...(CONV[code] || {}) }; }

/* Optionale Frage „Warum löschen?" (Danke-Seite nach der Bestellung) — fließt nur aggregiert
   in den Datenreport ein. Schlüssel: closed · bad_reviews · wrong · moved · other. */
/* Abbruch-Frage (09.11.2026): „Was hält Sie gerade ab?" – einmal pro Sitzung in Leistung/Schutz/Kasse. */
const EXIT_KEYS = ["price", "info", "trust", "justprice", "later", "other_need", "other"];
const EXIT_COPY = {
  de: { h: "Kurze Frage: Was hält Sie gerade ab?", sub: "Ein Klick hilft uns, besser zu werden.", o: { price: "Zu teuer", info: "Ich brauche mehr Infos", trust: "Unsicher, ob das seriös ist", justprice: "Wollte nur den Preis wissen", later: "Muss das erst intern besprechen", other_need: "Ich brauche eigentlich etwas anderes", other: "Sonstiges" }, ph: "Was fehlt Ihnen? (optional)", send: "Senden", skip: "Überspringen", thx: "Danke für Ihre Antwort!", tip: { price: "Gut zu wissen: Sie zahlen erst nach erfolgreicher Löschung – heute fällig: 0 €.", trust: "Verständlich. Wir sind ein österreichisches Unternehmen (Simple Solution. OG, Hallein) und seit 2017 auf Google-Profile spezialisiert – fragen Sie uns gern direkt.", info: "Fragen Sie uns einfach – wir antworten meist in wenigen Minuten.", later: "Kein Problem – Ihre Auswahl bleibt gespeichert, Sie können jederzeit hier weitermachen." }, tipX: "Fragen? Max & Matthias antworten meist in wenigen Minuten.", chat: "Mit Experten chatten", stay: "Zurück zur Bestellung", leave: "Trotzdem verlassen" },
  en: { h: "Quick question: what's holding you back?", sub: "One tap helps us improve.", o: { price: "Too expensive", info: "I need more information", trust: "Not sure if this is legitimate", justprice: "Just wanted to see the price", later: "I need to discuss it internally first", other_need: "I actually need something else", other: "Something else" }, ph: "What's missing? (optional)", send: "Send", skip: "Skip", thx: "Thanks for your answer!", tip: { price: "Good to know: you only pay after a successful removal – due today: $0.", trust: "Understandable. We're an Austrian company (Simple Solution. OG) specialised in Google profiles since 2017 – feel free to ask us directly.", info: "Just ask us – we usually reply within minutes.", later: "No problem – your selection is saved and you can continue here anytime." }, tipX: "Questions? Max & Matthias usually reply within minutes.", chat: "Chat with an expert", stay: "Back to my order", leave: "Leave anyway" },
  es: { h: "Una pregunta rápida: ¿qué le frena?", sub: "Un clic nos ayuda a mejorar.", o: { price: "Demasiado caro", info: "Necesito más información", trust: "No estoy seguro de que sea serio", justprice: "Solo quería ver el precio", later: "Tengo que consultarlo internamente", other_need: "En realidad necesito otra cosa", other: "Otro motivo" }, ph: "¿Qué le falta? (opcional)", send: "Enviar", skip: "Omitir", thx: "¡Gracias por su respuesta!", tip: { price: "Bueno saberlo: solo paga tras la eliminación – hoy: 0 €.", trust: "Comprensible. Somos una empresa austriaca (Simple Solution. OG) especializada en perfiles de Google desde 2017 – pregúntenos directamente.", info: "Pregúntenos – solemos responder en minutos.", later: "Sin problema: su selección queda guardada y puede continuar cuando quiera." }, tipX: "¿Preguntas? Max y Matthias suelen responder en minutos.", chat: "Chatear con un experto", stay: "Volver al pedido", leave: "Salir de todos modos" },
  fr: { h: "Petite question : qu'est-ce qui vous retient ?", sub: "Un clic nous aide à nous améliorer.", o: { price: "Trop cher", info: "J'ai besoin de plus d'informations", trust: "Je ne suis pas sûr que ce soit sérieux", justprice: "Je voulais juste voir le prix", later: "Je dois d'abord en parler en interne", other_need: "J'ai besoin d'autre chose", other: "Autre" }, ph: "Que vous manque-t-il ? (facultatif)", send: "Envoyer", skip: "Passer", thx: "Merci pour votre réponse !", tip: { price: "Bon à savoir : vous ne payez qu'après la suppression – aujourd'hui : 0 €.", trust: "Compréhensible. Nous sommes une entreprise autrichienne (Simple Solution. OG) spécialisée dans les fiches Google depuis 2017 – posez-nous vos questions.", info: "Demandez-nous – nous répondons en général en quelques minutes.", later: "Aucun problème : votre sélection est enregistrée, vous pouvez reprendre à tout moment." }, tipX: "Des questions ? Max et Matthias répondent en quelques minutes.", chat: "Discuter avec un expert", stay: "Retour à la commande", leave: "Quitter quand même" },
  it: { h: "Una domanda veloce: cosa la frena?", sub: "Un clic ci aiuta a migliorare.", o: { price: "Troppo caro", info: "Mi servono più informazioni", trust: "Non sono sicuro che sia serio", justprice: "Volevo solo vedere il prezzo", later: "Devo prima parlarne internamente", other_need: "In realtà mi serve altro", other: "Altro" }, ph: "Cosa le manca? (facoltativo)", send: "Invia", skip: "Salta", thx: "Grazie per la risposta!", tip: { price: "Buono a sapersi: paga solo dopo la rimozione – oggi: 0 €.", trust: "Comprensibile. Siamo un'azienda austriaca (Simple Solution. OG) specializzata in profili Google dal 2017 – ci chieda pure.", info: "Ci chieda pure – di solito rispondiamo in pochi minuti.", later: "Nessun problema: la selezione resta salvata, può continuare quando vuole." }, tipX: "Domande? Max e Matthias rispondono di solito in pochi minuti.", chat: "Chatta con un esperto", stay: "Torna all'ordine", leave: "Esci comunque" },
  nl: { h: "Korte vraag: wat houdt u tegen?", sub: "Eén klik helpt ons beter te worden.", o: { price: "Te duur", info: "Ik heb meer informatie nodig", trust: "Niet zeker of dit betrouwbaar is", justprice: "Wilde alleen de prijs weten", later: "Moet het eerst intern bespreken", other_need: "Ik heb eigenlijk iets anders nodig", other: "Anders" }, ph: "Wat mist u? (optioneel)", send: "Versturen", skip: "Overslaan", thx: "Bedankt voor uw antwoord!", tip: { price: "Goed om te weten: u betaalt pas na een geslaagde verwijdering – vandaag: € 0.", trust: "Begrijpelijk. Wij zijn een Oostenrijks bedrijf (Simple Solution. OG), sinds 2017 gespecialiseerd in Google-profielen – vraag het ons gerust.", info: "Vraag het ons – we antwoorden meestal binnen enkele minuten.", later: "Geen probleem: uw keuze blijft bewaard, u kunt hier altijd verder." }, tipX: "Vragen? Max en Matthias antwoorden meestal binnen enkele minuten.", chat: "Chat met een expert", stay: "Terug naar bestelling", leave: "Toch verlaten" },
  pt: { h: "Pergunta rápida: o que o impede?", sub: "Um clique ajuda-nos a melhorar.", o: { price: "Demasiado caro", info: "Preciso de mais informações", trust: "Não sei se é sério", justprice: "Só queria ver o preço", later: "Tenho de discutir internamente primeiro", other_need: "Na verdade preciso de outra coisa", other: "Outro motivo" }, ph: "O que lhe falta? (opcional)", send: "Enviar", skip: "Saltar", thx: "Obrigado pela resposta!", tip: { price: "Bom saber: só paga após a remoção – hoje: 0 €.", trust: "Compreensível. Somos uma empresa austríaca (Simple Solution. OG) especializada em perfis Google desde 2017 – pergunte-nos diretamente.", info: "Pergunte-nos – respondemos normalmente em minutos.", later: "Sem problema: a sua seleção fica guardada e pode continuar quando quiser." }, tipX: "Dúvidas? Max e Matthias respondem normalmente em minutos.", chat: "Falar com um especialista", stay: "Voltar à encomenda", leave: "Sair mesmo assim" },
  ja: { h: "ひとつだけ質問させてください:何が気になっていますか?", sub: "ワンタップでサービス改善に役立ちます。", o: { price: "高すぎる", info: "もっと情報が必要", trust: "信頼できるか不安", justprice: "料金を見たかっただけ", later: "社内で相談が必要", other_need: "実は別のものが必要", other: "その他" }, ph: "足りない点は?(任意)", send: "送信", skip: "スキップ", thx: "ご回答ありがとうございます!", tip: { price: "お支払いは削除完了後のみ。本日のお支払い:$0。", trust: "ごもっともです。当社はオーストリアの企業(Simple Solution. OG)で、2017年からGoogleプロフィールを専門にしています。お気軽にご質問ください。", info: "お気軽にご質問ください。通常数分で返信します。", later: "問題ありません。選択内容は保存され、いつでも再開できます。" }, tipX: "ご質問は?MaxとMatthiasが通常数分で返信します。", chat: "専門家とチャット", stay: "注文に戻る", leave: "このまま離れる" },
  sv: { h: "Snabb fråga: vad håller dig tillbaka?", sub: "Ett klick hjälper oss att bli bättre.", o: { price: "För dyrt", info: "Jag behöver mer information", trust: "Osäker på om det är seriöst", justprice: "Ville bara se priset", later: "Måste diskutera det internt först", other_need: "Jag behöver egentligen något annat", other: "Annat" }, ph: "Vad saknas? (valfritt)", send: "Skicka", skip: "Hoppa över", thx: "Tack för ditt svar!", tip: { price: "Bra att veta: du betalar först efter lyckad borttagning – idag: 0 €.", trust: "Förståeligt. Vi är ett österrikiskt företag (Simple Solution. OG) specialiserat på Google-profiler sedan 2017 – fråga oss gärna.", info: "Fråga oss – vi svarar oftast inom några minuter.", later: "Inga problem – ditt val sparas och du kan fortsätta här när som helst." }, tipX: "Frågor? Max och Matthias svarar oftast inom några minuter.", chat: "Chatta med en expert", stay: "Tillbaka till beställningen", leave: "Lämna ändå" },
  da: { h: "Hurtigt spørgsmål: hvad holder dig tilbage?", sub: "Ét klik hjælper os med at blive bedre.", o: { price: "For dyrt", info: "Jeg har brug for mere information", trust: "Usikker på, om det er seriøst", justprice: "Ville bare se prisen", later: "Skal først drøfte det internt", other_need: "Jeg har egentlig brug for noget andet", other: "Andet" }, ph: "Hvad mangler du? (valgfrit)", send: "Send", skip: "Spring over", thx: "Tak for dit svar!", tip: { price: "Godt at vide: du betaler først efter vellykket sletning – i dag: 0 €.", trust: "Forståeligt. Vi er en østrigsk virksomhed (Simple Solution. OG), specialiseret i Google-profiler siden 2017 – spørg os gerne.", info: "Spørg os – vi svarer typisk inden for få minutter.", later: "Intet problem – dit valg gemmes, og du kan fortsætte her når som helst." }, tipX: "Spørgsmål? Max og Matthias svarer typisk inden for få minutter.", chat: "Chat med en ekspert", stay: "Tilbage til bestillingen", leave: "Forlad alligevel" },
  no: { h: "Raskt spørsmål: hva holder deg tilbake?", sub: "Ett klikk hjelper oss å bli bedre.", o: { price: "For dyrt", info: "Jeg trenger mer informasjon", trust: "Usikker på om det er seriøst", justprice: "Ville bare se prisen", later: "Må diskutere det internt først", other_need: "Jeg trenger egentlig noe annet", other: "Annet" }, ph: "Hva mangler? (valgfritt)", send: "Send", skip: "Hopp over", thx: "Takk for svaret!", tip: { price: "Greit å vite: du betaler først etter vellykket sletting – i dag: 0 €.", trust: "Forståelig. Vi er et østerriksk selskap (Simple Solution. OG), spesialisert på Google-profiler siden 2017 – spør oss gjerne.", info: "Spør oss – vi svarer vanligvis innen få minutter.", later: "Ikke noe problem – valget ditt lagres, og du kan fortsette her når som helst." }, tipX: "Spørsmål? Max og Matthias svarer vanligvis innen få minutter.", chat: "Chat med en ekspert", stay: "Tilbake til bestillingen", leave: "Forlat likevel" },
};

const WZ_REASON = {
  de: { thx: "Danke!", q: "Warum soll das Profil weg?", opt: "optional", o: { closed: "Firma geschlossen", bad_reviews: "Unfaire Bewertungen", wrong: "Falsches/doppeltes Profil", moved: "Umzug/Inhaberwechsel", other: "Anderes" } },
  en: { thx: "Thanks!", q: "Why should the profile go?", opt: "optional", o: { closed: "Business closed", bad_reviews: "Unfair reviews", wrong: "Wrong/duplicate profile", moved: "Moved/new owner", other: "Other" } },
  es: { thx: "¡Gracias!", q: "¿Por qué quieres eliminar el perfil?", opt: "opcional", o: { closed: "Negocio cerrado", bad_reviews: "Reseñas injustas", wrong: "Perfil erróneo/duplicado", moved: "Mudanza/nuevo dueño", other: "Otro" } },
  fr: { thx: "Merci !", q: "Pourquoi supprimer la fiche ?", opt: "facultatif", o: { closed: "Entreprise fermée", bad_reviews: "Avis injustes", wrong: "Fiche erronée/en double", moved: "Déménagement/repreneur", other: "Autre" } },
  it: { thx: "Grazie!", q: "Perché vuoi rimuovere il profilo?", opt: "facoltativo", o: { closed: "Attività chiusa", bad_reviews: "Recensioni ingiuste", wrong: "Profilo errato/doppio", moved: "Trasloco/nuovo titolare", other: "Altro" } },
  nl: { thx: "Bedankt!", q: "Waarom moet het profiel weg?", opt: "optioneel", o: { closed: "Bedrijf gesloten", bad_reviews: "Oneerlijke reviews", wrong: "Fout/dubbel profiel", moved: "Verhuisd/nieuwe eigenaar", other: "Anders" } },
  pt: { thx: "Obrigado!", q: "Porque quer remover o perfil?", opt: "opcional", o: { closed: "Empresa fechada", bad_reviews: "Avaliações injustas", wrong: "Perfil errado/duplicado", moved: "Mudança/novo dono", other: "Outro" } },
  ja: { thx: "ありがとうございます！", q: "削除したい理由は？", opt: "任意", o: { closed: "閉業した", bad_reviews: "不当な口コミ", wrong: "誤り・重複のプロフィール", moved: "移転・オーナー変更", other: "その他" } },
  sv: { thx: "Tack!", q: "Varför ska profilen bort?", opt: "valfritt", o: { closed: "Företaget stängt", bad_reviews: "Orättvisa omdömen", wrong: "Fel/dubbel profil", moved: "Flytt/ny ägare", other: "Annat" } },
  da: { thx: "Tak!", q: "Hvorfor skal profilen væk?", opt: "valgfrit", o: { closed: "Virksomhed lukket", bad_reviews: "Urimelige anmeldelser", wrong: "Forkert/dobbelt profil", moved: "Flytning/ny ejer", other: "Andet" } },
  no: { thx: "Takk!", q: "Hvorfor skal profilen bort?", opt: "valgfritt", o: { closed: "Bedriften er stengt", bad_reviews: "Urettferdige omtaler", wrong: "Feil/dobbel profil", moved: "Flytting/ny eier", other: "Annet" } },
};

/* Danke-Seite: „Wie haben Sie von uns erfahren?" (optional, 1 Klick, 18.12.2026). Ergänzt das technische
   Tracking – v. a. für KI-App-Nutzer (ChatGPT-App schickt keinen Referrer → sonst „Direkt"). Werte fix, s. ops SELF_SOURCES. */
const WZ_HEARD = {
  de: { q: "Wie haben Sie von uns erfahren?", opt: "optional", thx: "Danke!", o: { google: "Google", ai: "ChatGPT / KI", referral: "Empfehlung", social: "Social Media", other: "Sonstiges" } },
  en: { q: "How did you hear about us?", opt: "optional", thx: "Thanks!", o: { google: "Google", ai: "ChatGPT / AI", referral: "Recommendation", social: "Social media", other: "Other" } },
  es: { q: "¿Cómo nos conociste?", opt: "opcional", thx: "¡Gracias!", o: { google: "Google", ai: "ChatGPT / IA", referral: "Recomendación", social: "Redes sociales", other: "Otro" } },
  fr: { q: "Comment nous avez-vous connus ?", opt: "facultatif", thx: "Merci !", o: { google: "Google", ai: "ChatGPT / IA", referral: "Recommandation", social: "Réseaux sociaux", other: "Autre" } },
  it: { q: "Come ci hai conosciuto?", opt: "facoltativo", thx: "Grazie!", o: { google: "Google", ai: "ChatGPT / IA", referral: "Passaparola", social: "Social media", other: "Altro" } },
  nl: { q: "Hoe heeft u ons gevonden?", opt: "optioneel", thx: "Bedankt!", o: { google: "Google", ai: "ChatGPT / AI", referral: "Aanbeveling", social: "Social media", other: "Anders" } },
  pt: { q: "Como nos conheceu?", opt: "opcional", thx: "Obrigado!", o: { google: "Google", ai: "ChatGPT / IA", referral: "Recomendação", social: "Redes sociais", other: "Outro" } },
  ja: { q: "当社を何で知りましたか？", opt: "任意", thx: "ありがとうございます！", o: { google: "Google", ai: "ChatGPT / AI", referral: "紹介", social: "SNS", other: "その他" } },
  sv: { q: "Hur hittade du oss?", opt: "valfritt", thx: "Tack!", o: { google: "Google", ai: "ChatGPT / AI", referral: "Rekommendation", social: "Sociala medier", other: "Annat" } },
  da: { q: "Hvordan hørte du om os?", opt: "valgfrit", thx: "Tak!", o: { google: "Google", ai: "ChatGPT / AI", referral: "Anbefaling", social: "Sociale medier", other: "Andet" } },
  no: { q: "Hvordan fant du oss?", opt: "valgfritt", thx: "Takk!", o: { google: "Google", ai: "ChatGPT / AI", referral: "Anbefaling", social: "Sosiale medier", other: "Annet" } },
};

/* ---- plausible profile candidates from a typed business name (demo fallback only) ---- */
function makeCandidates(rawName, lang) {
  const name = (rawName || "").trim() || (lang === "de" ? "Ihr Unternehmen" : "Your Business");
  const base = name.replace(/,.*$/, "").trim();
  const dePool = [
    { street: "Hauptstraße 24", city: "10178 Berlin", cat: lang === "de" ? "Dienstleister" : "Service" },
    { street: "Bahnhofstraße 8", city: "80335 München", cat: lang === "de" ? "Geschäft" : "Shop" },
    { street: "Ringstraße 5", city: "1010 Wien", cat: lang === "de" ? "Filiale" : "Branch" },
  ];
  return [
    { id: "p1", name: base, cat: dePool[0].cat, rating: "2,4", reviews: 47, addr: `${dePool[0].street}, ${dePool[0].city}`, primary: true },
    { id: "p2", name: `${base} – Zweigstelle`, cat: dePool[1].cat, rating: "3,1", reviews: 12, addr: `${dePool[1].street}, ${dePool[1].city}` },
    { id: "p3", name: `${base} GmbH`, cat: dePool[2].cat, rating: "4,0", reviews: 8, addr: `${dePool[2].street}, ${dePool[2].city}` },
  ];
}

/* ---- Step indicator (Fortschrittsbalken aus dem Bestellprozess-Redesign 10/2026) ----
   „Schritt N von 7" + Zeitangabe, 7 Balken (erledigt schwarz, aktuell orange, offen grau),
   Labels darunter (mobil ausgeblendet). Erledigte Schritte bleiben anklickbar (Zurückspringen). */
const BP_FONT = "https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&display=swap";
function Stepper({ step, onNav, labels, eta, stepOf, wide, full }) {
  React.useEffect(() => {
    if (!document.querySelector(`link[href="${BP_FONT}"]`)) {
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = BP_FONT; document.head.appendChild(l);
    }
  }, []);
  const total = labels.length;
  const allDone = step >= total - 1;
  const [b, r] = stepOf(Math.min(step + 1, total), total);
  const navProps = (i) => {
    if (!onNav || i >= step || allDone) return {};
    return {
      role: "button", tabIndex: 0, "aria-label": labels[i], onClick: () => onNav(i),
      onKeyDown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onNav(i); } },
    };
  };
  const cls = (i, on, cur) => (allDone || i < step ? on : i === step ? cur : "") + (onNav && i < step && !allDone ? " bp-nav" : "");
  return (
    <div className={"bp-progress-wrap" + (full ? " full" : "")}>
      <div className={"bp-prog" + (wide ? " wide" : "") + (full ? " full" : "")}>
        <div className="row"><span><b>{b}</b>{r}</span><span>{eta}</span></div>
        <div className="bp-bars" style={{ gridTemplateColumns: `repeat(${total},1fr)` }}>{labels.map((l, i) => <i key={i} className={cls(i, "on", "cur")} {...navProps(i)} />)}</div>
        <div className="bp-labels" style={{ gridTemplateColumns: `repeat(${total},1fr)` }}>{labels.map((l, i) => <span key={i} className={allDone ? (i === total - 1 ? "cur" : "on") : cls(i, "on", "cur")} {...navProps(i)}>{l}</span>)}</div>
      </div>
    </div>
  );
}

/* ---- rating assessment (3 modes: möglich / empfohlen / dringend empfohlen) ---- */
const ASSESS = {
  de: { urgent: "Löschung dringend empfohlen", recommend: "Löschung empfohlen", possible: "Löschung möglich" },
  en: { urgent: "Removal strongly recommended", recommend: "Removal recommended", possible: "Removal possible" },
  es: { urgent: "Eliminación muy recomendable", recommend: "Eliminación recomendada", possible: "Eliminación posible" },
  fr: { urgent: "Suppression fortement recommandée", recommend: "Suppression recommandée", possible: "Suppression possible" },
  it: { urgent: "Rimozione fortemente consigliata", recommend: "Rimozione consigliata", possible: "Rimozione possibile" },
  nl: { urgent: "Verwijdering sterk aanbevolen", recommend: "Verwijdering aanbevolen", possible: "Verwijdering mogelijk" },
  pt: { urgent: "Remoção fortemente recomendada", recommend: "Remoção recomendada", possible: "Remoção possível" },
  ja: { urgent: "削除を強く推奨", recommend: "削除を推奨", possible: "削除が可能" },
  sv: { urgent: "Borttagning starkt rekommenderad", recommend: "Borttagning rekommenderas", possible: "Borttagning möjlig" },
  da: { urgent: "Fjernelse stærkt anbefalet", recommend: "Fjernelse anbefales", possible: "Fjernelse mulig" },
  no: { urgent: "Fjerning sterkt anbefalt", recommend: "Fjerning anbefales", possible: "Fjerning mulig" },
};
/* ---- protection nudge copy ---- */
const PROT_NUDGE = {
  de: { keep: "Ja, Schutz behalten", remove: "Schutz trotzdem entfernen" },
  en: { keep: "Yes, keep protection", remove: "Remove protection anyway" },
  es: { keep: "Sí, mantener la protección", remove: "Quitar la protección igualmente" },
  fr: { keep: "Oui, garder la protection", remove: "Retirer quand même la protection" },
  it: { keep: "Sì, mantieni la protezione", remove: "Rimuovi comunque la protezione" },
  nl: { keep: "Ja, bescherming houden", remove: "Bescherming toch verwijderen" },
  pt: { keep: "Sim, manter a proteção", remove: "Remover a proteção mesmo assim" },
  ja: { keep: "はい、保護を継続", remove: "それでも保護を外す" },
  sv: { keep: "Ja, behåll skyddet", remove: "Ta bort skyddet ändå" },
  da: { keep: "Ja, behold beskyttelsen", remove: "Fjern beskyttelsen alligevel" },
  no: { keep: "Ja, behold beskyttelsen", remove: "Fjern beskyttelsen likevel" },
};
/* ---- „Mehrere Profile löschen?" – Karte unter den Treffern öffnet eine Helpdesk-Mail ---- */
const MULTI_PROFILE = {
  de: { t: "Mehrere Profile löschen?", d: "Schreiben Sie uns – wir entfernen alle auf einmal." },
  en: { t: "Delete multiple profiles?", d: "Write to us — we'll remove them all at once." },
  es: { t: "¿Eliminar varios perfiles?", d: "Escríbanos: los eliminamos todos a la vez." },
  fr: { t: "Supprimer plusieurs profils ?", d: "Écrivez-nous — nous les supprimons tous." },
  it: { t: "Eliminare più profili?", d: "Scrivici: li rimuoviamo tutti insieme." },
  nl: { t: "Meerdere profielen verwijderen?", d: "Mail ons — we verwijderen ze allemaal." },
  pt: { t: "Excluir vários perfis?", d: "Escreva-nos — removemos todos de uma vez." },
  ja: { t: "複数のプロフィールを削除しますか？", d: "ご連絡ください ― すべて一度に削除します。" },
  sv: { t: "Ta bort flera profiler?", d: "Skriv till oss – vi tar bort alla på en gång." },
  da: { t: "Slet flere profiler?", d: "Skriv til os – vi fjerner dem alle på én gang." },
  no: { t: "Slette flere profiler?", d: "Skriv til oss – vi fjerner alle på én gang." },
};
/* „Profil ist nicht in der Liste" — Fallback-Kachel + Text auf Schritt 3 (unklar identifiziert). */
const NOT_IN_LIST = {
  de: { tile: "Profil ist nicht in der Liste?", h: "Ihr Profil wurde nicht eindeutig identifiziert", sub: "Sie können optional einen Google-Maps-Link einfügen oder jetzt fortfahren – wir identifizieren Ihr Profil dann automatisch.", linkLabel: "Genauen Google-Maps-Link einfügen (optional)", checkBtn: "Profil prüfen", contBtn: "Mit diesem Profil fortfahren" },
  en: { tile: "Profile not in the list?", h: "Your profile wasn't uniquely identified", sub: "You can optionally paste a Google Maps link, or continue now — we'll identify your profile automatically.", linkLabel: "Paste the exact Google Maps link (optional)", checkBtn: "Check profile", contBtn: "Continue with this profile" },
  es: { tile: "El perfil no está en la lista", h: "Tu perfil no se identificó con exactitud", sub: "Puedes pegar opcionalmente un enlace de Google Maps o continuar ahora; identificaremos tu perfil automáticamente.", linkLabel: "Pega el enlace exacto de Google Maps (opcional)", checkBtn: "Comprobar perfil", contBtn: "Continuar con este perfil" },
  fr: { tile: "Le profil n'est pas dans la liste", h: "Votre fiche n'a pas été identifiée précisément", sub: "Vous pouvez éventuellement coller un lien Google Maps ou continuer maintenant — nous identifierons votre fiche automatiquement.", linkLabel: "Collez le lien Google Maps exact (facultatif)", checkBtn: "Vérifier la fiche", contBtn: "Continuer avec cette fiche" },
  it: { tile: "Il profilo non è nell'elenco", h: "Il tuo profilo non è stato identificato con certezza", sub: "Puoi facoltativamente incollare un link di Google Maps o continuare ora: identificheremo il tuo profilo automaticamente.", linkLabel: "Incolla il link esatto di Google Maps (facoltativo)", checkBtn: "Verifica profilo", contBtn: "Continua con questo profilo" },
  nl: { tile: "Profiel staat niet in de lijst", h: "Uw profiel is niet eenduidig geïdentificeerd", sub: "U kunt optioneel een Google Maps-link plakken of nu doorgaan — we identificeren uw profiel dan automatisch.", linkLabel: "Plak de exacte Google Maps-link (optioneel)", checkBtn: "Profiel controleren", contBtn: "Doorgaan met dit profiel" },
  pt: { tile: "O perfil não está na lista", h: "O seu perfil não foi identificado de forma inequívoca", sub: "Pode opcionalmente colar um link do Google Maps ou continuar agora — identificamos o seu perfil automaticamente.", linkLabel: "Cole o link exato do Google Maps (opcional)", checkBtn: "Verificar perfil", contBtn: "Continuar com este perfil" },
  ja: { tile: "プロフィールが一覧にありません", h: "プロフィールを一意に特定できませんでした", sub: "任意でGoogleマップのリンクを貼り付けるか、このまま進めてください。プロフィールは自動で特定します。", linkLabel: "正確なGoogleマップのリンクを貼り付け（任意）", checkBtn: "プロフィールを確認", contBtn: "このプロフィールで続行" },
  sv: { tile: "Profilen finns inte i listan", h: "Din profil kunde inte identifieras entydigt", sub: "Du kan valfritt klistra in en Google Maps-länk eller fortsätta nu – vi identifierar din profil automatiskt.", linkLabel: "Klistra in exakt Google Maps-länk (valfritt)", checkBtn: "Kontrollera profil", contBtn: "Fortsätt med denna profil" },
  da: { tile: "Profilen er ikke på listen", h: "Din profil blev ikke entydigt identificeret", sub: "Du kan valgfrit indsætte et Google Maps-link eller fortsætte nu – vi identificerer din profil automatisk.", linkLabel: "Indsæt det præcise Google Maps-link (valgfrit)", checkBtn: "Tjek profil", contBtn: "Fortsæt med denne profil" },
  no: { tile: "Profilen er ikke i listen", h: "Profilen din ble ikke entydig identifisert", sub: "Du kan eventuelt lime inn en Google Maps-lenke eller fortsette nå – vi identifiserer profilen din automatisk.", linkLabel: "Lim inn den nøyaktige Google Maps-lenken (valgfritt)", checkBtn: "Sjekk profil", contBtn: "Fortsett med denne profilen" },
};
// Erkennt echte Google-Maps-Links (Place, maps.google, App-/Kurz-Links).
function isGMapsLink(u) {
  const s = (u || "").trim().toLowerCase();
  if (!/^https?:\/\//.test(s)) return false;
  return /(google\.[a-z.]+\/maps|maps\.google\.|maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/)/.test(s);
}
// Öffnet den Tidio-Live-Chat (robust, falls Tidio noch lädt).
function openTidioChat(e) {
  if (e && e.preventDefault) e.preventDefault();
  if (typeof window === "undefined") return;
  trackContact("chat");
  if (window.__rrSiteChat) { window.dispatchEvent(new Event("rr-chat-open")); return; }
  window.__rrTidioAllowed = true;
  const run = () => { try { if (!window.tidioChatApi) return; if (window.tidioChatApi.show) window.tidioChatApi.show(); window.tidioChatApi.open(); } catch (err) {} };
  if (window.tidioChatApi) { run(); return; }
  const onReady = () => { run(); document.removeEventListener("tidioChat-ready", onReady); };
  document.addEventListener("tidioChat-ready", onReady);
}
/* Benanntes Event in die GTM-Datenschicht schieben. No-op auf dem Server; vor dem
   Consent geladenen GTM liegen die Events in window.dataLayer und werden verarbeitet,
   sobald GTM (nach Einwilligung) lädt. */
function gtmPush(event, data) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...(data || {}) });
}
// Telefon (nur DACH) + E-Mail als zusätzliche Kontaktwege.
function ContactLine({ lang }) {
  return (
    <div className="wz-contact">
      {lang === "de" && <a className="wc-ic" href="tel:08000900001" aria-label="Anruf 0800 09 00 00 1" title="0800 09 00 00 1" onClick={() => trackContact("phone")}><Icon.phone size={18} /></a>}
      <a className="wc-ic" href="mailto:helpdesk@rapid-remove.com" aria-label="E-Mail" title="helpdesk@rapid-remove.com"><Icon.mail size={18} /></a>
    </div>
  );
}
/* Kontakt-Box im Checkout (höchste Absprungrate): Gesichter + alle direkten Kanäle. */
const CHECKOUT_HELP = {
  de: { title: "Fragen vor dem Abschluss?", sub: "Wir sind für Sie da und antworten in Minuten.", chat: "Live-Chat", email: "E-Mail", phone: "Anrufen" },
  en: { title: "Questions before you finish?", sub: "We're right here for you — usually a reply within minutes.", chat: "Live chat", email: "Email", phone: "Call us" },
  es: { title: "¿Dudas antes de terminar?", sub: "Estamos aquí para ayudarte: normalmente respondemos en minutos.", chat: "Chat en vivo", email: "Correo", phone: "Llamar" },
  fr: { title: "Une question avant de finaliser ?", sub: "Nous sommes là pour vous — réponse en quelques minutes en général.", chat: "Chat en direct", email: "E-mail", phone: "Appeler" },
  it: { title: "Domande prima di concludere?", sub: "Siamo qui per te — di solito rispondiamo in pochi minuti.", chat: "Chat dal vivo", email: "E-mail", phone: "Chiama" },
  nl: { title: "Vragen voordat u afrondt?", sub: "We staan direct voor u klaar — meestal antwoord binnen enkele minuten.", chat: "Livechat", email: "E-mail", phone: "Bellen" },
  pt: { title: "Dúvidas antes de finalizar?", sub: "Estamos aqui para si — normalmente respondemos em minutos.", chat: "Chat ao vivo", email: "E-mail", phone: "Ligar" },
  ja: { title: "ご購入前にご質問は？", sub: "すぐに対応します — たいてい数分で返信します。", chat: "ライブチャット", email: "メール", phone: "電話" },
  sv: { title: "Frågor innan du slutför?", sub: "Vi finns här för dig — oftast svar inom några minuter.", chat: "Livechatt", email: "E-post", phone: "Ring oss" },
  da: { title: "Spørgsmål inden du afslutter?", sub: "Vi er klar til at hjælpe — som regel svar inden for få minutter.", chat: "Livechat", email: "E-mail", phone: "Ring" },
  no: { title: "Spørsmål før du fullfører?", sub: "Vi er her for deg — vanligvis svar i løpet av minutter.", chat: "Live-chat", email: "E-post", phone: "Ring" },
};
function CheckoutHelp({ lang }) {
  const tx = CHECKOUT_HELP[lang] || CHECKOUT_HELP.en;
  const isDe = lang === "de";
  const phoneHref = isDe ? "tel:08000900001" : "tel:+4362459305300";
  const phoneTitle = isDe ? "0800 09 00 00 1" : "+43 6245 9305300";
  return (
    <div className="co-help">
      <div className="co-help-head">
        <span className="we-avas">
          <img src={asset("/assets/maximilian-hoelzl.jpg")} alt="Maximilian" width={44} height={44} loading="lazy" decoding="async" />
          <img src={asset("/assets/matthias-lang.webp")} alt="Matthias" width={44} height={44} loading="lazy" decoding="async" />
        </span>
        <div className="co-help-tx">
          <strong>{tx.title}</strong>
          <span>{tx.sub}</span>
        </div>
      </div>
      <div className="co-help-grid">
        <button type="button" className="co-ch" onClick={openTidioChat}><Icon.message size={17} /> {tx.chat}</button>
        <a className="co-ch wa" href="https://wa.me/43624593053000" target="_blank" rel="noopener noreferrer" onClick={() => trackContact("whatsapp")}><Icon.whatsapp size={17} /> WhatsApp</a>
        <a className="co-ch" href="mailto:helpdesk@rapid-remove.com"><Icon.mail size={17} /> {tx.email}</a>
        <a className="co-ch" href={phoneHref} title={phoneTitle} onClick={() => trackContact("phone")}><Icon.phone size={17} /> {tx.phone}</a>
      </div>
    </div>
  );
}
// Liest den Profilnamen aus einem vollständigen Google-Maps-Link (…/maps/place/Name/…).
function extractMapsName(url) {
  try {
    const m = (url || "").match(/\/maps\/place\/([^/@?]+)/);
    if (m && m[1]) return decodeURIComponent(m[1].replace(/\+/g, " ")).trim();
  } catch (e) {}
  return "";
}
/* ---- kleine Wizard-Labels, die früher nur DE/EN waren ---- */
const WZ_MISC = {
  de: { now: "Jetzt", afterSuccess: "nach Erfolg", continueTyped: "So fortfahren – auch wenn nicht gelistet", notMine: "Nicht Ihr Profil?", schutz: "Schutz", schutzClaim: "Kostenlose Entfernung, wenn das Profil wiederauftaucht.", ueberw: "Überwachung", ueberwTxt: "Wir überwachen täglich, ob das Profil wieder auftaucht.", inklusive: "Inklusive", expressTile: "Express (6–12 Std.)", toProtect: "Weiter zum Schutz", finish: "Abschließen", ptCancelPill: "Monatlich kündbar", ptMonthlyNote: "Kostenlose, erneute Entfernung bei Bedarf", ptMonitorNote: "Automatische Entfernung ohne Ihr Zutun", ptLifetimeNote: "Einmal zahlen, für immer Schutz mit Überwachung" },
  en: { now: "Now", afterSuccess: "after success", continueTyped: "Continue with this — even if not listed", notMine: "Not your profile?", schutz: "Protection", schutzClaim: "Free removal if the profile reappears.", ueberw: "Monitoring", ueberwTxt: "We check daily whether the profile reappears.", inklusive: "Included", expressTile: "Express (6–12 h)", toProtect: "Continue to protection", finish: "Finish", ptCancelPill: "Cancel anytime", ptMonthlyNote: "Free re-removal whenever needed", ptMonitorNote: "Automatic removal without you lifting a finger", ptLifetimeNote: "Pay once, protection forever with monitoring" },
  es: { now: "Ahora", afterSuccess: "tras el éxito", continueTyped: "Continuar así, aunque no aparezca", notMine: "¿No es tu perfil?", schutz: "Protección", schutzClaim: "Eliminación gratuita si el perfil reaparece.", ueberw: "Monitorización", ueberwTxt: "Comprobamos a diario si el perfil reaparece.", inklusive: "Incluido", expressTile: "Exprés (6–12 h)", toProtect: "Continuar a la protección", finish: "Finalizar", ptCancelPill: "Cancelable cada mes", ptMonthlyNote: "Eliminación gratuita de nuevo cuando lo necesites", ptMonitorNote: "Eliminación automática sin que tengas que hacer nada", ptLifetimeNote: "Paga una vez, protección para siempre con monitorización" },
  fr: { now: "Maintenant", afterSuccess: "après le succès", continueTyped: "Continuer ainsi, même si non répertorié", notMine: "Ce n'est pas votre fiche ?", schutz: "Protection", schutzClaim: "Suppression gratuite si la fiche réapparaît.", ueberw: "Surveillance", ueberwTxt: "Nous vérifions chaque jour si la fiche réapparaît.", inklusive: "Inclus", expressTile: "Express (6–12 h)", toProtect: "Continuer vers la protection", finish: "Finaliser", ptCancelPill: "Résiliable chaque mois", ptMonthlyNote: "Nouvelle suppression gratuite si besoin", ptMonitorNote: "Suppression automatique sans aucune action de votre part", ptLifetimeNote: "Payez une fois, protection à vie avec surveillance" },
  it: { now: "Ora", afterSuccess: "dopo il successo", continueTyped: "Continua così, anche se non elencato", notMine: "Non è il tuo profilo?", schutz: "Protezione", schutzClaim: "Rimozione gratuita se il profilo riappare.", ueberw: "Monitoraggio", ueberwTxt: "Controlliamo ogni giorno se il profilo riappare.", inklusive: "Incluso", expressTile: "Express (6–12 h)", toProtect: "Vai alla protezione", finish: "Completa", ptCancelPill: "Disdici ogni mese", ptMonthlyNote: "Nuova rimozione gratuita all'occorrenza", ptMonitorNote: "Rimozione automatica senza alcun intervento da parte tua", ptLifetimeNote: "Paghi una volta, protezione per sempre con monitoraggio" },
  nl: { now: "Nu", afterSuccess: "na succes", continueTyped: "Zo doorgaan – ook als niet vermeld", notMine: "Niet uw profiel?", schutz: "Bescherming", schutzClaim: "Gratis verwijdering als het profiel weer opduikt.", ueberw: "Monitoring", ueberwTxt: "We controleren dagelijks of het profiel weer opduikt.", inklusive: "Inbegrepen", expressTile: "Spoed (6–12 u)", toProtect: "Verder naar bescherming", finish: "Afronden", ptCancelPill: "Maandelijks opzegbaar", ptMonthlyNote: "Gratis opnieuw verwijderen wanneer nodig", ptMonitorNote: "Automatische verwijdering zonder dat u iets hoeft te doen", ptLifetimeNote: "Eenmalig betalen, voor altijd bescherming met monitoring" },
  pt: { now: "Agora", afterSuccess: "após o sucesso", continueTyped: "Continuar assim, mesmo se não listado", notMine: "Não é o seu perfil?", schutz: "Proteção", schutzClaim: "Remoção gratuita se o perfil reaparecer.", ueberw: "Monitorização", ueberwTxt: "Verificamos diariamente se o perfil reaparece.", inklusive: "Incluído", expressTile: "Expresso (6–12 h)", toProtect: "Continuar para a proteção", finish: "Finalizar", ptCancelPill: "Cancelável mensalmente", ptMonthlyNote: "Nova remoção gratuita quando necessário", ptMonitorNote: "Remoção automática sem qualquer ação da sua parte", ptLifetimeNote: "Pague uma vez, proteção para sempre com monitorização" },
  ja: { now: "現在", afterSuccess: "成功後", continueTyped: "リストになくても続行", notMine: "あなたのプロフィールではありませんか？", schutz: "保護", schutzClaim: "プロフィールが再表示されたら無料で削除します。", ueberw: "モニタリング", ueberwTxt: "プロフィールが再表示されないか毎日監視します。", inklusive: "込み", expressTile: "エクスプレス（6〜12時間）", toProtect: "保護へ進む", finish: "完了", ptCancelPill: "毎月解約可能", ptMonthlyNote: "必要なときに無料で再削除", ptMonitorNote: "あなたの手間なしで自動削除", ptLifetimeNote: "一度の支払いで、モニタリング付きの永久保護" },
  sv: { now: "Nu", afterSuccess: "efter framgång", continueTyped: "Fortsätt ändå – även om den inte är listad", notMine: "Inte din profil?", schutz: "Skydd", schutzClaim: "Gratis borttagning om profilen dyker upp igen.", ueberw: "Övervakning", ueberwTxt: "Vi kontrollerar dagligen om profilen dyker upp igen.", inklusive: "Ingår", expressTile: "Express (6–12 h)", toProtect: "Vidare till skydd", finish: "Slutför", ptCancelPill: "Sägs upp månadsvis", ptMonthlyNote: "Gratis ny borttagning vid behov", ptMonitorNote: "Automatisk borttagning utan att du behöver göra något", ptLifetimeNote: "Betala en gång, skydd för alltid med övervakning" },
  da: { now: "Nu", afterSuccess: "efter succes", continueTyped: "Fortsæt alligevel – også hvis ikke anført", notMine: "Ikke din profil?", schutz: "Beskyttelse", schutzClaim: "Gratis fjernelse, hvis profilen dukker op igen.", ueberw: "Overvågning", ueberwTxt: "Vi tjekker dagligt, om profilen dukker op igen.", inklusive: "Inkluderet", expressTile: "Ekspres (6–12 t)", toProtect: "Videre til beskyttelse", finish: "Afslut", ptCancelPill: "Opsigeligt månedligt", ptMonthlyNote: "Gratis ny fjernelse efter behov", ptMonitorNote: "Automatisk fjernelse uden at du gør noget", ptLifetimeNote: "Betal én gang, beskyttelse for altid med overvågning" },
  no: { now: "Nå", afterSuccess: "etter suksess", continueTyped: "Fortsett likevel – også om ikke oppført", notMine: "Ikke profilen din?", schutz: "Beskyttelse", schutzClaim: "Gratis fjerning hvis profilen dukker opp igjen.", ueberw: "Overvåking", ueberwTxt: "Vi sjekker daglig om profilen dukker opp igjen.", inklusive: "Inkludert", expressTile: "Ekspress (6–12 t)", toProtect: "Videre til beskyttelse", finish: "Fullfør", ptCancelPill: "Kan sies opp månedlig", ptMonthlyNote: "Gratis ny fjerning ved behov", ptMonitorNote: "Automatisk fjerning uten at du gjør noe", ptLifetimeNote: "Betal én gang, beskyttelse for alltid med overvåking" },
};

function ratingAssessment(ratingStr, lang) {
  const m = ASSESS[lang] || ASSESS.en;
  // Immer „Löschung möglich" (grün) – kein Gelb/Rot mehr anzeigen.
  return { label: m.possible, tone: "ok" };
}

/* ---- Profile card ---- */
function ProfileCard({ c, selected, onClick, selectable = true, cta = false, reviewsLabel, assessOk = false }) {
  const { lang } = useLang();
  const a = c.rating != null ? ratingAssessment(c.rating, lang) : null;
  return (
    <div className={"profile-card reveal-in" + (selected ? " sel" : "")} onClick={(selectable || cta) ? onClick : undefined} style={(!selectable && !cta) ? { cursor: "default" } : null} role={cta ? "button" : undefined} tabIndex={cta ? 0 : undefined} onKeyDown={cta ? (e) => { if ((e.key === "Enter" || e.key === " ") && onClick) { e.preventDefault(); onClick(); } } : undefined}>
      <div className="profile-thumb"><Icon.building /></div>
      <div className="profile-main">
        <div className="pn">{c.name}</div>
        {c.cat && <div className="pcat">{c.cat}</div>}
        {c.rating != null && (
          <React.Fragment>
            <div className="profile-rating">
              <span className="stars sm" style={{ color: "var(--primary)" }}>{[0,1,2,3,4].map(i => <Icon.star key={i} size={14} />)}</span>
              <span className="rv">{c.rating}</span>
              <span className="rc">· {c.reviews} {reviewsLabel}</span>
            </div>
            <div className={"rate-assess " + (assessOk ? "ok" : a.tone)}>{(assessOk || a.tone === "ok") ? <Icon.checkCircle /> : <Icon.alert />} {a.label}</div>
          </React.Fragment>
        )}
        {c.addr && <div className="profile-addr"><Icon.mapPin /> {c.addr}</div>}
      </div>
      {selectable && <div className="profile-radio"><Icon.check /></div>}
      {!selectable && cta && <span className="nm-go"><Icon.arrowRight size={18} /></span>}
    </div>
  );
}

/* ===================== SOCIAL-PROOF PRIMITIVES ===================== */
function LiveCounter({ base, label, sub }) {
  const [n, setN] = React.useState(base);
  React.useEffect(() => {
    let raf, start;
    const from = Math.max(0, base - 180);
    const dur = 1100;
    const tick = (ts) => {
      if (!start) start = ts;
      const p = Math.min(1, (ts - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(from + (base - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const iv = setInterval(() => setN((x) => x + 1), 7000 + Math.random() * 4000);
    return () => { cancelAnimationFrame(raf); clearInterval(iv); };
  }, [base]);
  return (
    <div className="live-counter">
      <span className="lc-num">{n.toLocaleString("de-DE")}</span>
      <span className="lc-label">{label}</span>
      {sub && <span className="lc-sub">{sub}</span>}
    </div>
  );
}

function TrustBar() {
  const { t } = useLang();
  const conv = convFor(t.code);
  return (
    <div className="wz-trustbar">
      <div className="wzt-inner">
        <div className="wzt-item wzt-stars">
          <span className="wzt-rate">{conv.rating}</span>
          <span className="stars sm">{[0,1,2,3,4].map(i => <Icon.star key={i} size={15} />)}</span>
          <span className="wzt-muted">{conv.trustpilot} · {conv.reviewsN}</span>
        </div>
        <div className="wzt-sep"></div>
        <div className="wzt-item"><Icon.checkCircle size={16} /> <b>{(1024).toLocaleString("de-DE")}+</b> <span className="wzt-muted">{conv.counterLabel}</span></div>
        <div className="wzt-sep d-hide"></div>
        <div className="wzt-item d-hide"><Icon.shieldCheck size={16} /> <b>{conv.successRate}</b></div>
        <div className="wzt-sep d-hide"></div>
        <div className="wzt-item d-hide"><Icon.clock size={16} /> <span className="wzt-muted">{conv.avgTime}</span></div>
      </div>
    </div>
  );
}

function ActivityToast() {
  const { t } = useLang();
  const conv = convFor(t.code);
  const [i, setI] = React.useState(0);
  const [show, setShow] = React.useState(false);
  const [dismissed, setDismissed] = React.useState(false);
  React.useEffect(() => {
    if (dismissed) return;
    let alive = true;
    const cycle = () => { if (!alive) return; setShow(true); setTimeout(() => { if (alive) setShow(false); }, 5200); };
    const first = setTimeout(cycle, 2600);
    const iv = setInterval(() => { setI((x) => (x + 1) % conv.activity.length); cycle(); }, 9000);
    return () => { alive = false; clearTimeout(first); clearInterval(iv); };
  }, [dismissed, conv.activity.length]);
  if (dismissed) return null;
  const a = conv.activity[i];
  return (
    <div className={"act-toast" + (show ? " in" : "")}>
      <div className="at-ic"><Icon.checkCircle size={20} /></div>
      <div className="at-body">
        <div className="at-top">{conv.activityPre} · <b>{a.biz}</b></div>
        <div className="at-sub">{a.city} · {conv.ago(a.min)}</div>
      </div>
      <button className="at-x" onClick={() => setDismissed(true)} aria-label="schließen"><Icon.x size={14} /></button>
    </div>
  );
}

function Testimonial({ q, tp }) {
  return (
    <div className="testi">
      <div className="testi-stars">{[0,1,2,3,4].map(i => <Icon.star key={i} size={14} />)}</div>
      <p className="testi-q">„{q.q}"</p>
      <div className="testi-a"><span className="ta-av">{q.a.charAt(0)}</span><span><b>{q.a}</b><small>{q.r}</small></span></div>
      {tp && (
        <span className="testi-tp">
          <span className="tp-sq" style={{ "--tpsq": "16px" }}><Icon.star /></span>
          <span className="testi-tp-tx">{tp}</span>
        </span>
      )}
    </div>
  );
}

/* Vanilla-JS-Ingestion-Animation (aus dem Design): erklärt, wie ein gelöschtes
   Profil wieder zurückkommt. Wird in Schritt 5 gezeigt, wenn der Schutz aus ist. */
function IngestionAnim({ lang }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (ref.current) return mountIngestionAnim(ref.current, { lang: lang === "de" ? "de" : "en" });
  }, [lang]);
  return <div ref={ref} className="pt-ingest" />;
}

/* „Profil wird geprüft" — kurze Schein-Prüfung zwischen Schritt 2 und 3 (CSS-Stagger). */
function CheckingAnim({ conv }) {
  return (
    <div className="prof-check">
      <div className="pc-orb"><span className="pc-ring"></span><Icon.search size={26} /></div>
      <h1 className="wz-h" style={{ fontSize: 23, textAlign: "center", margin: 0 }}>{conv.checkingH}</h1>
      <ul className="pc-list">
        {(conv.checkSteps || []).map((s, i) => (
          <li className="pc-item" style={{ animationDelay: (0.45 + i * 0.6) + "s" }} key={i}>
            <span className="pc-chk"><Icon.check size={13} /></span> {s}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Konfetti-Burst (reines CSS) als Overlay beim Erfolg auf Schritt 3. */
function Confetti() {
  const bits = React.useMemo(() => {
    const cols = ["#ff8000", "#16a34a", "#2b7fff", "#fbbc04", "#e23b3b", "#9b5de5"];
    return Array.from({ length: 80 }, (_, i) => ({
      left: Math.random() * 100, delay: Math.random() * 0.35, dur: 2.2 + Math.random() * 1.4,
      bg: cols[i % cols.length], w: 6 + Math.random() * 7, h: 9 + Math.random() * 7,
    }));
  }, []);
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <span key={i} className="confetti-bit" style={{ left: b.left + "%", width: b.w, height: b.h, background: b.bg, animationDelay: b.delay + "s", animationDuration: b.dur + "s" }} />
      ))}
    </div>
  );
}

/* Suchanimation (Redesign 10/2026): Radar + drei Status-Zeilen (je 800 ms) + Skeleton-Karte. */
function BpSearchAnim({ title, sub, steps }) {
  const [k, setK] = React.useState(0);
  React.useEffect(() => {
    const ids = steps.map((_, i) => setTimeout(() => setK(i + 1), (i + 1) * 800));
    return () => ids.forEach(clearTimeout);
  }, [steps.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="bpr-srch">
      <div className="bpr-radar"><span /><span /><span /><div className="core"><LMapPin /></div></div>
      <h1 className="bpr-h1">{title}</h1>
      <p className="bpr-sub">{sub}</p>
      <div className="bpr-steps">
        {steps.map((t, i) => <div key={i} className={"bpr-st" + (i < k ? " done" : i === k ? " act" : "")}><span className="ic"><LCheck /></span>{t}</div>)}
      </div>
      <div className="bpr-skel"><i className="a" /><div className="l"><i style={{ width: "62%", height: 16 }} /><i style={{ width: "38%", height: 12 }} /><i style={{ width: "50%", height: 12 }} /></div></div>
    </div>
  );
}

/* „So kann Ihr Profil zurückkommen": 3 Stationen, die nacheinander aufleuchten (Schutz-Schritt, ohne Schutz). */
function BprReturnFlow({ title, nodes }) {
  const [s, setS] = React.useState(0);
  React.useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const iv = setInterval(() => setS((x) => (x + 1) % 3), 1800);
    return () => clearInterval(iv);
  }, []);
  const I = [LPhone, LDb, LMapPin];
  return (
    <div className="bpr-ex">
      <div className="eh"><span><LRotate />{title}</span><div className="bpr-dots">{[0, 1, 2].map((i) => <i key={i} className={i === s ? "on" : ""} />)}</div></div>
      <div className="bpr-flow">
        {nodes.map((n, i) => {
          const Ic = I[i];
          return (
            <React.Fragment key={i}>
              <div className={"bpr-nd" + (i === 2 ? " last" : "") + (i === s ? " on" : "")}><div className="c"><Ic /></div><span>{n}</span></div>
              {i < 2 ? <div className={"bpr-ln" + (i < s ? " on" : "")}><i /></div> : null}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

/* Ladeanimation „Bewertungen werden geladen" (Schritt 5A): Zähler + Balken + Skeleton-Zeilen.
   Läuft mind. ~2,6 s; erst wenn die Daten da sind (done) läuft er auf 100 % und ruft onFinish. */
function BprReviewsLoader({ done, actual, estimate, onFinish, title, sub, found }) {
  const [p, setP] = React.useState(0);
  const [rows, setRows] = React.useState(0);
  const st = React.useRef({ t0: 0, fin: false });
  const doneRef = React.useRef(done); doneRef.current = done;
  const finRef = React.useRef(onFinish); finRef.current = onFinish;
  React.useEffect(() => {
    st.current.t0 = performance.now();
    const rt = [0, 1, 2, 3].map((i) => setTimeout(() => setRows(i + 1), 250 + i * 380));
    const D = 2600;
    const iv = setInterval(() => {
      const s = st.current; if (s.fin) return;
      const el = performance.now() - s.t0;
      const x = Math.min(1, el / D), e = 1 - Math.pow(1 - x, 2);
      if (!doneRef.current) { setP(Math.min(e, 0.92)); return; }
      if (x < 1) { setP(e); return; }
      setP(1); s.fin = true;
      setTimeout(() => finRef.current && finRef.current(), 350);
    }, 50);
    return () => { clearInterval(iv); rt.forEach(clearTimeout); };
  }, []);
  const N = done ? actual : estimate;
  const SKS = [1, 3, 1, 3], W1 = [34, 26, 42, 30], W2 = [92, 70, 84, 60], W3 = [56, 40, 64, 0];
  return (
    <div className="bpr-ld">
      <div className="bpr-ldi"><img src={asset("/assets/bestell/bewertungen.webp")} alt="" width={80} height={80} /></div>
      <h1 className="bpr-h1">{title}</h1>
      <p className="bpr-sub">{sub}</p>
      <div className="bpr-ctr"><b>{Math.round(p * N)}</b><span>{found}</span><em>{Math.round(p * 100)} %</em></div>
      <div className="bpr-lbar"><i style={{ width: p * 100 + "%" }} /></div>
      <div className="bpr-sk">
        {SKS.map((sv, k) => (
          <div key={k} className={"bpr-skr" + (k < rows ? " in" : "")}>
            <i className="c" />
            <div className="l">
              <div className="bpr-skh"><i style={{ width: W1[k] + "%", height: 14 }} /><span className="st">{[1, 2, 3, 4, 5].map((j) => <svg key={j} viewBox="0 0 24 24" className={j <= sv ? "f" : ""}><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>)}</span></div>
              <i style={{ width: W2[k] + "%", height: 11 }} />
              {W3[k] ? <i style={{ width: W3[k] + "%", height: 11 }} /> : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
function BprStars({ n = 5 }) {
  const k = Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
  return <span className="bpr-rst">{[0, 1, 2, 3, 4].map((i) => <LStar key={i} className={i < k ? "" : "e"} />)}</span>;
}

/* ============ WIZARD ROOT ============ */
/* ---- Router (erste Seite) + Presse-/Einzeltreffer-Flow (aus dem Design portiert).
   de + en ausformuliert; übrige Sprachen erben EN (wie im Design). ---- */
const ROUTER_COPY = {
  de: {
    routerEyebrow: "Kurz vorab", routerH: "Worum geht es?",
    routerSub: "Wählen Sie Ihren gewünschten Service aus.",
    tiles: [
      { id: "delete", ic: "trash", badge: "Meistgewählt", t: "Google-Unternehmensprofil löschen", d: "Ihr Unternehmensprofil samt aller Bewertungen dauerhaft entfernen." },
      { id: "press", ic: "fileText", t: "Negative Presse oder Suchergebnisse", d: "Ein Artikel oder Treffer in der Google-Suche, der verschwinden soll." },
      { id: "unsure", ic: "help", t: "Nicht sicher", d: "Zwei kurze Fragen — wir leiten Sie weiter." },
    ],
    qH: "Zwei kurze Fragen",
    q1: "Geht es um Ihr eigenes Google-Unternehmensprofil?",
    q1yes: "Ja, um mein Unternehmensprofil", q1no: "Nein, um etwas anderes im Netz",
    q2: "Handelt es sich um einen Presseartikel oder eine fremde Website?",
    q2yes: "Ja, Presse / fremde Website", q2no: "Nein, eher Bewertungen / mein Profil",
    pressIntakeH: "Negative Presse oder Suchergebnisse",
    pressIntakeSub: "Wir prüfen kostenlos, ob eine Auslistung in Frage kommt, und übernehmen die Antragstellung. Die rechtliche Einzelfallprüfung erfolgt durch unsere Partnerkanzlei.",
    pressUrl: "Link zum Artikel / Suchergebnis", pressAddUrl: "Weiteren Link hinzufügen", pressEmail: "Ihre E-Mail", pressDesc: "Worum geht es? (kurz)",
    pressBtn: "Kostenlose Prüfung anfragen",
    pressPriceH: "Zur Orientierung: 1.500 – 4.000 € pro Artikel",
    pressPriceSub: "Je nach Schwierigkeit des Falls — bei mehreren Artikeln sind Mengenpreise möglich. Diese Angabe dient nur Ihrer Einordnung vorab: Ein verbindliches Angebot erhalten Sie erst nach der kostenlosen Prüfung, Kosten entstehen nur bei Beauftragung.",
    pressAltQ: "Falls sich das Suchergebnis nicht entfernen lässt:",
    pressAltHint: "Nicht jeder Treffer kann gelöscht werden — z. B. wegen Pressefreiheit. Als Alternative können wir den Treffer mit positiven Inhalten von Seite 1 der Google-Suche verdrängen, sodass ihn kaum noch jemand sieht. Sollen wir Ihnen in dem Fall dazu ein Angebot machen?",
    pressAltReq: "Bitte beantworten Sie noch die Frage oben, dann können Sie die Prüfung anfragen.",
    pressAltYes: "Ja, Alternative anbieten", pressAltNo: "Nein, nur Entfernung",
    pressDoneH: "Anfrage erhalten — wir melden uns.", pressDoneSub: "Wir prüfen Ihren Fall kostenlos und melden uns mit einer ehrlichen Einschätzung. Keine Kosten, keine Verpflichtung.",
  },
  en: {
    routerEyebrow: "Quick start", routerH: "What's this about?",
    routerSub: "Choose your desired service.",
    tiles: [
      { id: "delete", ic: "trash", badge: "Most chosen", t: "Delete your Google business profile", d: "Permanently remove your business profile and all its reviews." },
      { id: "press", ic: "fileText", t: "Negative press or search results", d: "An article or result in Google search you want gone." },
      { id: "unsure", ic: "help", t: "Not sure", d: "Two quick questions — we'll route you." },
    ],
    qH: "Two quick questions",
    q1: "Is this about your own Google business profile?",
    q1yes: "Yes, my business profile", q1no: "No, something else online",
    q2: "Is it a press article or a third-party website?",
    q2yes: "Yes, press / third-party site", q2no: "No, more like reviews / my profile",
    pressIntakeH: "Negative press or search results",
    pressIntakeSub: "We check for free whether de-indexing is an option and handle the application. The legal case-by-case review is done by our partner law firm.",
    pressUrl: "Link to the article / result", pressAddUrl: "Add another link", pressEmail: "Your email", pressDesc: "What's it about? (briefly)",
    pressBtn: "Request a free assessment",
    pressPriceH: "For orientation: €1,500 – €4,000 per article",
    pressPriceSub: "Depending on the difficulty of the case — volume pricing is available for multiple articles. This range is only meant to help you decide upfront: you'll receive a binding quote only after the free assessment, and you pay nothing unless you engage us.",
    pressAltQ: "If the search result can't be removed:",
    pressAltHint: "Not every result can be removed — e.g. because of press freedom. As an alternative, we can push the result off page 1 of Google Search with positive content, so hardly anyone sees it anymore. Should we send you a quote for that if removal fails?",
    pressAltReq: "Please answer the question above first — then you can request the assessment.",
    pressAltYes: "Yes, offer the alternative", pressAltNo: "No, removal only",
    pressDoneH: "Request received — we'll be in touch.", pressDoneSub: "We assess your case for free and get back to you with an honest opinion. No cost, no obligation.",
  },
  es: {
    routerEyebrow: "Antes de empezar", routerH: "¿De qué se trata?",
    routerSub: "Elija el servicio que desea.",
    tiles: [
      { id: "delete", ic: "trash", badge: "Más elegido", t: "Eliminar tu perfil de empresa de Google", d: "Eliminar de forma permanente tu perfil de empresa y todas sus reseñas." },
      { id: "press", ic: "fileText", t: "Prensa negativa o resultados de búsqueda", d: "Un artículo o resultado en la búsqueda de Google que quiere que desaparezca." },
      { id: "unsure", ic: "help", t: "No estoy seguro", d: "Dos preguntas rápidas — le orientamos." },
    ],
    qH: "Dos preguntas rápidas",
    q1: "¿Se trata de su propio perfil de empresa de Google?",
    q1yes: "Sí, de mi perfil de empresa", q1no: "No, de otra cosa en internet",
    q2: "¿Se trata de un artículo de prensa o de un sitio web ajeno?",
    q2yes: "Sí, prensa / sitio ajeno", q2no: "No, más bien reseñas / mi perfil",
    pressIntakeH: "Prensa negativa o resultados de búsqueda",
    pressIntakeSub: "Comprobamos gratis si es posible la desindexación y nos encargamos de la solicitud. La revisión jurídica de cada caso la realiza nuestro despacho asociado.",
    pressUrl: "Enlace al artículo / resultado", pressAddUrl: "Añadir otro enlace", pressEmail: "Su correo electrónico", pressDesc: "¿De qué se trata? (brevemente)",
    pressBtn: "Solicitar una evaluación gratuita",
    pressPriceH: "Como orientación: 1.500 – 4.000 € por artículo",
    pressPriceSub: "Según la dificultad del caso — con varios artículos es posible un precio por volumen. Esta indicación solo sirve para su orientación previa: recibirá una oferta vinculante únicamente tras la evaluación gratuita y solo paga si nos contrata.",
    pressAltQ: "Si el resultado de búsqueda no se puede eliminar:",
    pressAltHint: "No todos los resultados se pueden eliminar — p. ej. por la libertad de prensa. Como alternativa, podemos desplazar el resultado de la página 1 de la búsqueda de Google con contenido positivo, de modo que casi nadie lo vea. ¿Quiere que le hagamos una oferta para ese caso?",
    pressAltReq: "Responda primero la pregunta de arriba, entonces podrá solicitar la evaluación.",
    pressAltYes: "Sí, ofrecer la alternativa", pressAltNo: "No, solo eliminación",
    pressDoneH: "Solicitud recibida — le contactaremos.", pressDoneSub: "Evaluamos su caso gratis y le respondemos con una opinión honesta. Sin coste, sin compromiso.",
  },
  fr: {
    routerEyebrow: "Pour commencer", routerH: "De quoi s'agit-il ?",
    routerSub: "Choisissez le service souhaité.",
    tiles: [
      { id: "delete", ic: "trash", badge: "Le plus choisi", t: "Supprimer votre fiche d'établissement Google", d: "Supprimer définitivement votre fiche d'établissement et tous ses avis." },
      { id: "press", ic: "fileText", t: "Presse négative ou résultats de recherche", d: "Un article ou un résultat dans la recherche Google que vous voulez voir disparaître." },
      { id: "unsure", ic: "help", t: "Je ne sais pas", d: "Deux questions rapides — nous vous orientons." },
    ],
    qH: "Deux questions rapides",
    q1: "S'agit-il de votre propre fiche d'établissement Google ?",
    q1yes: "Oui, ma fiche d'établissement", q1no: "Non, autre chose en ligne",
    q2: "S'agit-il d'un article de presse ou d'un site tiers ?",
    q2yes: "Oui, presse / site tiers", q2no: "Non, plutôt des avis / ma fiche",
    pressIntakeH: "Presse négative ou résultats de recherche",
    pressIntakeSub: "Nous vérifions gratuitement si un déréférencement est envisageable et nous nous chargeons de la demande. L'examen juridique au cas par cas est réalisé par notre cabinet partenaire.",
    pressUrl: "Lien vers l'article / le résultat", pressAddUrl: "Ajouter un autre lien", pressEmail: "Votre e-mail", pressDesc: "De quoi s'agit-il ? (brièvement)",
    pressBtn: "Demander une évaluation gratuite",
    pressPriceH: "À titre indicatif : 1 500 – 4 000 € par article",
    pressPriceSub: "Selon la difficulté du dossier — un tarif dégressif est possible pour plusieurs articles. Cette indication ne sert qu'à vous situer en amont : vous ne recevez une offre ferme qu'après l'évaluation gratuite et ne payez que si vous nous mandatez.",
    pressAltQ: "Si le résultat de recherche ne peut pas être supprimé :",
    pressAltHint: "Tous les résultats ne peuvent pas être supprimés — par exemple en raison de la liberté de la presse. En alternative, nous pouvons reléguer le résultat hors de la page 1 de Google avec du contenu positif, de sorte que presque personne ne le voie. Souhaitez-vous une offre pour cette solution si la suppression échoue ?",
    pressAltReq: "Veuillez d'abord répondre à la question ci-dessus, puis vous pourrez demander l'évaluation.",
    pressAltYes: "Oui, proposer l'alternative", pressAltNo: "Non, suppression uniquement",
    pressDoneH: "Demande reçue — nous vous recontactons.", pressDoneSub: "Nous évaluons votre cas gratuitement et revenons vers vous avec un avis honnête. Sans frais, sans engagement.",
  },
  it: {
    routerEyebrow: "Per iniziare", routerH: "Di cosa si tratta?",
    routerSub: "Scelga il servizio desiderato.",
    tiles: [
      { id: "delete", ic: "trash", badge: "Più scelto", t: "Eliminare il tuo profilo aziendale Google", d: "Rimuovere definitivamente il tuo profilo aziendale e tutte le sue recensioni." },
      { id: "press", ic: "fileText", t: "Stampa negativa o risultati di ricerca", d: "Un articolo o un risultato nella ricerca Google che vuole far sparire." },
      { id: "unsure", ic: "help", t: "Non sono sicuro", d: "Due brevi domande — la indirizziamo noi." },
    ],
    qH: "Due brevi domande",
    q1: "Si tratta del suo profilo aziendale Google?",
    q1yes: "Sì, il mio profilo aziendale", q1no: "No, qualcos'altro online",
    q2: "Si tratta di un articolo di stampa o di un sito di terzi?",
    q2yes: "Sì, stampa / sito di terzi", q2no: "No, piuttosto recensioni / il mio profilo",
    pressIntakeH: "Stampa negativa o risultati di ricerca",
    pressIntakeSub: "Verifichiamo gratuitamente se è possibile una deindicizzazione e ci occupiamo della richiesta. L'esame legale caso per caso è svolto dal nostro studio legale partner.",
    pressUrl: "Link all'articolo / risultato", pressAddUrl: "Aggiungi un altro link", pressEmail: "La sua e-mail", pressDesc: "Di cosa si tratta? (in breve)",
    pressBtn: "Richiedi una valutazione gratuita",
    pressPriceH: "Indicativamente: 1.500 – 4.000 € per articolo",
    pressPriceSub: "A seconda della difficoltà del caso — per più articoli sono possibili prezzi per volume. Questa indicazione serve solo a orientarla in anticipo: riceverà un'offerta vincolante solo dopo la valutazione gratuita e paga solo se ci incarica.",
    pressAltQ: "Se il risultato di ricerca non può essere rimosso:",
    pressAltHint: "Non tutti i risultati possono essere rimossi — ad es. per la libertà di stampa. In alternativa possiamo spostare il risultato fuori dalla pagina 1 di Google con contenuti positivi, così che quasi nessuno lo veda più. Vuole che le facciamo un'offerta in tal caso?",
    pressAltReq: "Risponda prima alla domanda qui sopra, poi potrà richiedere la valutazione.",
    pressAltYes: "Sì, proponete l'alternativa", pressAltNo: "No, solo rimozione",
    pressDoneH: "Richiesta ricevuta — la ricontatteremo.", pressDoneSub: "Valutiamo il suo caso gratuitamente e le rispondiamo con un parere onesto. Nessun costo, nessun obbligo.",
  },
  nl: {
    routerEyebrow: "Om te beginnen", routerH: "Waar gaat het om?",
    routerSub: "Kies de gewenste dienst.",
    tiles: [
      { id: "delete", ic: "trash", badge: "Meest gekozen", t: "Uw Google-bedrijfsprofiel verwijderen", d: "Uw bedrijfsprofiel en alle reviews definitief verwijderen." },
      { id: "press", ic: "fileText", t: "Negatieve pers of zoekresultaten", d: "Een artikel of resultaat in Google dat u wilt laten verdwijnen." },
      { id: "unsure", ic: "help", t: "Niet zeker", d: "Twee korte vragen — wij wijzen u de weg." },
    ],
    qH: "Twee korte vragen",
    q1: "Gaat het om uw eigen Google-bedrijfsprofiel?",
    q1yes: "Ja, om mijn bedrijfsprofiel", q1no: "Nee, om iets anders online",
    q2: "Gaat het om een persartikel of een externe website?",
    q2yes: "Ja, pers / externe site", q2no: "Nee, eerder reviews / mijn profiel",
    pressIntakeH: "Negatieve pers of zoekresultaten",
    pressIntakeSub: "Wij controleren gratis of de-indexering mogelijk is en verzorgen de aanvraag. De juridische beoordeling per geval gebeurt door ons partnerkantoor.",
    pressUrl: "Link naar het artikel / resultaat", pressAddUrl: "Nog een link toevoegen", pressEmail: "Uw e-mail", pressDesc: "Waar gaat het om? (kort)",
    pressBtn: "Gratis beoordeling aanvragen",
    pressPriceH: "Ter oriëntatie: 1.500 – 4.000 € per artikel",
    pressPriceSub: "Afhankelijk van de moeilijkheid van de zaak — bij meerdere artikelen is een staffelprijs mogelijk. Deze indicatie dient alleen ter oriëntatie vooraf: u ontvangt pas na de gratis beoordeling een bindende offerte en betaalt alleen bij opdracht.",
    pressAltQ: "Als het zoekresultaat niet verwijderd kan worden:",
    pressAltHint: "Niet elk resultaat kan worden verwijderd — bijv. vanwege persvrijheid. Als alternatief kunnen we het resultaat met positieve content van pagina 1 van Google verdringen, zodat bijna niemand het nog ziet. Zullen we u daarvoor een offerte sturen als verwijdering niet lukt?",
    pressAltReq: "Beantwoord eerst de vraag hierboven, dan kunt u de beoordeling aanvragen.",
    pressAltYes: "Ja, alternatief aanbieden", pressAltNo: "Nee, alleen verwijdering",
    pressDoneH: "Aanvraag ontvangen — we nemen contact op.", pressDoneSub: "We beoordelen uw zaak gratis en komen bij u terug met een eerlijk oordeel. Geen kosten, geen verplichting.",
  },
  pt: {
    routerEyebrow: "Para começar", routerH: "Do que se trata?",
    routerSub: "Escolha o serviço pretendido.",
    tiles: [
      { id: "delete", ic: "trash", badge: "Mais escolhido", t: "Eliminar o seu perfil de empresa do Google", d: "Remover de forma permanente o seu perfil de empresa e todas as suas avaliações." },
      { id: "press", ic: "fileText", t: "Imprensa negativa ou resultados de pesquisa", d: "Um artigo ou resultado na pesquisa do Google que quer ver desaparecer." },
      { id: "unsure", ic: "help", t: "Não tenho a certeza", d: "Duas perguntas rápidas — nós encaminhamos." },
    ],
    qH: "Duas perguntas rápidas",
    q1: "Trata-se do seu próprio perfil de empresa do Google?",
    q1yes: "Sim, do meu perfil de empresa", q1no: "Não, de outra coisa online",
    q2: "Trata-se de um artigo de imprensa ou de um site de terceiros?",
    q2yes: "Sim, imprensa / site de terceiros", q2no: "Não, antes avaliações / o meu perfil",
    pressIntakeH: "Imprensa negativa ou resultados de pesquisa",
    pressIntakeSub: "Verificamos gratuitamente se a desindexação é possível e tratamos do pedido. A análise jurídica caso a caso é feita pela nossa sociedade de advogados parceira.",
    pressUrl: "Link para o artigo / resultado", pressAddUrl: "Adicionar outro link", pressEmail: "O seu e-mail", pressDesc: "Do que se trata? (brevemente)",
    pressBtn: "Pedir uma avaliação gratuita",
    pressPriceH: "Como orientação: 1.500 – 4.000 € por artigo",
    pressPriceSub: "Consoante a dificuldade do caso — com vários artigos é possível um preço por volume. Esta indicação serve apenas para a sua orientação prévia: só recebe uma proposta vinculativa após a avaliação gratuita e só paga se nos contratar.",
    pressAltQ: "Se o resultado de pesquisa não puder ser removido:",
    pressAltHint: "Nem todos os resultados podem ser removidos — p. ex. devido à liberdade de imprensa. Em alternativa, podemos empurrar o resultado para fora da página 1 do Google com conteúdos positivos, de modo que quase ninguém o veja. Quer que lhe façamos uma proposta para esse caso?",
    pressAltReq: "Responda primeiro à pergunta acima e poderá então pedir a avaliação.",
    pressAltYes: "Sim, propor a alternativa", pressAltNo: "Não, apenas remoção",
    pressDoneH: "Pedido recebido — entraremos em contacto.", pressDoneSub: "Avaliamos o seu caso gratuitamente e respondemos com uma opinião honesta. Sem custos, sem compromisso.",
  },
  ja: {
    routerEyebrow: "はじめに", routerH: "どのようなご相談ですか？",
    routerSub: "ご希望のサービスをお選びください。",
    tiles: [
      { id: "delete", ic: "trash", badge: "最も選ばれています", t: "Googleビジネスプロフィールを削除", d: "あなたのビジネスプロフィールとすべての口コミを完全に削除します。" },
      { id: "press", ic: "fileText", t: "ネガティブな記事・検索結果", d: "Google検索に表示される、消したい記事や検索結果。" },
      { id: "unsure", ic: "help", t: "わからない", d: "簡単な2つの質問で、最適なサービスへご案内します。" },
    ],
    qH: "簡単な2つの質問",
    q1: "ご自身のGoogleビジネスプロフィールについてですか？",
    q1yes: "はい、自分のビジネスプロフィールです", q1no: "いいえ、ネット上の別のものです",
    q2: "報道記事や第三者のウェブサイトについてですか？",
    q2yes: "はい、報道・第三者サイトです", q2no: "いいえ、口コミ・自分のプロフィールです",
    pressIntakeH: "ネガティブな記事・検索結果",
    pressIntakeSub: "検索結果からの削除（デインデックス）が可能かどうかを無料で確認し、申請を代行します。個別案件の法的審査は提携法律事務所が行います。",
    pressUrl: "記事・検索結果へのリンク", pressAddUrl: "リンクを追加", pressEmail: "メールアドレス", pressDesc: "どのような内容ですか？（簡単に）",
    pressBtn: "無料診断を申し込む",
    pressPriceH: "目安：1記事あたり 1,500～4,000 €",
    pressPriceSub: "案件の難易度によります。複数の記事の場合はボリューム価格も可能です。この金額は事前の目安にすぎません。正式なお見積もりは無料診断の後にお渡しし、ご依頼いただいた場合のみ費用が発生します。",
    pressAltQ: "検索結果を削除できない場合：",
    pressAltHint: "すべての結果を削除できるわけではありません（例：報道の自由のため）。代替策として、ポジティブなコンテンツでその結果をGoogle検索1ページ目から押し下げ、ほとんど見られないようにできます。削除できない場合、その提案を差し上げましょうか？",
    pressAltReq: "先に上記の質問にお答えいただくと、診断を申し込めます。",
    pressAltYes: "はい、代替策も提案してほしい", pressAltNo: "いいえ、削除のみ",
    pressDoneH: "お申し込みを受け付けました — ご連絡します。", pressDoneSub: "あなたの案件を無料で診断し、率直な見解をお伝えします。費用も義務もありません。",
  },
  sv: {
    routerEyebrow: "Innan vi börjar", routerH: "Vad gäller det?",
    routerSub: "Välj den tjänst du vill ha.",
    tiles: [
      { id: "delete", ic: "trash", badge: "Mest vald", t: "Ta bort din Google-företagsprofil", d: "Ta bort din företagsprofil och alla dess recensioner permanent." },
      { id: "press", ic: "fileText", t: "Negativ press eller sökresultat", d: "En artikel eller ett resultat i Google-sökningen som du vill få bort." },
      { id: "unsure", ic: "help", t: "Osäker", d: "Två snabba frågor — vi vägleder dig." },
    ],
    qH: "Två snabba frågor",
    q1: "Gäller det din egen Google-företagsprofil?",
    q1yes: "Ja, min företagsprofil", q1no: "Nej, något annat på nätet",
    q2: "Rör det sig om en pressartikel eller en extern webbplats?",
    q2yes: "Ja, press / extern webbplats", q2no: "Nej, snarare recensioner / min profil",
    pressIntakeH: "Negativ press eller sökresultat",
    pressIntakeSub: "Vi kontrollerar kostnadsfritt om avindexering är möjlig och sköter ansökan. Den juridiska bedömningen från fall till fall görs av vår partnerbyrå.",
    pressUrl: "Länk till artikeln / resultatet", pressAddUrl: "Lägg till en länk till", pressEmail: "Din e-post", pressDesc: "Vad gäller det? (kort)",
    pressBtn: "Begär en kostnadsfri bedömning",
    pressPriceH: "Som riktlinje: 1 500 – 4 000 € per artikel",
    pressPriceSub: "Beroende på ärendets svårighetsgrad — för flera artiklar är volympris möjligt. Denna uppgift är endast till för din vägledning i förväg: du får ett bindande erbjudande först efter den kostnadsfria bedömningen och betalar bara om du anlitar oss.",
    pressAltQ: "Om sökresultatet inte kan tas bort:",
    pressAltHint: "Alla resultat kan inte tas bort — t.ex. på grund av pressfriheten. Som alternativ kan vi tränga undan resultatet från sida 1 i Google med positivt innehåll, så att nästan ingen längre ser det. Vill du att vi skickar ett erbjudande om det om borttagning inte lyckas?",
    pressAltReq: "Svara först på frågan ovan, sedan kan du begära bedömningen.",
    pressAltYes: "Ja, erbjud alternativet", pressAltNo: "Nej, endast borttagning",
    pressDoneH: "Förfrågan mottagen — vi hör av oss.", pressDoneSub: "Vi bedömer ditt ärende kostnadsfritt och återkommer med en ärlig bedömning. Ingen kostnad, ingen förpliktelse.",
  },
  da: {
    routerEyebrow: "Inden vi går i gang", routerH: "Hvad drejer det sig om?",
    routerSub: "Vælg den ønskede ydelse.",
    tiles: [
      { id: "delete", ic: "trash", badge: "Oftest valgt", t: "Slet din Google-virksomhedsprofil", d: "Fjern din virksomhedsprofil og alle dens anmeldelser permanent." },
      { id: "press", ic: "fileText", t: "Negativ presse eller søgeresultater", d: "En artikel eller et resultat i Google-søgningen, som du vil have væk." },
      { id: "unsure", ic: "help", t: "Ikke sikker", d: "To korte spørgsmål — så guider vi dig." },
    ],
    qH: "To korte spørgsmål",
    q1: "Drejer det sig om din egen Google-virksomhedsprofil?",
    q1yes: "Ja, min virksomhedsprofil", q1no: "Nej, noget andet på nettet",
    q2: "Er det en presseartikel eller et tredjeparts-website?",
    q2yes: "Ja, presse / tredjeparts-website", q2no: "Nej, snarere anmeldelser / min profil",
    pressIntakeH: "Negativ presse eller søgeresultater",
    pressIntakeSub: "Vi tjekker gratis, om af-indeksering er en mulighed, og står for ansøgningen. Den juridiske vurdering fra sag til sag foretages af vores partneradvokat.",
    pressUrl: "Link til artiklen / resultatet", pressAddUrl: "Tilføj et link mere", pressEmail: "Din e-mail", pressDesc: "Hvad drejer det sig om? (kort)",
    pressBtn: "Anmod om en gratis vurdering",
    pressPriceH: "Til orientering: 1.500 – 4.000 € pr. artikel",
    pressPriceSub: "Afhængigt af sagens sværhedsgrad — ved flere artikler er mængderabat mulig. Denne angivelse er kun til din orientering på forhånd: du får først et bindende tilbud efter den gratis vurdering og betaler kun, hvis du giver os opgaven.",
    pressAltQ: "Hvis søgeresultatet ikke kan fjernes:",
    pressAltHint: "Ikke alle resultater kan fjernes — f.eks. på grund af pressefriheden. Som alternativ kan vi skubbe resultatet væk fra side 1 i Google med positivt indhold, så næsten ingen ser det længere. Skal vi sende dig et tilbud på det, hvis fjernelse ikke lykkes?",
    pressAltReq: "Besvar først spørgsmålet ovenfor, så kan du anmode om vurderingen.",
    pressAltYes: "Ja, tilbyd alternativet", pressAltNo: "Nej, kun fjernelse",
    pressDoneH: "Anmodning modtaget — vi vender tilbage.", pressDoneSub: "Vi vurderer din sag gratis og vender tilbage med en ærlig vurdering. Ingen omkostninger, ingen forpligtelse.",
  },
  no: {
    routerEyebrow: "Før vi starter", routerH: "Hva gjelder det?",
    routerSub: "Velg ønsket tjeneste.",
    tiles: [
      { id: "delete", ic: "trash", badge: "Oftest valgt", t: "Slett Google-bedriftsprofilen din", d: "Fjern bedriftsprofilen din og alle vurderingene permanent." },
      { id: "press", ic: "fileText", t: "Negativ presse eller søkeresultater", d: "En artikkel eller et resultat i Google-søket som du vil bli kvitt." },
      { id: "unsure", ic: "help", t: "Usikker", d: "To korte spørsmål — så veileder vi deg." },
    ],
    qH: "To korte spørsmål",
    q1: "Gjelder det din egen Google-bedriftsprofil?",
    q1yes: "Ja, bedriftsprofilen min", q1no: "Nei, noe annet på nettet",
    q2: "Dreier det seg om en pressartikkel eller et tredjeparts nettsted?",
    q2yes: "Ja, presse / tredjeparts nettsted", q2no: "Nei, heller vurderinger / profilen min",
    pressIntakeH: "Negativ presse eller søkeresultater",
    pressIntakeSub: "Vi sjekker gratis om avindeksering er mulig, og tar oss av søknaden. Den juridiske vurderingen fra sak til sak gjøres av vårt partneradvokatfirma.",
    pressUrl: "Lenke til artikkelen / resultatet", pressAddUrl: "Legg til en lenke til", pressEmail: "Din e-post", pressDesc: "Hva gjelder det? (kort)",
    pressBtn: "Be om en gratis vurdering",
    pressPriceH: "Til orientering: 1 500 – 4 000 € per artikkel",
    pressPriceSub: "Avhengig av hvor vanskelig saken er — ved flere artikler er mengdepris mulig. Denne angivelsen er bare ment som en pekepinn på forhånd: du får et bindende tilbud først etter den gratis vurderingen, og betaler bare hvis du gir oss oppdraget.",
    pressAltQ: "Hvis søkeresultatet ikke kan fjernes:",
    pressAltHint: "Ikke alle resultater kan fjernes — f.eks. på grunn av pressefriheten. Som alternativ kan vi skyve resultatet bort fra side 1 i Google med positivt innhold, slik at nesten ingen ser det lenger. Skal vi sende deg et tilbud på det hvis fjerning ikke lykkes?",
    pressAltReq: "Svar først på spørsmålet ovenfor, så kan du be om vurderingen.",
    pressAltYes: "Ja, tilby alternativet", pressAltNo: "Nei, bare fjerning",
    pressDoneH: "Forespørsel mottatt — vi tar kontakt.", pressDoneSub: "Vi vurderer saken din gratis og kommer tilbake med en ærlig vurdering. Ingen kostnad, ingen forpliktelse.",
  },
};
// Reine Sternebewertungen (ohne Text): Spezialverfahren, Festpreis (nt-Flag); keine Vorauszahlung, abgebucht erst bei erfolgreicher Löschung.
const reviewHasText = (r) => !!String((r && r.text) || "").trim();

/* ---- Produkt „Einzelne Bewertungen löschen" (NICHT in DACH) --------------
   Eigener Copy-Block statt Erweiterung von ROUTER_COPY: so bleiben die
   bestehenden elf Sprachblöcke unangetastet und die Kachel lässt sich sauber
   ausblenden. Preis je Bewertung kommt aus pricing.js (profileFor(lang).review).
   Die beiden Bedingungen (max. 4 Wochen alt, muss Text enthalten) stehen
   bewusst als Pflicht-Hinweis im Formular — jeder Kunde muss sie sehen. */
const REVIEW_COPY = {
  de: {
    tileT: "Einzelne Bewertungen löschen", tileD: "Einzelne Bewertungen aus Ihrem Google-Profil entfernen — das Profil bleibt bestehen.",
    h: "Welche Bewertungen sollen weg?", sub: "Fügen Sie den Link zu jeder Bewertung ein. Sie können beliebig viele hinzufügen.",
    howH: "So kommen Sie an den Link einer Bewertung",
    how1: "Öffnen Sie die Bewertung bei Google.", how2: "Tippen Sie auf die drei Punkte und wählen Sie „Teilen“.", how3: "Kopieren Sie den Link und fügen Sie ihn unten ein.",
    rulesH: "Zwei Bedingungen — bitte vorher prüfen",
    rule1: "Die Bewertung darf nicht älter als 4 Wochen sein.",
    rule2: "Die Bewertung muss Text enthalten — reine Sternebewertungen ohne Text lassen sich so nicht entfernen.",
    urlLabel: "Link zur Bewertung", addUrl: "Weitere Bewertung hinzufügen",
    per: "je Bewertung", total: "Gesamt", btn: "Weiter zum Checkout",
    need: 'Bitte mindestens eine Bewertung angeben — per Link oder mit Name + Bewertungstext.',
    altBtn: 'Link nicht gefunden? Name + Bewertungstext angeben', altName: 'Name des Bewerters', altText: 'Text der Bewertung',
    service: "Einzelne Bewertungen löschen",
    payH: 'Bezahlung — zu Ihren Gunsten', pay1: 'Sie zahlen nur für tatsächlich gelöschte Bewertungen — {per} je Löschung. Wird von 5 nur eine gelöscht, zahlen Sie nur diese eine.', pay2: "Sie hinterlegen einmal eine Zahlungsart im Dashboard. Abgebucht wird automatisch, sobald eine Bewertung gelöscht ist – die Rechnung kommt per E-Mail.",
  },
  en: {
    tileT: "Delete individual reviews", tileD: "Remove single reviews from your Google profile — the profile itself stays.",
    h: "Which reviews should go?", sub: "Paste the link to each review. You can add as many as you like.",
    howH: "How to get the link to a review",
    how1: "Open the review on Google.", how2: "Tap the three dots and choose “Share”.", how3: "Copy the link and paste it below.",
    rulesH: "Two conditions — please check before ordering",
    rule1: "The review must not be older than 4 weeks.",
    rule2: "The review must contain text — star-only ratings cannot be removed this way.",
    urlLabel: "Link to the review", addUrl: "Add another review",
    per: "per review", total: "Total", btn: "Continue to checkout",
    need: 'Please add at least one review — via link, or reviewer name + review text.',
    altBtn: "Can't find the link? Enter reviewer name + review text", altName: 'Reviewer name', altText: 'Review text',
    service: "Removal of individual reviews",
    payH: 'Billing — in your favour', pay1: 'You only pay for reviews we actually remove — {per} each. If we remove just one out of five, you pay for that one only.', pay2: "You save a payment method once in your dashboard. It's charged automatically as soon as a review is removed – the invoice arrives by email.",
  },
  es: {
    tileT: "Eliminar reseñas concretas", tileD: "Elimina reseñas sueltas de tu perfil de Google — el perfil se mantiene.",
    h: "¿Qué reseñas deben desaparecer?", sub: "Pega el enlace de cada reseña. Puedes añadir tantas como quieras.",
    howH: "Cómo obtener el enlace de una reseña",
    how1: "Abre la reseña en Google.", how2: "Toca los tres puntos y elige «Compartir».", how3: "Copia el enlace y pégalo abajo.",
    rulesH: "Dos condiciones — compruébalas antes de encargar",
    rule1: "La reseña no puede tener más de 4 semanas.",
    rule2: "La reseña debe contener texto: las valoraciones solo con estrellas no se pueden eliminar así.",
    urlLabel: "Enlace a la reseña", addUrl: "Añadir otra reseña",
    per: "por reseña", total: "Total", btn: "Continuar al pago",
    need: 'Añade al menos una reseña: por enlace o con nombre + texto.',
    altBtn: '¿No encuentras el enlace? Indica nombre + texto de la reseña', altName: 'Nombre del autor', altText: 'Texto de la reseña',
    service: "Eliminación de reseñas concretas",
    payH: 'Facturación — a tu favor', pay1: 'Solo pagas por las reseñas realmente eliminadas: {per} por cada una. Si de cinco solo quitamos una, pagas solo esa.', pay2: "Guardas una forma de pago una sola vez en tu panel. Se cobra automáticamente en cuanto se elimina una reseña y la factura te llega por email.",
  },
  fr: {
    tileT: "Supprimer des avis isolés", tileD: "Retire des avis isolés de ta fiche Google — la fiche elle-même reste en ligne.",
    h: "Quels avis doivent disparaître ?", sub: "Colle le lien de chaque avis. Tu peux en ajouter autant que tu veux.",
    howH: "Comment obtenir le lien d'un avis",
    how1: "Ouvre l'avis sur Google.", how2: "Appuie sur les trois points et choisis « Partager ».", how3: "Copie le lien et colle-le ci-dessous.",
    rulesH: "Deux conditions — à vérifier avant de commander",
    rule1: "L'avis ne doit pas dater de plus de 4 semaines.",
    rule2: "L'avis doit contenir du texte : les notes composées uniquement d'étoiles ne peuvent pas être retirées ainsi.",
    urlLabel: "Lien vers l'avis", addUrl: "Ajouter un autre avis",
    per: "par avis", total: "Total", btn: "Continuer vers le paiement",
    need: 'Ajoute au moins un avis — par lien, ou nom + texte.',
    altBtn: "Lien introuvable ? Indique le nom + le texte de l'avis", altName: "Nom de l'auteur", altText: "Texte de l'avis",
    service: "Suppression d'avis isolés",
    payH: 'Facturation — en ta faveur', pay1: "Tu ne paies que les avis réellement supprimés — {per} par avis. Si nous n'en retirons qu'un sur cinq, tu ne paies que celui-là.", pay2: "Tu enregistres une seule fois un moyen de paiement dans ton tableau de bord. Il est débité automatiquement dès qu'un avis est supprimé – la facture arrive par e-mail.",
  },
  it: {
    tileT: "Eliminare singole recensioni", tileD: "Rimuovi singole recensioni dal tuo profilo Google — il profilo resta online.",
    h: "Quali recensioni devono sparire?", sub: "Incolla il link di ogni recensione. Puoi aggiungerne quante vuoi.",
    howH: "Come ottenere il link di una recensione",
    how1: "Apri la recensione su Google.", how2: "Tocca i tre puntini e scegli «Condividi».", how3: "Copia il link e incollalo qui sotto.",
    rulesH: "Due condizioni — da verificare prima di ordinare",
    rule1: "La recensione non deve avere più di 4 settimane.",
    rule2: "La recensione deve contenere testo: le valutazioni con sole stelle non si possono rimuovere così.",
    urlLabel: "Link alla recensione", addUrl: "Aggiungi un'altra recensione",
    per: "per recensione", total: "Totale", btn: "Prosegui al checkout",
    need: 'Aggiungi almeno una recensione — con link oppure nome + testo.',
    altBtn: 'Non trovi il link? Inserisci nome + testo della recensione', altName: 'Nome del recensore', altText: 'Testo della recensione',
    service: "Rimozione di singole recensioni",
    payH: 'Fatturazione — a tuo favore', pay1: 'Paghi solo le recensioni davvero rimosse — {per} ciascuna. Se su cinque ne togliamo una sola, paghi solo quella.', pay2: "Salvi una sola volta un metodo di pagamento nella tua dashboard. L'addebito avviene in automatico appena una recensione viene rimossa – la fattura arriva via e-mail.",
  },
  nl: {
    tileT: "Losse reviews verwijderen", tileD: "Verwijder losse reviews uit je Google-profiel — het profiel zelf blijft staan.",
    h: "Welke reviews moeten weg?", sub: "Plak de link naar elke review. Je kunt er zoveel toevoegen als je wilt.",
    howH: "Zo kom je aan de link van een review",
    how1: "Open de review op Google.", how2: "Tik op de drie puntjes en kies 'Delen'.", how3: "Kopieer de link en plak hem hieronder.",
    rulesH: "Twee voorwaarden — controleer dit vooraf",
    rule1: "De review mag niet ouder zijn dan 4 weken.",
    rule2: "De review moet tekst bevatten — beoordelingen met alleen sterren kunnen zo niet worden verwijderd.",
    urlLabel: "Link naar de review", addUrl: "Nog een review toevoegen",
    per: "per review", total: "Totaal", btn: "Verder naar afrekenen",
    need: 'Voeg minstens één review toe — via link, of naam + tekst.',
    altBtn: 'Link niet gevonden? Vul naam + reviewtekst in', altName: 'Naam van de reviewer', altText: 'Tekst van de review',
    service: "Verwijdering van losse reviews",
    payH: 'Facturering — in jouw voordeel', pay1: 'Je betaalt alleen voor daadwerkelijk verwijderde reviews — {per} per stuk. Halen we er van vijf maar één weg, dan betaal je alleen die ene.', pay2: "Je legt één keer een betaalmethode vast in je dashboard. Die wordt automatisch belast zodra een review verwijderd is – de factuur komt per e-mail.",
  },
  pt: {
    tileT: "Eliminar avaliações individuais", tileD: "Remove avaliações isoladas do teu perfil Google — o perfil mantém-se.",
    h: "Que avaliações devem sair?", sub: "Cola o link de cada avaliação. Podes adicionar as que quiseres.",
    howH: "Como obter o link de uma avaliação",
    how1: "Abre a avaliação no Google.", how2: "Toca nos três pontos e escolhe «Partilhar».", how3: "Copia o link e cola-o abaixo.",
    rulesH: "Duas condições — verifica antes de encomendar",
    rule1: "A avaliação não pode ter mais de 4 semanas.",
    rule2: "A avaliação tem de conter texto — classificações só com estrelas não podem ser removidas assim.",
    urlLabel: "Link para a avaliação", addUrl: "Adicionar outra avaliação",
    per: "por avaliação", total: "Total", btn: "Continuar para o pagamento",
    need: 'Adiciona pelo menos uma avaliação — por link ou nome + texto.',
    altBtn: 'Não encontras o link? Indica nome + texto da avaliação', altName: 'Nome do autor', altText: 'Texto da avaliação',
    service: "Remoção de avaliações individuais",
    payH: 'Faturação — a teu favor', pay1: 'Só pagas pelas avaliações realmente removidas — {per} cada. Se de cinco removermos só uma, pagas apenas essa.', pay2: "Guardas uma forma de pagamento uma única vez no teu painel. A cobrança é automática assim que uma avaliação é removida – a fatura chega por e-mail.",
  },
  ja: {
    tileT: "個別の口コミを削除", tileD: "Googleプロフィールから個別の口コミだけを削除します。プロフィール自体は残ります。",
    h: "どの口コミを削除しますか？", sub: "各口コミのリンクを貼り付けてください。件数に制限はありません。",
    howH: "口コミのリンクを取得する方法",
    how1: "Googleで対象の口コミを開きます。", how2: "三点メニューから「共有」を選びます。", how3: "リンクをコピーして下に貼り付けます。",
    rulesH: "2つの条件 — ご依頼前にご確認ください",
    rule1: "口コミの投稿から4週間以内であること。",
    rule2: "口コミに本文があること。星のみの評価はこの方法では削除できません。",
    urlLabel: "口コミのリンク", addUrl: "口コミを追加",
    per: "1件あたり", total: "合計", btn: "お支払いへ進む",
    need: '少なくとも1件の口コミを追加してください（リンク、または投稿者名と本文）。',
    altBtn: 'リンクが見つからない場合は投稿者名と本文を入力', altName: '投稿者名', altText: '口コミ本文',
    service: "個別の口コミの削除",
    payH: 'お支払い — お客様に有利な形です', pay1: '実際に削除できた口コミの分だけ、1件{per}をお支払いいただきます。5件中1件のみ削除の場合は、その1件分だけです。', pay2: "お支払い方法はダッシュボードに一度登録するだけです。口コミが削除されると自動で決済され、請求書はメールでお送りします。",
  },
  sv: {
    tileT: "Ta bort enskilda omdömen", tileD: "Ta bort enskilda omdömen från din Google-profil — profilen ligger kvar.",
    h: "Vilka omdömen ska bort?", sub: "Klistra in länken till varje omdöme. Du kan lägga till hur många du vill.",
    howH: "Så får du länken till ett omdöme",
    how1: "Öppna omdömet på Google.", how2: "Tryck på de tre prickarna och välj ”Dela”.", how3: "Kopiera länken och klistra in den nedan.",
    rulesH: "Två villkor — kontrollera innan du beställer",
    rule1: "Omdömet får inte vara äldre än 4 veckor.",
    rule2: "Omdömet måste innehålla text — betyg med enbart stjärnor kan inte tas bort på detta sätt.",
    urlLabel: "Länk till omdömet", addUrl: "Lägg till ett omdöme till",
    per: "per omdöme", total: "Totalt", btn: "Vidare till kassan",
    need: 'Lägg till minst ett omdöme — via länk eller namn + text.',
    altBtn: 'Hittar du inte länken? Ange namn + omdömestext', altName: 'Recensentens namn', altText: 'Omdömets text',
    service: "Borttagning av enskilda omdömen",
    payH: 'Fakturering — till din fördel', pay1: 'Du betalar bara för omdömen som faktiskt tas bort — {per} per styck. Tar vi bara bort ett av fem betalar du bara för det.', pay2: "Du sparar ett betalsätt en gång i din dashboard. Det debiteras automatiskt så fort ett omdöme är borttaget – fakturan kommer via e-post.",
  },
  da: {
    tileT: "Slet enkelte anmeldelser", tileD: "Fjern enkelte anmeldelser fra din Google-profil — profilen bliver stående.",
    h: "Hvilke anmeldelser skal væk?", sub: "Indsæt linket til hver anmeldelse. Du kan tilføje så mange, du vil.",
    howH: "Sådan får du linket til en anmeldelse",
    how1: "Åbn anmeldelsen på Google.", how2: "Tryk på de tre prikker og vælg „Del“.", how3: "Kopiér linket og indsæt det nedenfor.",
    rulesH: "To betingelser — tjek inden du bestiller",
    rule1: "Anmeldelsen må ikke være ældre end 4 uger.",
    rule2: "Anmeldelsen skal indeholde tekst — bedømmelser med kun stjerner kan ikke fjernes på denne måde.",
    urlLabel: "Link til anmeldelsen", addUrl: "Tilføj endnu en anmeldelse",
    per: "pr. anmeldelse", total: "I alt", btn: "Videre til kassen",
    need: 'Tilføj mindst én anmeldelse — via link eller navn + tekst.',
    altBtn: 'Kan du ikke finde linket? Angiv navn + anmeldelsestekst', altName: 'Anmelderens navn', altText: 'Anmeldelsens tekst',
    service: "Fjernelse af enkelte anmeldelser",
    payH: 'Fakturering — til din fordel', pay1: 'Du betaler kun for anmeldelser, der faktisk fjernes — {per} pr. stk. Fjerner vi kun én ud af fem, betaler du kun for den ene.', pay2: "Du gemmer en betalingsmetode én gang i dit dashboard. Beløbet trækkes automatisk, så snart en anmeldelse er fjernet – fakturaen kommer på e-mail.",
  },
  no: {
    tileT: "Slett enkeltomtaler", tileD: "Fjern enkeltomtaler fra Google-profilen din — profilen blir stående.",
    h: "Hvilke omtaler skal bort?", sub: "Lim inn lenken til hver omtale. Du kan legge til så mange du vil.",
    howH: "Slik får du lenken til en omtale",
    how1: "Åpne omtalen på Google.", how2: "Trykk på de tre prikkene og velg «Del».", how3: "Kopier lenken og lim den inn nedenfor.",
    rulesH: "To betingelser — sjekk før du bestiller",
    rule1: "Omtalen kan ikke være eldre enn 4 uker.",
    rule2: "Omtalen må inneholde tekst — vurderinger med bare stjerner kan ikke fjernes på denne måten.",
    urlLabel: "Lenke til omtalen", addUrl: "Legg til en omtale til",
    per: "per omtale", total: "Totalt", btn: "Videre til kassen",
    need: 'Legg til minst én omtale — via lenke eller navn + tekst.',
    altBtn: 'Finner du ikke lenken? Oppgi navn + omtaletekst', altName: 'Anmelderens navn', altText: 'Omtalens tekst',
    service: "Fjerning av enkeltomtaler",
    payH: 'Fakturering — til din fordel', pay1: 'Du betaler kun for omtaler som faktisk fjernes — {per} per stykk. Fjerner vi bare én av fem, betaler du kun for den ene.', pay2: "Du lagrer en betalingsmåte én gang i dashbordet ditt. Den belastes automatisk så snart en omtale er fjernet – fakturaen kommer på e-post.",
  },
};
const reviewCopy = (code) => REVIEW_COPY[code] || REVIEW_COPY.en;
/* Bewertungs-Auswahl über SerpApi: Profil suchen → Bewertungen anhaken. */
/* Rabatt-Abfrage nach „Bestellung abschicken" (außerhalb DACH): seit 25.11.2026 12,5 % bei VORAUSZAHLUNG
   per Wise oder PayPal (Start nach Zahlungseingang, volle Rückerstattung bei Misserfolg); ohne Rabatt wie gewohnt erst nach der Löschung. */
const PAY_ASK = {
  "de": {
  "t": "12,5 % sparen – mit Vorauszahlung?",
  "d": "Zahlen Sie vorab per Wise oder PayPal und erhalten Sie 12,5 % Rabatt. Wir starten, sobald Ihre Zahlung eingegangen ist. Klappt die Löschung nicht, bekommen Sie den vollen Betrag zurück.",
  "dRev": "Zahlen Sie vorab per Wise oder PayPal und erhalten Sie 12,5 % Rabatt. Wir starten, sobald Ihre Zahlung eingegangen ist. Für jede Bewertung, die nicht gelöscht wird, bekommen Sie den Betrag zurück.",
  "wise": "Mit Wise zahlen",
  "pp": "Mit PayPal zahlen",
  "no": "Nein, lieber erst nach der Löschung zahlen (ohne Rabatt)",
  "after": "Ohne Rabatt zahlen Sie wie gewohnt erst nach der Löschung.",
  "tag": "−12,5 %",
  "afterRev": "Ohne Rabatt zahlen Sie wie gewohnt nur für tatsächlich gelöschte Bewertungen – erst nach der Löschung."
  },
  "en": {
  "t": "Save 12.5% by paying in advance?",
  "d": "Pay in advance via Wise or PayPal and get 12.5% off. We start as soon as your payment arrives. If the removal isn't successful, you get the full amount back.",
  "dRev": "Pay in advance via Wise or PayPal and get 12.5% off. We start as soon as your payment arrives. For every review that isn't removed, you get the amount back.",
  "wise": "Pay with Wise",
  "pp": "Pay with PayPal",
  "no": "No, I'd rather pay after the removal (no discount)",
  "after": "Without the discount you pay as usual – only after the removal.",
  "tag": "−12.5%",
  "afterRev": "Without the discount you pay as usual – only for reviews that are actually removed, after the removal."
  },
  "es": {
  "t": "¿Ahorrar un 12,5 % pagando por adelantado?",
  "d": "Pague por adelantado con Wise o PayPal y obtenga un 12,5 % de descuento. Empezamos en cuanto recibamos su pago. Si la eliminación no funciona, le devolvemos el importe completo.",
  "dRev": "Pague por adelantado con Wise o PayPal y obtenga un 12,5 % de descuento. Empezamos en cuanto recibamos su pago. Por cada reseña que no se elimine, le devolvemos el importe.",
  "wise": "Pagar con Wise",
  "pp": "Pagar con PayPal",
  "no": "No, prefiero pagar después de la eliminación (sin descuento)",
  "after": "Sin descuento paga como siempre: solo después de la eliminación.",
  "tag": "−12,5 %",
  "afterRev": "Sin descuento paga como siempre: solo por las reseñas realmente eliminadas, después de la eliminación."
  },
  "fr": {
  "t": "Économiser 12,5 % en payant à l'avance ?",
  "d": "Payez à l'avance via Wise ou PayPal et bénéficiez de 12,5 % de réduction. Nous commençons dès réception de votre paiement. Si la suppression n'aboutit pas, vous êtes intégralement remboursé.",
  "dRev": "Payez à l'avance via Wise ou PayPal et bénéficiez de 12,5 % de réduction. Nous commençons dès réception de votre paiement. Pour chaque avis non supprimé, vous êtes remboursé.",
  "wise": "Payer avec Wise",
  "pp": "Payer avec PayPal",
  "no": "Non, je préfère payer après la suppression (sans réduction)",
  "after": "Sans réduction, vous payez comme d'habitude – seulement après la suppression.",
  "tag": "−12,5 %",
  "afterRev": "Sans réduction, vous payez comme d'habitude – uniquement les avis réellement supprimés, après la suppression."
  },
  "it": {
  "t": "Risparmiare il 12,5% pagando in anticipo?",
  "d": "Paga in anticipo con Wise o PayPal e ottieni il 12,5% di sconto. Iniziamo non appena riceviamo il pagamento. Se la rimozione non va a buon fine, ti rimborsiamo l'intero importo.",
  "dRev": "Paga in anticipo con Wise o PayPal e ottieni il 12,5% di sconto. Iniziamo non appena riceviamo il pagamento. Per ogni recensione non rimossa ti rimborsiamo l'importo.",
  "wise": "Paga con Wise",
  "pp": "Paga con PayPal",
  "no": "No, preferisco pagare dopo la rimozione (senza sconto)",
  "after": "Senza sconto paghi come sempre: solo dopo la rimozione.",
  "tag": "−12,5%",
  "afterRev": "Senza sconto paghi come sempre: solo le recensioni effettivamente rimosse, dopo la rimozione."
  },
  "nl": {
  "t": "12,5% besparen met vooruitbetaling?",
  "d": "Betaal vooraf via Wise of PayPal en krijg 12,5% korting. We starten zodra uw betaling binnen is. Lukt de verwijdering niet, dan krijgt u het volledige bedrag terug.",
  "dRev": "Betaal vooraf via Wise of PayPal en krijg 12,5% korting. We starten zodra uw betaling binnen is. Voor elke review die niet verwijderd wordt, krijgt u het bedrag terug.",
  "wise": "Betalen met Wise",
  "pp": "Betalen met PayPal",
  "no": "Nee, liever betalen na de verwijdering (zonder korting)",
  "after": "Zonder korting betaalt u zoals gewoonlijk pas na de verwijdering.",
  "tag": "−12,5%",
  "afterRev": "Zonder korting betaalt u zoals gewoonlijk alleen voor reviews die echt verwijderd zijn – pas na de verwijdering."
  },
  "pt": {
  "t": "Poupar 12,5% pagando antecipadamente?",
  "d": "Pague antecipadamente com Wise ou PayPal e receba 12,5% de desconto. Começamos assim que o pagamento chegar. Se a remoção não resultar, devolvemos o valor total.",
  "dRev": "Pague antecipadamente com Wise ou PayPal e receba 12,5% de desconto. Começamos assim que o pagamento chegar. Por cada avaliação que não for removida, devolvemos o valor.",
  "wise": "Pagar com Wise",
  "pp": "Pagar com PayPal",
  "no": "Não, prefiro pagar depois da remoção (sem desconto)",
  "after": "Sem desconto paga como habitualmente – só depois da remoção.",
  "tag": "−12,5%",
  "afterRev": "Sem desconto paga como habitualmente – só pelas avaliações realmente removidas, depois da remoção."
  },
  "ja": {
  "t": "前払いで12.5％お得にしませんか？",
  "d": "WiseまたはPayPalで前払いいただくと12.5％割引になります。ご入金を確認次第、作業を開始します。削除できなかった場合は全額を返金いたします。",
  "dRev": "WiseまたはPayPalで前払いいただくと12.5％割引になります。ご入金を確認次第、作業を開始します。削除できなかった口コミの分は返金いたします。",
  "wise": "Wiseで支払う",
  "pp": "PayPalで支払う",
  "no": "いいえ、削除後に支払います（割引なし）",
  "after": "割引なしの場合、通常どおり削除完了後のお支払いです。",
  "tag": "12.5%オフ",
  "afterRev": "割引なしの場合、通常どおり実際に削除された口コミ分のみ、削除完了後のお支払いです。"
  },
  "sv": {
  "t": "Spara 12,5 % med förskottsbetalning?",
  "d": "Betala i förskott med Wise eller PayPal och få 12,5 % rabatt. Vi börjar så snart din betalning har kommit in. Lyckas inte borttagningen får du tillbaka hela beloppet.",
  "dRev": "Betala i förskott med Wise eller PayPal och få 12,5 % rabatt. Vi börjar så snart din betalning har kommit in. För varje omdöme som inte tas bort får du tillbaka beloppet.",
  "wise": "Betala med Wise",
  "pp": "Betala med PayPal",
  "no": "Nej, jag betalar hellre efter borttagningen (utan rabatt)",
  "after": "Utan rabatt betalar du som vanligt – först efter borttagningen.",
  "tag": "−12,5 %",
  "afterRev": "Utan rabatt betalar du som vanligt – bara för omdömen som faktiskt tas bort, efter borttagningen."
  },
  "da": {
  "t": "Spar 12,5 % med forudbetaling?",
  "d": "Betal forud med Wise eller PayPal og få 12,5 % rabat. Vi går i gang, så snart din betaling er modtaget. Lykkes sletningen ikke, får du hele beløbet tilbage.",
  "dRev": "Betal forud med Wise eller PayPal og få 12,5 % rabat. Vi går i gang, så snart din betaling er modtaget. For hver anmeldelse, der ikke fjernes, får du beløbet tilbage.",
  "wise": "Betal med Wise",
  "pp": "Betal med PayPal",
  "no": "Nej, jeg betaler hellere efter sletningen (uden rabat)",
  "after": "Uden rabat betaler du som altid – først efter sletningen.",
  "tag": "−12,5 %",
  "afterRev": "Uden rabat betaler du som altid – kun for anmeldelser, der faktisk fjernes, efter sletningen."
  },
  "no": {
  "t": "Spare 12,5 % med forhåndsbetaling?",
  "d": "Betal på forhånd med Wise eller PayPal og få 12,5 % rabatt. Vi starter så snart betalingen din har kommet inn. Lykkes ikke slettingen, får du hele beløpet tilbake.",
  "dRev": "Betal på forhånd med Wise eller PayPal og få 12,5 % rabatt. Vi starter så snart betalingen din har kommet inn. For hver anmeldelse som ikke fjernes, får du beløpet tilbake.",
  "wise": "Betal med Wise",
  "pp": "Betal med PayPal",
  "no": "Nei, jeg betaler heller etter slettingen (uten rabatt)",
  "after": "Uten rabatt betaler du som vanlig – først etter slettingen.",
  "tag": "−12,5 %",
  "afterRev": "Uten rabatt betaler du som vanlig – bare for anmeldelser som faktisk fjernes, etter slettingen."
  }
};
const PICK_COPY = {
  de: { vfyNote: "Bei Bewertungen mit 4 oder 5 Sternen bitten wir nach der Bestellung um einen kurzen Inhaber-Nachweis (z. B. Gewerbeschein) – damit niemand die guten Bewertungen fremder Unternehmen löschen lässt. Hochladen im Dashboard, die Prüfung dauert Sekunden.", swChip: "Löschchance 99 % · {price} nur bei Erfolg", qPh: "Nach Name des Bewerters suchen …", noMatch: "Keine geladene Bewertung passt zu „{q}“.", notListed: "Bewertung nicht in der Liste? Link einfügen", manualH: "Profil nicht gefunden? Kein Problem.", manualNote: "Fügen Sie die Links der Bewertungen ein, die gelöscht werden sollen. Wir prüfen sie und melden uns per E-Mail bei Ihnen.", linksTile: "Profil nicht gefunden? Links zu den Bewertungen eingeben", nudge1: "Noch eine für {pct} % Rabatt!", nudgeN: "Noch {n} für {pct} % Rabatt!", ch90: "Löschchance ca. 90 %", ch50: "Löschchance über 90 %", rowNew: "bis 4 Wochen alt", infoH: "Erfolgschance & Preis", info1: "Bewertungen bis 4 Wochen alt: ca. 90 % Erfolgschance — {base} je Bewertung.", info2: "Ältere Bewertungen (außerhalb der USA): zuerst rechtliche Meldung, über 90 % Erfolg — {old} je Bewertung.", info3: "Mengenrabatt: ab 3 Bewertungen −10 %, ab 5 −15 %, ab 10 −30 %.", discLbl: "Mengenrabatt", fromPre: "ab ", fromSuf: "", f13: "1–3 Sterne", fAll: "Alle", stepLbl: "Bewertungen", stepH: "Welche Bewertungen sollen weg?", stepSub: "Wählen Sie die Bewertungen aus, die gelöscht werden sollen. Sie zahlen nur für tatsächlich gelöschte.", empty: "Keine Bewertungen in diesem Filter.", h: "Bewertungen automatisch finden", sub: "Suchen Sie Ihr Unternehmen – wir laden Ihre neuesten Google-Bewertungen. Haken Sie an, welche weg sollen.", ph: "Name Ihres Unternehmens", btn: "Suchen", loading: "Bewertungen werden geladen …", none: "Keine passenden Bewertungen gefunden. Fügen Sie die Links unten manuell ein.", err: "Die Bewertungen konnten nicht geladen werden – bitte fügen Sie die Links unten ein.", old: "älter als 4 Wochen", noText: "ohne Text", ntLbl: "Software · 99 % · {price} (nur bei Erfolg)", info4: "Ältere Bewertungen aus den USA und Bewertungen ohne Text: nur per Spezial-Software — {nt} je Bewertung. Wir prüfen zuerst, ob die Löschung möglich ist. Abgebucht wird erst, wenn die Bewertung gelöscht ist. Klappt es nicht, zahlen Sie nichts.", rowNt: "Software · nur bei Erfolg", ntNote: "Auch Software-Fälle zahlen Sie erst nach der Löschung. Wir prüfen zuerst, ob die Löschung bei Ihrer Bewertung möglich ist. Ist in Ihrem Dashboard eine Zahlungsart hinterlegt, starten wir sofort. Abgebucht wird erst, wenn die Bewertung gelöscht ist – klappt es nicht, zahlen Sie nichts.", or: "Oder Links manuell einfügen", change: "Anderes Profil", pickProfile: "Welches Profil ist Ihres?", selected: "ausgewählt", swInfo: "Warum Software?", swK: "Warum Software?", swH: "Diese Bewertung entfernt Google nicht von Hand", swP1: "Ältere Bewertungen aus den USA und reine Sternebewertungen ohne Text entfernt Google in der Regel nicht von Hand. Bei älteren Bewertungen aus anderen Ländern gehen wir zuerst mit rechtlichen Meldungen vor, damit verschwinden über 90 %. Was danach bleibt, lässt sich nur noch per Spezial-Software löschen.", swP2: "Sie zahlen jetzt nichts. Wir prüfen zuerst, ob die Software-Löschung bei Ihrer Bewertung möglich ist. Abgebucht wird erst, wenn die Bewertung gelöscht ist – von der Zahlungsart, die Sie im Dashboard hinterlegen.", swF1: "99 % Erfolgsquote", swF2: "Abbuchung erst bei erfolgreicher Löschung", swF3: "Nicht gelöscht? Sie zahlen nichts", swOk: "Verstanden" },
  en: { vfyNote: "For reviews with 4 or 5 stars we ask for a short proof of ownership after ordering (e.g. a business licence) – so nobody can have another company's good reviews removed. Upload it in your dashboard; the check takes seconds.", swChip: "Removal chance 99 % · {price} only if removed", qPh: "Search by reviewer name …", noMatch: "No loaded review matches “{q}”.", notListed: "Review not in the list? Add its link", manualH: "Profile not found? No problem.", manualNote: "Paste the links to the reviews you want removed. We'll check them and get back to you by email.", linksTile: "Can't find your profile? Enter links to the reviews", nudge1: "One more for a {pct} % discount!", nudgeN: "{n} more for a {pct} % discount!", ch90: "Removal chance approx. 90 %", ch50: "Removal chance over 90 %", rowNew: "up to 4 weeks old", infoH: "Success chance & price", info1: "Reviews up to 4 weeks old: approx. 90 % success chance — {base} per review.", info2: "Older reviews (outside the USA): legal notice first, over 90 % success — {old} per review.", info3: "Volume discount: 3+ reviews −10 %, 5+ −15 %, 10+ −30 %.", discLbl: "Volume discount", fromPre: "from ", fromSuf: "", f13: "1–3 stars", fAll: "All", stepLbl: "Reviews", stepH: "Which reviews should go?", stepSub: "Select the reviews you want removed. You only pay for the ones that are actually deleted.", empty: "No reviews in this filter.", h: "Find your reviews automatically", sub: "Search your business – we load your latest Google reviews. Tick the ones that should go.", ph: "Your business name", btn: "Search", loading: "Loading reviews …", none: "No matching reviews found. Paste the links manually below.", err: "Reviews could not be loaded – please paste the links below.", old: "older than 4 weeks", noText: "no text", ntLbl: "Software · 99 % · {price} (only if removed)", info4: "Older reviews from the USA and reviews without text: special software only — {nt} per review. We first check whether removal is possible. You're only charged once the review is removed. If it doesn't work, you pay nothing.", rowNt: "software · only if removed", ntNote: "Software cases are also only paid after removal. We first check whether removal is possible for your review. Once a payment method is saved in your dashboard, we start right away. You're only charged when the review is removed – if it doesn't work, you pay nothing.", or: "Or paste links manually", change: "Different profile", pickProfile: "Which profile is yours?", selected: "selected", swInfo: "Why software?", swK: "Why software?", swH: "Google doesn't remove this review by hand", swP1: "Google usually doesn't remove older reviews from the USA or star-only ratings without text by hand. For older reviews from other countries we first file legal notices, which removes over 90 % of them. Whatever remains can only be removed with special software.", swP2: "You pay nothing now. We first check whether software removal is possible for your review. You're only charged once the review is removed – to the payment method you save in your dashboard.", swF1: "99 % success rate", swF2: "Charged only once the review is removed", swF3: "Not removed? You pay nothing", swOk: "Got it" },
  es: { vfyNote: "En reseñas de 4 o 5 estrellas te pedimos tras el pedido una breve prueba de titularidad (p. ej. licencia de actividad), para que nadie pueda eliminar las buenas reseñas de otra empresa. Se sube en el panel; la comprobación tarda segundos.", swChip: "Probabilidad de eliminación 99 % · {price} solo si se elimina", qPh: "Buscar por nombre del autor …", noMatch: "Ninguna reseña cargada coincide con «{q}».", notListed: "¿La reseña no está en la lista? Añada su enlace", manualH: "¿No encuentra su perfil? No pasa nada.", manualNote: "Pegue los enlaces de las reseñas que quiere eliminar. Las revisamos y le escribimos por correo electrónico.", linksTile: "¿No encuentra su perfil? Introduzca los enlaces de las reseñas", nudge1: "¡Una más y obtienes un {pct} % de descuento!", nudgeN: "¡{n} más y obtienes un {pct} % de descuento!", ch90: "Probabilidad de eliminación aprox. 90 %", ch50: "Probabilidad de eliminación más del 90 %", rowNew: "hasta 4 semanas", infoH: "Probabilidad de éxito y precio", info1: "Reseñas de hasta 4 semanas: aprox. 90 % de éxito — {base} por reseña.", info2: "Reseñas más antiguas (fuera de EE. UU.): primero aviso legal, más del 90 % de éxito — {old} por reseña.", info3: "Descuento por volumen: desde 3 reseñas −10 %, desde 5 −15 %, desde 10 −30 %.", discLbl: "Descuento por volumen", fromPre: "desde ", fromSuf: "", f13: "1–3 estrellas", fAll: "Todas", stepLbl: "Reseñas", stepH: "¿Qué reseñas deben desaparecer?", stepSub: "Seleccione las reseñas que quiere eliminar. Solo paga por las que realmente se eliminan.", empty: "No hay reseñas en este filtro.", h: "Encuentre sus reseñas automáticamente", sub: "Busque su empresa: cargamos sus reseñas de Google más recientes. Marque las que deben desaparecer.", ph: "Nombre de su empresa", btn: "Buscar", loading: "Cargando reseñas …", none: "No se encontraron reseñas adecuadas. Pegue los enlaces manualmente abajo.", err: "No se pudieron cargar las reseñas: pegue los enlaces abajo.", old: "más de 4 semanas", noText: "sin texto", ntLbl: "Software · 99 % · {price} (solo si se elimina)", info4: "Reseñas antiguas de EE. UU. y reseñas sin texto: solo con software especial — {nt} por reseña. Primero comprobamos si la eliminación es posible. Solo se cobra cuando la reseña se ha eliminado. Si no funciona, no paga nada.", rowNt: "software · solo si se elimina", ntNote: "También los casos de software se pagan solo después de la eliminación. Primero comprobamos si la eliminación es posible en su reseña. En cuanto tenga una forma de pago guardada en su panel, empezamos. Solo se cobra cuando la reseña se ha eliminado; si no funciona, no paga nada.", or: "O pegue los enlaces manualmente", change: "Otro perfil", pickProfile: "¿Cuál es su perfil?", selected: "seleccionadas", swInfo: "¿Por qué software?", swK: "¿Por qué software?", swH: "Google no elimina esta reseña a mano", swP1: "Por lo general, Google no elimina a mano las reseñas antiguas de EE. UU. ni las valoraciones solo con estrellas y sin texto. Para las reseñas antiguas de otros países, primero presentamos avisos legales, con los que se elimina más del 90 %. Lo que queda solo se puede eliminar con un software especial.", swP2: "Ahora no paga nada. Primero comprobamos si la eliminación por software es posible en su reseña. Solo se cobra cuando la reseña se ha eliminado, a la forma de pago que guarde en su panel.", swF1: "99 % de éxito", swF2: "Cobro solo si se elimina", swF3: "¿No se elimina? No paga nada", swOk: "Entendido" },
  fr: { vfyNote: "Pour les avis à 4 ou 5 étoiles, nous demandons après la commande un petit justificatif de propriété (p. ex. Kbis), pour que personne ne puisse faire supprimer les bons avis d’une autre entreprise. Envoi dans ton espace client ; la vérification prend quelques secondes.", swChip: "Chance de suppression 99 % · {price} seulement si supprimé", qPh: "Rechercher par nom de l'auteur …", noMatch: "Aucun avis chargé ne correspond à « {q} ».", notListed: "L'avis n'est pas dans la liste ? Ajoutez son lien", manualH: "Fiche introuvable ? Aucun problème.", manualNote: "Collez les liens des avis à supprimer. Nous les vérifions et vous répondons par e-mail.", linksTile: "Fiche introuvable ? Saisissez les liens des avis", nudge1: "Encore un pour {pct} % de remise !", nudgeN: "Encore {n} pour {pct} % de remise !", ch90: "Chance de suppression env. 90 %", ch50: "Chance de suppression plus de 90 %", rowNew: "jusqu'à 4 semaines", infoH: "Chances de réussite & prix", info1: "Avis de 4 semaines maximum : env. 90 % de réussite — {base} par avis.", info2: "Avis plus anciens (hors États-Unis) : d'abord un signalement juridique, plus de 90 % de réussite — {old} par avis.", info3: "Remise sur quantité : dès 3 avis −10 %, dès 5 −15 %, dès 10 −30 %.", discLbl: "Remise sur quantité", fromPre: "dès ", fromSuf: "", f13: "1–3 étoiles", fAll: "Tous", stepLbl: "Avis", stepH: "Quels avis doivent disparaître ?", stepSub: "Sélectionnez les avis à supprimer. Vous ne payez que ceux réellement supprimés.", empty: "Aucun avis dans ce filtre.", h: "Trouvez vos avis automatiquement", sub: "Recherchez votre entreprise : nous chargeons vos derniers avis Google. Cochez ceux à supprimer.", ph: "Nom de votre entreprise", btn: "Rechercher", loading: "Chargement des avis …", none: "Aucun avis correspondant. Collez les liens manuellement ci-dessous.", err: "Impossible de charger les avis – collez les liens ci-dessous.", old: "plus de 4 semaines", noText: "sans texte", ntLbl: "Logiciel · 99 % · {price} (seulement si supprimé)", info4: "Avis anciens des États-Unis et avis sans texte : uniquement par logiciel spécial — {nt} par avis. Nous vérifions d'abord si la suppression est possible. Vous n'êtes débité qu'une fois l'avis supprimé. Si cela ne marche pas, vous ne payez rien.", rowNt: "logiciel · seulement si supprimé", ntNote: "Les cas logiciel aussi ne se paient qu'après la suppression. Nous vérifions d'abord si la suppression est possible pour votre avis. Dès qu'un moyen de paiement est enregistré dans votre tableau de bord, nous commençons. Vous n'êtes débité qu'une fois l'avis supprimé – si cela ne marche pas, vous ne payez rien.", or: "Ou collez les liens manuellement", change: "Autre profil", pickProfile: "Quel profil est le vôtre ?", selected: "sélectionnés", swInfo: "Pourquoi un logiciel ?", swK: "Pourquoi un logiciel ?", swH: "Google ne supprime pas cet avis manuellement", swP1: "En général, Google ne supprime pas manuellement les avis anciens provenant des États-Unis ni les notes uniquement en étoiles, sans texte. Pour les avis anciens d'autres pays, nous passons d'abord par des signalements juridiques, qui en font disparaître plus de 90 %. Ce qui reste ne peut être supprimé qu'avec un logiciel spécial.", swP2: "Vous ne payez rien maintenant. Nous vérifions d'abord si la suppression par logiciel est possible pour votre avis. Le débit n'a lieu qu'une fois l'avis supprimé, sur le moyen de paiement enregistré dans votre tableau de bord.", swF1: "99 % de réussite", swF2: "Débit seulement après suppression", swF3: "Pas supprimé ? Vous ne payez rien", swOk: "Compris" },
  it: { vfyNote: "Per le recensioni a 4 o 5 stelle, dopo l’ordine chiediamo una breve prova di titolarità (es. visura camerale), così nessuno può far rimuovere le buone recensioni di un’altra attività. Si carica nella dashboard; la verifica richiede pochi secondi.", swChip: "Probabilità di rimozione 99 % · {price} solo se rimossa", qPh: "Cerca per nome dell'autore …", noMatch: "Nessuna recensione caricata corrisponde a «{q}».", notListed: "La recensione non è nella lista? Aggiungi il link", manualH: "Profilo non trovato? Nessun problema.", manualNote: "Incolla i link delle recensioni da eliminare. Le verifichiamo e ti rispondiamo via e-mail.", linksTile: "Profilo non trovato? Inserisci i link delle recensioni", nudge1: "Ancora una per lo sconto del {pct} %!", nudgeN: "Ancora {n} per lo sconto del {pct} %!", ch90: "Probabilità di rimozione ca. 90 %", ch50: "Probabilità di rimozione oltre il 90 %", rowNew: "fino a 4 settimane", infoH: "Probabilità di successo e prezzo", info1: "Recensioni fino a 4 settimane: ca. 90 % di successo — {base} per recensione.", info2: "Recensioni più vecchie (fuori dagli USA): prima la segnalazione legale, oltre 90 % di successo — {old} per recensione.", info3: "Sconto quantità: da 3 recensioni −10 %, da 5 −15 %, da 10 −30 %.", discLbl: "Sconto quantità", fromPre: "da ", fromSuf: "", f13: "1–3 stelle", fAll: "Tutte", stepLbl: "Recensioni", stepH: "Quali recensioni vanno eliminate?", stepSub: "Seleziona le recensioni da eliminare. Paghi solo quelle effettivamente eliminate.", empty: "Nessuna recensione in questo filtro.", h: "Trova le recensioni automaticamente", sub: "Cerca la tua attività: carichiamo le tue recensioni Google più recenti. Spunta quelle da eliminare.", ph: "Nome della tua attività", btn: "Cerca", loading: "Caricamento recensioni …", none: "Nessuna recensione adatta trovata. Incolla i link manualmente qui sotto.", err: "Impossibile caricare le recensioni: incolla i link qui sotto.", old: "più di 4 settimane", noText: "senza testo", ntLbl: "Software · 99 % · {price} (solo se rimossa)", info4: "Recensioni più vecchie dagli USA e recensioni senza testo: solo con software speciale — {nt} a recensione. Prima verifichiamo se la rimozione è possibile. L'addebito avviene solo quando la recensione è stata rimossa. Se non funziona, non paghi nulla.", rowNt: "software · solo se rimossa", ntNote: "Anche i casi software li paghi solo dopo la rimozione. Prima verifichiamo se la rimozione è possibile per la tua recensione. Appena nella tua dashboard c'è un metodo di pagamento salvato, partiamo. L'addebito avviene solo quando la recensione è rimossa: se non funziona, non paghi nulla.", or: "Oppure incolla i link manualmente", change: "Altro profilo", pickProfile: "Qual è il tuo profilo?", selected: "selezionate", swInfo: "Perché il software?", swK: "Perché il software?", swH: "Google non rimuove questa recensione a mano", swP1: "Di solito Google non rimuove a mano le recensioni più vecchie dagli USA né le valutazioni con sole stelle senza testo. Per le recensioni più vecchie di altri Paesi presentiamo prima delle segnalazioni legali, che ne rimuovono oltre il 90 %. Ciò che resta si può rimuovere solo con un software speciale.", swP2: "Ora non paghi nulla. Prima verifichiamo se la rimozione tramite software è possibile per la tua recensione. L'addebito avviene solo quando la recensione è rimossa, sul metodo di pagamento che salvi nella dashboard.", swF1: "99 % di successo", swF2: "Addebito solo a rimozione avvenuta", swF3: "Non rimossa? Non paghi nulla", swOk: "Ho capito" },
  nl: { vfyNote: "Bij reviews met 4 of 5 sterren vragen we na de bestelling om een kort eigendomsbewijs (bijv. KvK-uittreksel), zodat niemand de goede reviews van een ander bedrijf kan laten verwijderen. Uploaden in uw dashboard; de controle duurt seconden.", swChip: "Verwijderkans 99 % · {price} alleen bij succes", qPh: "Zoeken op naam van de reviewer …", noMatch: "Geen geladen review komt overeen met „{q}”.", notListed: "Review niet in de lijst? Voeg de link toe", manualH: "Profiel niet gevonden? Geen probleem.", manualNote: "Plak de links van de reviews die weg moeten. Wij controleren ze en mailen u terug.", linksTile: "Profiel niet gevonden? Voer de links van de reviews in", nudge1: "Nog één voor {pct} % korting!", nudgeN: "Nog {n} voor {pct} % korting!", ch90: "Verwijderkans ca. 90 %", ch50: "Verwijderkans ruim 90 %", rowNew: "tot 4 weken oud", infoH: "Slagingskans & prijs", info1: "Reviews tot 4 weken oud: ca. 90 % slagingskans — {base} per review.", info2: "Oudere reviews (buiten de VS): eerst een juridische melding, meer dan 90 % slagingskans — {old} per review.", info3: "Staffelkorting: vanaf 3 reviews −10 %, vanaf 5 −15 %, vanaf 10 −30 %.", discLbl: "Staffelkorting", fromPre: "vanaf ", fromSuf: "", f13: "1–3 sterren", fAll: "Alle", stepLbl: "Reviews", stepH: "Welke reviews moeten weg?", stepSub: "Selecteer de reviews die verwijderd moeten worden. U betaalt alleen voor wat echt verwijderd is.", empty: "Geen reviews in dit filter.", h: "Vind uw reviews automatisch", sub: "Zoek uw bedrijf – wij laden uw nieuwste Google-reviews. Vink aan welke weg moeten.", ph: "Naam van uw bedrijf", btn: "Zoeken", loading: "Reviews laden …", none: "Geen passende reviews gevonden. Plak de links hieronder handmatig.", err: "Reviews konden niet worden geladen – plak de links hieronder.", old: "ouder dan 4 weken", noText: "zonder tekst", ntLbl: "Software · 99 % · {price} (alleen bij succes)", info4: "Oudere reviews uit de VS en reviews zonder tekst: alleen met speciale software — {nt} per review. We controleren eerst of verwijderen mogelijk is. U betaalt pas als de review verwijderd is. Lukt het niet, dan betaalt u niets.", rowNt: "software · alleen bij succes", ntNote: "Ook softwaregevallen betaalt u pas na verwijdering. We controleren eerst of verwijderen bij uw review mogelijk is. Zodra er in uw dashboard een betaalmethode is vastgelegd, beginnen we. U betaalt pas als de review verwijderd is – lukt het niet, dan betaalt u niets.", or: "Of plak de links handmatig", change: "Ander profiel", pickProfile: "Welk profiel is van u?", selected: "geselecteerd", swInfo: "Waarom software?", swK: "Waarom software?", swH: "Google verwijdert deze review niet handmatig", swP1: "Oudere reviews uit de VS en beoordelingen met alleen sterren zonder tekst verwijdert Google meestal niet handmatig. Bij oudere reviews uit andere landen dienen we eerst juridische meldingen in, waarmee meer dan 90 % verdwijnt. Wat daarna overblijft, kan alleen nog met speciale software worden verwijderd.", swP2: "U betaalt nu niets. We controleren eerst of verwijderen met software bij uw review mogelijk is. Pas als de review verwijderd is, wordt de betaalmethode uit uw dashboard belast.", swF1: "99 % slagingskans", swF2: "Pas betalen na verwijdering", swF3: "Niet verwijderd? U betaalt niets", swOk: "Begrepen" },
  pt: { vfyNote: "Em avaliações de 4 ou 5 estrelas pedimos, após a encomenda, uma breve prova de titularidade (p. ex. certidão permanente), para que ninguém possa mandar remover as boas avaliações de outra empresa. Envia no painel; a verificação demora segundos.", swChip: "Probabilidade de remoção 99 % · {price} só se for removida", qPh: "Pesquisar pelo nome do autor …", noMatch: "Nenhuma avaliação carregada corresponde a «{q}».", notListed: "A avaliação não está na lista? Adicione o link", manualH: "Perfil não encontrado? Sem problema.", manualNote: "Cole os links das avaliações a remover. Verificamo-las e respondemos-lhe por e-mail.", linksTile: "Perfil não encontrado? Introduza os links das avaliações", nudge1: "Mais uma para {pct} % de desconto!", nudgeN: "Mais {n} para {pct} % de desconto!", ch90: "Probabilidade de remoção aprox. 90 %", ch50: "Probabilidade de remoção acima de 90 %", rowNew: "até 4 semanas", infoH: "Probabilidade de sucesso e preço", info1: "Avaliações até 4 semanas: aprox. 90 % de sucesso — {base} por avaliação.", info2: "Avaliações mais antigas (fora dos EUA): primeiro denúncia legal, mais de 90 % de sucesso — {old} por avaliação.", info3: "Desconto por quantidade: a partir de 3 avaliações −10 %, de 5 −15 %, de 10 −30 %.", discLbl: "Desconto por quantidade", fromPre: "desde ", fromSuf: "", f13: "1–3 estrelas", fAll: "Todas", stepLbl: "Avaliações", stepH: "Que avaliações devem sair?", stepSub: "Selecione as avaliações a remover. Só paga as que forem realmente removidas.", empty: "Nenhuma avaliação neste filtro.", h: "Encontre as suas avaliações automaticamente", sub: "Pesquise a sua empresa – carregamos as suas avaliações Google mais recentes. Marque as que devem sair.", ph: "Nome da sua empresa", btn: "Pesquisar", loading: "A carregar avaliações …", none: "Nenhuma avaliação adequada encontrada. Cole os links manualmente abaixo.", err: "Não foi possível carregar as avaliações – cole os links abaixo.", old: "mais de 4 semanas", noText: "sem texto", ntLbl: "Software · 99 % · {price} (só se for removida)", info4: "Avaliações antigas dos EUA e avaliações sem texto: só com software especial — {nt} por avaliação. Primeiro verificamos se a remoção é possível. Só é cobrado quando a avaliação for removida. Se não resultar, não paga nada.", rowNt: "software · só se for removida", ntNote: "Também os casos de software só são pagos depois da remoção. Primeiro verificamos se a remoção é possível na sua avaliação. Assim que tiver uma forma de pagamento guardada no painel, começamos. Só é cobrado quando a avaliação for removida – se não resultar, não paga nada.", or: "Ou cole os links manualmente", change: "Outro perfil", pickProfile: "Qual é o seu perfil?", selected: "selecionadas", swInfo: "Porquê software?", swK: "Porquê software?", swH: "O Google não remove esta avaliação manualmente", swP1: "Normalmente, o Google não remove manualmente avaliações antigas dos EUA nem classificações só com estrelas, sem texto. Nas avaliações antigas de outros países, começamos por apresentar denúncias legais, que removem mais de 90 %. O que fica só pode ser removido com um software especial.", swP2: "Agora não paga nada. Primeiro verificamos se a remoção por software é possível na sua avaliação. Só é cobrado quando a avaliação for removida, na forma de pagamento que guardar no painel.", swF1: "99 % de sucesso", swF2: "Cobrança só após a remoção", swF3: "Não removida? Não paga nada", swOk: "Entendido" },
  ja: { vfyNote: "星4〜5の口コミについては、ご注文後に簡単なオーナー証明（営業許可証など）をお願いしています。他社の良い口コミを第三者が削除できないようにするためです。ダッシュボードからアップロードでき、確認は数秒で終わります。", swChip: "削除成功率99 % · 削除成功時のみ {price}", qPh: "投稿者名で検索 …", noMatch: "「{q}」に一致する口コミは見つかりません。", notListed: "リストにない口コミは？リンクを追加", manualH: "プロフィールが見つかりませんか？大丈夫です。", manualNote: "削除したい口コミのリンクを貼り付けてください。確認のうえ、メールでご連絡します。", linksTile: "プロフィールが見つからない場合：口コミのリンクを入力", nudge1: "あと1件で{pct}%割引！", nudgeN: "あと{n}件で{pct}%割引！", ch90: "削除成功率 約90 %", ch50: "削除成功率 90 %以上", rowNew: "4週間以内", infoH: "成功率と料金", info1: "投稿から4週間以内の口コミ：成功率 約90% — 1件 {base}。", info2: "それより古い口コミ（米国以外）：まず法的な申し立て、成功率90%以上 — 1件 {old}。", info3: "まとめ割：3件以上 −10%、5件以上 −15%、10件以上 −30%。", discLbl: "まとめ割", fromPre: "", fromSuf: "〜", f13: "星1〜3", fAll: "すべて", stepLbl: "口コミ", stepH: "どの口コミを削除しますか？", stepSub: "削除したい口コミを選択してください。実際に削除された分だけお支払いいただきます。", empty: "このフィルターに該当する口コミはありません。", h: "口コミを自動で探す", sub: "店舗名で検索すると、最新のGoogle口コミを読み込みます。削除したい口コミにチェックを入れてください。", ph: "店舗・会社名", btn: "検索", loading: "口コミを読み込み中…", none: "該当する口コミが見つかりません。下にリンクを貼り付けてください。", err: "口コミを読み込めませんでした。下にリンクを貼り付けてください。", old: "4週間以上前", noText: "本文なし", ntLbl: "ソフトウェア · 成功率99% · {price}（削除成功時のみ）", info4: "米国の古い口コミと本文のない口コミ：専用ソフトウェアのみ — 1件 {nt}。まず削除が可能かを当社で確認します。決済は口コミが削除された後のみです。削除できなかった場合、お支払いは一切ありません。", rowNt: "ソフトウェア · 削除成功時のみ", ntNote: "ソフトウェア対応分も、お支払いは削除後です。まずお客様の口コミで削除が可能かを当社で確認します。ダッシュボードにお支払い方法が登録されていれば、すぐに開始します。決済は削除された後のみで、削除できなかった場合はお支払いは一切ありません。", or: "またはリンクを手動で貼り付け", change: "別のプロフィール", pickProfile: "どのプロフィールですか？", selected: "件選択", swInfo: "ソフトウェアが必要な理由", swK: "ソフトウェアが必要な理由", swH: "この口コミはGoogleが手作業で削除しません", swP1: "米国の古い口コミと、本文のない星のみの評価は、通常Googleが手作業で削除することはありません。その他の国の古い口コミについては、まず法的な申し立てを行い、90%以上が削除されます。それでも残ったものは、専用ソフトウェアでしか削除できません。", swP2: "現時点でのお支払いはありません。まずソフトウェアでの削除が可能かを当社で確認します。決済は口コミが削除された後のみで、ダッシュボードに登録したお支払い方法に請求されます。", swF1: "成功率99%", swF2: "決済は削除成功後のみ", swF3: "削除できなければお支払いなし", swOk: "わかりました" },
  sv: { vfyNote: "För omdömen med 4 eller 5 stjärnor ber vi efter beställningen om ett kort ägarbevis (t.ex. registreringsbevis) – så att ingen kan få ett annat företags bra omdömen borttagna. Ladda upp i din översikt; kontrollen tar sekunder.", swChip: "Chans till borttagning 99 % · {price} bara vid lyckat resultat", qPh: "Sök på recensentens namn …", noMatch: "Inget inläst omdöme matchar ”{q}”.", notListed: "Omdömet finns inte i listan? Lägg till länken", manualH: "Hittar du inte profilen? Inga problem.", manualNote: "Klistra in länkarna till omdömena som ska bort. Vi granskar dem och hör av oss via e-post.", linksTile: "Hittar du inte profilen? Ange länkar till omdömena", nudge1: "En till för {pct} % rabatt!", nudgeN: "{n} till för {pct} % rabatt!", ch90: "Chans till borttagning ca 90 %", ch50: "Chans till borttagning över 90 %", rowNew: "upp till 4 veckor", infoH: "Chans att lyckas & pris", info1: "Omdömen upp till 4 veckor gamla: ca. 90 % chans — {base} per omdöme.", info2: "Äldre omdömen (utanför USA): först juridisk anmälan, över 90 % chans — {old} per omdöme.", info3: "Mängdrabatt: från 3 omdömen −10 %, från 5 −15 %, från 10 −30 %.", discLbl: "Mängdrabatt", fromPre: "från ", fromSuf: "", f13: "1–3 stjärnor", fAll: "Alla", stepLbl: "Omdömen", stepH: "Vilka omdömen ska bort?", stepSub: "Välj de omdömen som ska tas bort. Du betalar bara för de som faktiskt raderas.", empty: "Inga omdömen i det här filtret.", h: "Hitta dina omdömen automatiskt", sub: "Sök ditt företag – vi laddar dina senaste Google-omdömen. Bocka i de som ska bort.", ph: "Företagets namn", btn: "Sök", loading: "Laddar omdömen …", none: "Inga passande omdömen hittades. Klistra in länkarna manuellt nedan.", err: "Omdömena kunde inte laddas – klistra in länkarna nedan.", old: "äldre än 4 veckor", noText: "utan text", ntLbl: "Programvara · 99 % · {price} (bara vid lyckat resultat)", info4: "Äldre omdömen från USA och omdömen utan text: bara med specialprogramvara — {nt} per omdöme. Vi kontrollerar först att borttagning är möjlig. Du debiteras först när omdömet är borttaget. Lyckas det inte betalar du ingenting.", rowNt: "programvara · bara vid lyckat resultat", ntNote: "Även programvarufall betalar du först efter borttagning. Vi kontrollerar först att borttagning är möjlig för ditt omdöme. Så fort ett betalsätt är sparat i din dashboard sätter vi igång. Du debiteras först när omdömet är borttaget – lyckas det inte betalar du ingenting.", or: "Eller klistra in länkar manuellt", change: "Annan profil", pickProfile: "Vilken profil är din?", selected: "valda", swInfo: "Varför programvara?", swK: "Varför programvara?", swH: "Google tar inte bort det här omdömet manuellt", swP1: "Äldre omdömen från USA och betyg med bara stjärnor utan text tar Google oftast inte bort manuellt. För äldre omdömen från andra länder gör vi först juridiska anmälningar, som tar bort över 90 %. Det som blir kvar kan bara tas bort med specialprogramvara.", swP2: "Du betalar ingenting nu. Vi kontrollerar först att borttagning med programvara är möjlig för ditt omdöme. Först när omdömet är borttaget debiteras betalsättet du sparat i din dashboard.", swF1: "99 % chans att lyckas", swF2: "Debitering först efter borttagning", swF3: "Inte borttaget? Du betalar ingenting", swOk: "Uppfattat" },
  da: { vfyNote: "Ved anmeldelser med 4 eller 5 stjerner beder vi efter bestillingen om et kort ejerbevis (fx CVR-udskrift) – så ingen kan få en anden virksomheds gode anmeldelser fjernet. Upload i dit dashboard; kontrollen tager sekunder.", swChip: "Chance for fjernelse 99 % · {price} kun ved succes", qPh: "Søg på anmelderens navn …", noMatch: "Ingen indlæst anmeldelse matcher »{q}«.", notListed: "Er anmeldelsen ikke på listen? Tilføj linket", manualH: "Kan du ikke finde profilen? Intet problem.", manualNote: "Indsæt links til de anmeldelser, der skal fjernes. Vi tjekker dem og vender tilbage på e-mail.", linksTile: "Kan du ikke finde profilen? Indtast links til anmeldelserne", nudge1: "Én mere for {pct} % rabat!", nudgeN: "{n} mere for {pct} % rabat!", ch90: "Chance for fjernelse ca. 90 %", ch50: "Chance for fjernelse over 90 %", rowNew: "op til 4 uger", infoH: "Succesrate & pris", info1: "Anmeldelser op til 4 uger gamle: ca. 90 % succesrate — {base} pr. anmeldelse.", info2: "Ældre anmeldelser (uden for USA): først juridisk indberetning, over 90 % succesrate — {old} pr. anmeldelse.", info3: "Mængderabat: fra 3 anmeldelser −10 %, fra 5 −15 %, fra 10 −30 %.", discLbl: "Mængderabat", fromPre: "fra ", fromSuf: "", f13: "1–3 stjerner", fAll: "Alle", stepLbl: "Anmeldelser", stepH: "Hvilke anmeldelser skal væk?", stepSub: "Vælg de anmeldelser, der skal fjernes. Du betaler kun for dem, der faktisk slettes.", empty: "Ingen anmeldelser i dette filter.", h: "Find dine anmeldelser automatisk", sub: "Søg efter din virksomhed – vi henter dine nyeste Google-anmeldelser. Sæt flueben ved dem, der skal væk.", ph: "Virksomhedens navn", btn: "Søg", loading: "Henter anmeldelser …", none: "Ingen passende anmeldelser fundet. Indsæt linkene manuelt nedenfor.", err: "Anmeldelserne kunne ikke hentes – indsæt linkene nedenfor.", old: "ældre end 4 uger", noText: "uden tekst", ntLbl: "Software · 99 % · {price} (kun ved succes)", info4: "Ældre anmeldelser fra USA og anmeldelser uden tekst: kun med speciel software — {nt} pr. anmeldelse. Vi tjekker først, om fjernelse er mulig. Beløbet trækkes først, når anmeldelsen er fjernet. Lykkes det ikke, betaler du ingenting.", rowNt: "software · kun ved succes", ntNote: "Også softwaresager betaler du først efter fjernelse. Vi tjekker først, om fjernelse er mulig for din anmeldelse. Så snart en betalingsmetode er gemt i dit dashboard, går vi i gang. Beløbet trækkes først, når anmeldelsen er fjernet – lykkes det ikke, betaler du ingenting.", or: "Eller indsæt links manuelt", change: "Anden profil", pickProfile: "Hvilken profil er din?", selected: "valgt", swInfo: "Hvorfor software?", swK: "Hvorfor software?", swH: "Google fjerner ikke denne anmeldelse manuelt", swP1: "Ældre anmeldelser fra USA og bedømmelser med kun stjerner uden tekst fjerner Google som regel ikke manuelt. Ved ældre anmeldelser fra andre lande sender vi først juridiske indberetninger, som fjerner over 90 %. Det, der er tilbage, kan kun fjernes med speciel software.", swP2: "Du betaler ikke noget nu. Vi tjekker først, om fjernelse med software er mulig for din anmeldelse. Først når anmeldelsen er fjernet, trækkes beløbet på den betalingsmetode, du har gemt i dit dashboard.", swF1: "99 % succesrate", swF2: "Beløbet trækkes først efter fjernelse", swF3: "Ikke fjernet? Du betaler ingenting", swOk: "Forstået" },
  no: { vfyNote: "For anmeldelser med 4 eller 5 stjerner ber vi etter bestillingen om et kort eierbevis (f.eks. firmaattest) – slik at ingen kan få et annet firmas gode anmeldelser fjernet. Last opp i dashbordet; kontrollen tar sekunder.", swChip: "Sjanse for fjerning 99 % · {price} bare ved suksess", qPh: "Søk på anmelderens navn …", noMatch: "Ingen innlastet anmeldelse passer til «{q}».", notListed: "Er anmeldelsen ikke i listen? Legg til lenken", manualH: "Finner du ikke profilen? Ikke noe problem.", manualNote: "Lim inn lenkene til anmeldelsene som skal fjernes. Vi sjekker dem og svarer deg på e-post.", linksTile: "Finner du ikke profilen? Skriv inn lenker til anmeldelsene", nudge1: "Én til for {pct} % rabatt!", nudgeN: "{n} til for {pct} % rabatt!", ch90: "Sjanse for fjerning ca. 90 %", ch50: "Sjanse for fjerning over 90 %", rowNew: "opptil 4 uker", infoH: "Sjanse for å lykkes & pris", info1: "Anmeldelser opptil 4 uker gamle: ca. 90 % sjanse — {base} per anmeldelse.", info2: "Eldre anmeldelser (utenfor USA): først juridisk varsel, over 90 % sjanse — {old} per anmeldelse.", info3: "Mengderabatt: fra 3 anmeldelser −10 %, fra 5 −15 %, fra 10 −30 %.", discLbl: "Mengderabatt", fromPre: "fra ", fromSuf: "", f13: "1–3 stjerner", fAll: "Alle", stepLbl: "Anmeldelser", stepH: "Hvilke anmeldelser skal bort?", stepSub: "Velg anmeldelsene som skal fjernes. Du betaler bare for dem som faktisk slettes.", empty: "Ingen anmeldelser i dette filteret.", h: "Finn anmeldelsene dine automatisk", sub: "Søk etter bedriften din – vi henter de nyeste Google-anmeldelsene. Kryss av for dem som skal bort.", ph: "Bedriftens navn", btn: "Søk", loading: "Henter anmeldelser …", none: "Fant ingen passende anmeldelser. Lim inn lenkene manuelt nedenfor.", err: "Anmeldelsene kunne ikke hentes – lim inn lenkene nedenfor.", old: "eldre enn 4 uker", noText: "uten tekst", ntLbl: "Programvare · 99 % · {price} (bare ved suksess)", info4: "Eldre anmeldelser fra USA og anmeldelser uten tekst: bare med spesialprogramvare — {nt} per anmeldelse. Vi sjekker først om fjerning er mulig. Du belastes først når anmeldelsen er fjernet. Lykkes det ikke, betaler du ingenting.", rowNt: "programvare · bare ved suksess", ntNote: "Også programvaresaker betaler du først etter fjerning. Vi sjekker først om fjerning er mulig for anmeldelsen din. Så snart en betalingsmåte er lagret i dashbordet ditt, setter vi i gang. Du belastes først når anmeldelsen er fjernet – lykkes det ikke, betaler du ingenting.", or: "Eller lim inn lenker manuelt", change: "Annen profil", pickProfile: "Hvilken profil er din?", selected: "valgt", swInfo: "Hvorfor programvare?", swK: "Hvorfor programvare?", swH: "Google fjerner ikke denne anmeldelsen manuelt", swP1: "Eldre anmeldelser fra USA og vurderinger med bare stjerner uten tekst fjerner Google som regel ikke manuelt. For eldre anmeldelser fra andre land sender vi først juridiske varsler, som fjerner over 90 %. Det som blir igjen, kan bare fjernes med spesialprogramvare.", swP2: "Du betaler ingenting nå. Vi sjekker først om fjerning med programvare er mulig for anmeldelsen din. Først når anmeldelsen er fjernet, belastes betalingsmåten du har lagret i dashbordet.", swF1: "99 % suksessrate", swF2: "Belastning først etter fjerning", swF3: "Ikke fjernet? Du betaler ingenting", swOk: "Forstått" },
};
const pickCopy = (code) => PICK_COPY[code] || PICK_COPY.en;
/* Status unter einem per Hand eingefügten Bewertungs-Link */
const LKR_COPY = {
  de: { busy: "Bewertung wird geprüft …", nt: "ohne Text · Spezial-Software", old: "älter als 4 Wochen", recent: "bis 4 Wochen alt", other: "Dieser Link gehört zu einem anderen Google-Profil.", later: "Konnten wir nicht automatisch prüfen – wir prüfen den Link nach der Bestellung." },
  en: { busy: "Checking the review …", nt: "no text · special software", old: "older than 4 weeks", recent: "up to 4 weeks old", other: "This link belongs to a different Google profile.", later: "We couldn't check it automatically – we'll check the link after you order." },
};
const LKR = (code) => LKR_COPY[code] || LKR_COPY.en;
/** Älter als 4 Wochen → ca. 50 % Erfolgschance und Aufpreis (siehe reviewQuote). */
const reviewIsOld = (r) => !!r && r.days >= REVIEW_OLD_DAYS; // 28 Tage = Google „vor 4 Wochen" → zu alt
/** Pause 05.11.2026: ältere (> 4 Wochen) oder textlose Bewertung → nicht wählbar („Wieder verfügbar ab Januar 2027"). */
const reviewPaused = (r) => !!r && isPausedReview({ nt: !reviewHasText(r), days: r.days });
/** „vor 14 Tagen" / „2 weeks ago" — eindeutiger als ein Datum im US-Format. */
function relAge(days, lang) {
  if (!(days >= 0)) return "";
  try {
    const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
    if (days < 14) return rtf.format(-days, "day");
    if (days < 60) return rtf.format(-Math.floor(days / 7), "week"); // wie Google: „vor 4 Wochen" erst ab Tag 28
    if (days < 730) return rtf.format(-Math.round(days / 30), "month");
    return rtf.format(-Math.round(days / 365), "year");
  } catch (e) { return days + " d"; }
}
/** Hinweis auf die nächste Rabattstufe (ab 2 gewählten Bewertungen). */
function discountNudge(n, pk) {
  if (n < 2) return "";
  const next = n < 3 ? [3, 10] : n < 5 ? [5, 15] : n < 10 ? [10, 30] : null;
  if (!next) return "";
  const k = next[0] - n;
  return (k === 1 ? pk.nudge1 : pk.nudgeN).replace("{n}", String(k)).replace("{pct}", String(next[1]));
}


const routerCopy = (code) => ROUTER_COPY[code] || ROUTER_COPY.en;

/* Kopfleiste des Wizards: Logo + „Zur Startseite" als echte Links (crawlbar —
   die Check-Seiten haben sonst im Server-HTML keinen einzigen Link). Im Wizard
   fängt onExit den Klick ab (SPA-Wechsel zur Startseite). Auch App rendert sie
   als Platzhalter, bevor der Wizard gebootet ist. */
export function WizardTop({ homeHref, label, onExit }) {
  const click = onExit ? (e) => { e.preventDefault(); onExit(); } : undefined;
  return (
    <div className="wz-top">
      <div className="wz-top-inner">
        <a href={homeHref} onClick={click} aria-label="RapidRemove"><img className="logo" src={asset("/assets/rapidremove-logo-full.png")} alt="RapidRemove" /></a>
        <a className="back" href={homeHref} onClick={click}><Icon.x size={16} /> {label}</a>
      </div>
    </div>
  );
}

/* Großprofil (16.12.2026): > 500 Bewertungen → Festpreis, kein Express, Dauer 1 Tag–4 Wochen. PayPal/Wise mit Rabatt erlaubt, aber ohne Vorauszahlung
   (Zahlung nach der Löschung). h(n) = Kurzlabel, p = Erklärung, dur = Kurzangabe Dauer, pay* = Rabatt-Pop-up. */
const BIG_COPY = {
  de: { h: (n) => `Großprofil · ${n} Bewertungen`, p: "Profile mit über 500 Bewertungen sind bei Google deutlich aufwändiger zu löschen. Dafür gilt ein eigener Festpreis – bezahlt wird wie immer erst nach der Löschung. Express ist bei Großprofilen nicht möglich. Dauer: 1 Tag bis 4 Wochen.", dur: "1 Tag bis 4 Wochen", payT: "12,5 % sparen – mit Wise oder PayPal?", payD: "Zahlen Sie nach der Löschung per Wise oder PayPal und erhalten Sie 12,5 % Rabatt. Keine Vorauszahlung: Wir starten sofort, bezahlt wird erst, wenn Ihr Profil gelöscht ist.", payNo: "Nein, lieber per Karte zahlen (ohne Rabatt)", payAfter: "Ohne Rabatt hinterlegen Sie eine Zahlungsart – abgebucht wird erst nach der Löschung." },
  en: { h: (n) => `Large profile · ${n} reviews`, p: "Profiles with more than 500 reviews are much harder to delete at Google, so a separate fixed price applies – as always, you only pay after the deletion. Express isn't available for large profiles. Duration: 1 day to 4 weeks.", dur: "1 day to 4 weeks", payT: "Save 12.5% with Wise or PayPal?", payD: "Pay via Wise or PayPal after the removal and get 12.5% off. No advance payment: we start right away and you only pay once your profile is deleted.", payNo: "No, I'd rather pay by card (no discount)", payAfter: "Without the discount you add a payment method – it's only charged after the removal." },
  es: { h: (n) => `Perfil grande · ${n} reseñas`, p: "Los perfiles con más de 500 reseñas son mucho más difíciles de eliminar en Google, por eso se aplica un precio fijo propio; como siempre, solo pagas después de la eliminación. El exprés no está disponible para perfiles grandes. Duración: de 1 día a 4 semanas.", dur: "De 1 día a 4 semanas", payT: "¿Ahorrar un 12,5 % con Wise o PayPal?", payD: "Pague con Wise o PayPal después de la eliminación y obtenga un 12,5 % de descuento. Sin pago por adelantado: empezamos de inmediato y solo paga cuando su perfil esté eliminado.", payNo: "No, prefiero pagar con tarjeta (sin descuento)", payAfter: "Sin descuento deja un método de pago: solo se cobra después de la eliminación." },
  fr: { h: (n) => `Grande fiche · ${n} avis`, p: "Les fiches de plus de 500 avis sont bien plus difficiles à supprimer chez Google : un prix fixe spécifique s'applique – comme toujours, vous ne payez qu'après la suppression. L'express n'est pas disponible pour les grandes fiches. Durée : de 1 jour à 4 semaines.", dur: "De 1 jour à 4 semaines", payT: "Économiser 12,5 % avec Wise ou PayPal ?", payD: "Payez par Wise ou PayPal après la suppression et obtenez 12,5 % de remise. Aucun paiement à l'avance : nous commençons tout de suite et vous ne payez qu'une fois votre fiche supprimée.", payNo: "Non, je préfère payer par carte (sans remise)", payAfter: "Sans remise, vous enregistrez un moyen de paiement – il n'est débité qu'après la suppression." },
  it: { h: (n) => `Profilo grande · ${n} recensioni`, p: "I profili con più di 500 recensioni sono molto più difficili da rimuovere su Google, per questo vale un prezzo fisso dedicato; come sempre paghi solo dopo la rimozione. L'Express non è disponibile per i profili grandi. Durata: da 1 giorno a 4 settimane.", dur: "Da 1 giorno a 4 settimane", payT: "Risparmiare il 12,5 % con Wise o PayPal?", payD: "Paghi con Wise o PayPal dopo la rimozione e ottieni il 12,5 % di sconto. Nessun pagamento anticipato: iniziamo subito e paghi solo quando il profilo è stato rimosso.", payNo: "No, preferisco pagare con carta (senza sconto)", payAfter: "Senza sconto inserisci un metodo di pagamento: l'addebito avviene solo dopo la rimozione." },
  nl: { h: (n) => `Groot profiel · ${n} reviews`, p: "Profielen met meer dan 500 reviews zijn bij Google veel lastiger te verwijderen. Daarom geldt een aparte vaste prijs – zoals altijd betaalt u pas na de verwijdering. Express is niet mogelijk voor grote profielen. Duur: 1 dag tot 4 weken.", dur: "1 dag tot 4 weken", payT: "12,5 % besparen met Wise of PayPal?", payD: "Betaal na de verwijdering via Wise of PayPal en krijg 12,5 % korting. Geen vooruitbetaling: we starten meteen en u betaalt pas als uw profiel verwijderd is.", payNo: "Nee, liever met kaart betalen (zonder korting)", payAfter: "Zonder korting legt u een betaalmethode vast – die wordt pas na de verwijdering belast." },
  pt: { h: (n) => `Perfil grande · ${n} avaliações`, p: "Perfis com mais de 500 avaliações são muito mais difíceis de eliminar no Google, por isso aplica-se um preço fixo próprio – como sempre, só paga depois da eliminação. O expresso não está disponível para perfis grandes. Duração: de 1 dia a 4 semanas.", dur: "De 1 dia a 4 semanas", payT: "Poupar 12,5 % com Wise ou PayPal?", payD: "Pague com Wise ou PayPal depois da eliminação e receba 12,5 % de desconto. Sem pagamento antecipado: começamos de imediato e só paga quando o seu perfil estiver eliminado.", payNo: "Não, prefiro pagar com cartão (sem desconto)", payAfter: "Sem desconto, regista um método de pagamento – só é cobrado depois da eliminação." },
  ja: { h: (n) => `大規模プロフィール・クチコミ${n}件`, p: "クチコミが500件を超えるプロフィールはGoogleでの削除が非常に難しいため、専用の固定料金となります。お支払いはこれまでどおり削除完了後です。大規模プロフィールではエクスプレスはご利用いただけません。 所要期間：1日〜4週間。", dur: "1日〜4週間", payT: "WiseまたはPayPalで12.5%お得に？", payD: "削除完了後にWiseまたはPayPalでお支払いいただくと12.5%割引になります。前払いは不要です。すぐに作業を開始し、プロフィールの削除が完了してからのお支払いです。", payNo: "いいえ、カードで支払います（割引なし）", payAfter: "割引なしの場合はお支払い方法をご登録いただき、削除完了後に請求されます。" },
  sv: { h: (n) => `Stor profil · ${n} omdömen`, p: "Profiler med fler än 500 omdömen är betydligt svårare att ta bort hos Google, därför gäller ett eget fast pris – som alltid betalar du först efter borttagningen. Express är inte möjligt för stora profiler. Tid: 1 dag till 4 veckor.", dur: "1 dag till 4 veckor", payT: "Spara 12,5 % med Wise eller PayPal?", payD: "Betala med Wise eller PayPal efter borttagningen och få 12,5 % rabatt. Ingen förskottsbetalning: vi börjar direkt och du betalar först när din profil är borttagen.", payNo: "Nej, jag betalar hellre med kort (utan rabatt)", payAfter: "Utan rabatt lägger du in ett betalsätt – det debiteras först efter borttagningen." },
  da: { h: (n) => `Stor profil · ${n} anmeldelser`, p: "Profiler med over 500 anmeldelser er markant sværere at fjerne hos Google, derfor gælder en særskilt fast pris – som altid betaler du først efter fjernelsen. Ekspres er ikke muligt for store profiler. Varighed: 1 dag til 4 uger.", dur: "1 dag til 4 uger", payT: "Spar 12,5 % med Wise eller PayPal?", payD: "Betal med Wise eller PayPal efter fjernelsen og få 12,5 % rabat. Ingen forudbetaling: vi starter med det samme, og du betaler først, når din profil er fjernet.", payNo: "Nej, jeg betaler hellere med kort (uden rabat)", payAfter: "Uden rabat registrerer du en betalingsmetode – den trækkes først efter fjernelsen." },
  no: { h: (n) => `Stor profil · ${n} omtaler`, p: "Profiler med over 500 omtaler er mye vanskeligere å fjerne hos Google, derfor gjelder en egen fastpris – som alltid betaler du først etter fjerningen. Ekspress er ikke mulig for store profiler. Varighet: 1 dag til 4 uker.", dur: "1 dag til 4 uker", payT: "Spare 12,5 % med Wise eller PayPal?", payD: "Betal med Wise eller PayPal etter fjerningen og få 12,5 % rabatt. Ingen forskuddsbetaling: vi starter med en gang, og du betaler først når profilen er fjernet.", payNo: "Nei, jeg betaler heller med kort (uten rabatt)", payAfter: "Uten rabatt registrerer du en betalingsmåte – den belastes først etter fjerningen." },
};
const bigCopy = (lc) => BIG_COPY[lc] || BIG_COPY.en;

function Wizard({ initialName, initialProfile, initialResume, leadSource, initialReviews, onExit, onOrm, onDeindex, onSelectProfile }) {
  const { t, lang } = useLang();
  const w = t.wizard;
  const wm = WZ_MISC[t.code] || WZ_MISC.en;
  const wr = WZ_REASON[t.code] || WZ_REASON.en;
  const [reason, setReason] = React.useState("");
  const wh = WZ_HEARD[t.code] || WZ_HEARD.en;
  const [heard, setHeard] = React.useState("");
  // Geist (neues Design: Übersicht + Fortschrittsbalken) einmalig nachladen.
  React.useEffect(() => {
    if (!document.querySelector(`link[href="${BP_FONT}"]`)) {
      const l = document.createElement("link"); l.rel = "stylesheet"; l.href = BP_FONT; document.head.appendChild(l);
    }
  }, []);
  const nil = NOT_IN_LIST[t.code] || NOT_IN_LIST.en;
  const conv = convFor(t.code);
  const p0 = profileFor(lang);
  let p = bfProfileStr(p0); // Black Friday −25 % (nur bis 29.11.). Profil-Preise: nach der Profil-Auswahl ggf. Premium-Branche (siehe unten, profPrem)
  // „Weitermachen": gespeicherter Stand (geprüftes Profil + Schritt + Auswahlen +
  // Kontaktdaten). Ist er gesetzt, startet der Wizard GENAU dort wieder.
  const R = (initialResume && initialResume.placeId) ? initialResume : null;
  // Mit einem in der Live-Suche gewählten Profil starten wir direkt auf der
  // Machbarkeits-Karte (Schritt 3 / Index 2) – ohne erneute Profilsuche.
  const [step, setStep] = React.useState(R ? R.step : (initialProfile ? 1 : 0));
  const [name, setName] = React.useState(R ? (R.name || "") : (initialName || ""));
  const [candidates, setCandidates] = React.useState(() =>
    R ? (R.candidates || []) : (initialProfile ? [{ ...initialProfile, id: "p1", primary: true }] : makeCandidates(initialName, lang)));
  const [phase, setPhase] = React.useState(R ? "found" : (initialProfile ? "checking" : "searching")); // searching | found | checking
  const [confetti, setConfetti] = React.useState(false);
  const [profileLink, setProfileLink] = React.useState("");
  const [multi, setMulti] = React.useState(R ? !!R.multi : (initialProfile ? false : true));
  const [selectedId, setSelectedId] = React.useState(R ? (R.selectedId || "p1") : "p1");
  const [service, setService] = React.useState(R ? (R.service ?? null) : null);
  const [express, setExpress] = React.useState(R ? !!R.express : false);
  // Preismodell 2: Express für die 250er-Bewertungen (eigener Schritt „Wie schnell?" zwischen Bewertungen und Kasse).
  const [rvx, setRvx] = React.useState(R ? !!R.rvx : false);
  const [tempoOn, setTempoOn] = React.useState(false);
  // Admin-Schalter (20.10.2026): Express aus → Option „Gerade nicht verfügbar …", Auswahl zurücksetzen.
  const xAvail = useExpressOn() !== false;
  const dur = useDurations(); // Löschdauer Standard je Preisstufe (Admin → Express & Löschdauer)
  React.useEffect(() => { if (!xAvail && rvx) setRvx(false); }, [xAvail]); // eslint-disable-line react-hooks/exhaustive-deps
  // Express-Zeitfenster (07.12.2026): Profil-Express nur 00:00–20:00 Wiener Zeit – außerhalb ausgegraut und abgewählt.
  const xHours = useExpressHours();
  React.useEffect(() => { if (!xHours && express) setExpress(false); }, [xHours]); // eslint-disable-line react-hooks/exhaustive-deps
  // Schutz-Frage Ja/Nein (live seit 09.11.2026): erst Ja/Nein, bei Ja Abo-Karte (Jahresabo vorausgewählt), bei Nein direkt zur Kasse.
  const [askOn] = React.useState(() => { readSchutzfrageParam(); try { return sessionStorage.getItem("rr_schutzfrage") !== "0"; } catch (e) { return true; } });
  const [protection, setProtection] = React.useState(R ? (R.protection === "monitor" ? "monthly" : (R.protection ?? null)) : (askOn ? null : "yearly")); // null | monthly | yearly | lifetime — mit Schutz-Frage nichts vorausgewählt, sonst Jahresabo (Entscheidung 06.11.2026; monitor nur Bestand)
  const [protAsk, setProtAsk] = React.useState(!askOn || (R && R.protection) ? "yes" : null); // Schutz-Schritt: null = Frage Ja/Nein, "yes" = Schutz-Optionen sichtbar
  const [aboBill, setAboBill] = React.useState(protection === "monthly" ? "monthly" : "yearly"); // Umschalter der Abo-Karte (Schutz-Schritt neu)
  // Schutz-Schritt: offener Info-Tooltip. Hier auf Komponentenebene (Steps werden via Body() inline gerendert → Hooks müssen stabil sein).
  const [ptInfo, setPtInfo] = React.useState(null);
  React.useEffect(() => {
    if (!ptInfo) return;
    const close = () => setPtInfo(null);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [ptInfo]);
  const [contact, setContact] = React.useState(R && R.contact ? R.contact : { name: "", email: "", phone: "", company: initialName || "", url: "" });
  const [errors, setErrors] = React.useState({});
  const [processing, setProcessing] = React.useState(false);
  const [payAsk, setPayAsk] = React.useState(false); // Rabatt-Pop-up (Wise/PayPal) vor dem Absenden
  const [payDisc, setPayDisc] = React.useState({ reviews: true, profiles: true }); // Admin → Einstellungen: −10 % je Kategorie
  React.useEffect(() => { fetchPayDiscount().then(setPayDisc).catch(() => {}); }, []);
  const [dupOrder, setDupOrder] = React.useState(null); // Bewertung(en) bereits beauftragt → { orders, items }
  const [agbOk, setAgbOk] = React.useState(false);
  const [faggOk, setFaggOk] = React.useState(false); // § 18 FAGG: vorzeitiger Leistungsbeginn / Widerrufsverzicht
  const [riskOk, setRiskOk] = React.useState(false); // Risikohinweis: Google kann Bewertungen wiederherstellen (nur für Bewertungs-Aufträge)
  const [orderId] = React.useState(() => "RR-" + Math.floor(100000 + Math.random() * 899999));
  const [checkId] = React.useState(() => "CHK-" + Math.floor(100000 + Math.random() * 899999));
  // EINE Ereignis-ID für den Gratis-Check, geteilt zwischen Browser-Pixel und
  // dem serverseitigen Lead der Conversions API. Ohne identische ID zählt Meta
  // denselben Check zweimal statt ihn zu deduplizieren.
  const [leadEventId] = React.useState(() => newEventId());
  // Erste Seite (Router): nur zeigen, wenn der Wizard OHNE Profil/Namen geöffnet wurde
  // (generischer „Gratis-Check"). Mit Hero-Suche bleibt der Lösch-Flow unverändert.
  const rc = routerCopy(t.code);
  const [routed, setRouted] = React.useState(R ? true : (!!(initialName && initialName.trim()) || !!initialProfile));
  const [pressMode, setPressMode] = React.useState(false);
  // Produkt „Einzelne Bewertungen löschen" (außerhalb DACH). Eigener Zweig:
  // Links sammeln → direkt in den Checkout, ohne Profilsuche/Schutz.
  const [reviewMode, setReviewMode] = React.useState(false);
  // Je Bewertung ENTWEDER der Teilen-Link ODER Name + Bewertungstext (Alternative,
  // wenn der Kunde den Link nicht findet — beides zusammen identifiziert eindeutig).
  const [reviewItems, setReviewItems] = React.useState([{ url: "", name: "", text: "", alt: false }]);
  const [reviewErr, setReviewErr] = React.useState("");
  const rv = reviewCopy(t.code);
  // Auswahl per SerpApi (nur wenn das ops-Backend einen SERPAPI_KEY hat).
  const pk = pickCopy(t.code);
  const [pickOn, setPickOn] = React.useState(false);
  const [pickQ, setPickQ] = React.useState("");
  const [pickPhase, setPickPhase] = React.useState("idle"); // idle | searching | cands | loading | list | error
  const [pickCands, setPickCands] = React.useState([]);
  const [pickPlace, setPickPlace] = React.useState(null);
  const [pickReviews, setPickReviews] = React.useState([]);
  const [revShow, setRevShow] = React.useState(false); // Ladeanimation der Bewertungen fertig → Liste zeigen
  React.useEffect(() => { if (pickPhase === "loading" || pickPhase === "idle") setRevShow(false); }, [pickPhase]);
  const [pickSel, setPickSel] = React.useState([]); // ausgewählte Bewertungen (Objekte)
  const [pickFilter, setPickFilter] = React.useState("low"); // low = 1–3 Sterne | all
  const [pickQ2, setPickQ2] = React.useState(""); // Suche nach Bewertername in der Auswahl
  const [showManual, setShowManual] = React.useState(false); // „Bewertung nicht in der Liste?"
  React.useEffect(() => {
    if (!reviewMode || pickOn || !placesEnabled()) return;
    let alive = true;
    reviewsPickerEnabled().then((on) => { if (alive && on) setPickOn(true); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewMode]);
  const pickSearch = async () => {
    const q = pickQ.trim(); if (!q) return;
    setPickPhase("searching"); setPickPlace(null); setPickReviews([]);
    let list = [];
    try { list = await searchProfiles(q, lang); } catch (e) { list = []; }
    list = list.filter((c) => c.placeId);
    if (!list.length) { setPickPhase("error"); return; }
    if (list.length === 1) { pickLoad(list[0]); return; }
    setPickCands(list.slice(0, 4)); setPickPhase("cands");
  };
  const pickLoad = async (c) => {
    setPickPlace(c); setPickPhase("loading");
    try {
      const rs = await fetchProfileReviews(c.placeId, lang);
      // in Frage kommende zuerst, darin die schlechtesten zuerst
      rs.sort((a, b) => (reviewPaused(a) - reviewPaused(b)) || (a.rating - b.rating) || (a.days - b.days)); // wählbare zuerst (Pause), dann schlechteste, darin neueste
      setPickReviews(rs); setPickPhase("list");
    } catch (e) { setPickPhase("error"); }
  };
  const [swInfo, setSwInfo] = React.useState(false); // Info-Sheet „Warum Software?"
  const [priceInfo, setPriceInfo] = React.useState(false); // Pop-up „Erfolgschance & Preis"
  const [fpInfo, setFpInfo] = React.useState(false); // Pop-up „Wann gilt der Festpreis?" (Profil-Löschung nur mit Inhaberzugang)
  // Am Handy: Sheets am Griff (oder ganz oben) nach unten wegwischen.
  const swRef = React.useRef(null), piRef = React.useRef(null);
  useSwipeClose(swRef, swInfo, () => setSwInfo(false));
  useSwipeClose(piRef, priceInfo, () => setPriceInfo(false));
  // Per Hand eingefügte Bewertungs-Links auflösen (Sterne, Text, Alter) → Preis stimmt schon vor der Kasse
  const resKey = (reviewItems || []).map((it) => (it.alt ? "" : String(it.url || "").trim())).join("|");
  React.useEffect(() => {
    const pid = (selected && selected.placeId) || "";
    (reviewItems || []).forEach((it) => {
      const u = String(it.url || "").trim();
      if (it.alt || !/^https?:\/\/\S{8,}$/i.test(u) || (it.res && it.res.u === u)) return;
      setReviewItems((items) => items.map((x) => (String(x.url || "").trim() === u ? { ...x, res: { u, busy: true } } : x)));
      findReviewByLink(pid, u, lang)
        .then((rv) => setReviewItems((items) => items.map((x) => (String(x.url || "").trim() === u ? { ...x, res: { u, ok: true, name: rv.name || "", text: rv.text || "", rating: rv.rating || 0, days: rv.days } } : x))))
        .catch((e) => setReviewItems((items) => items.map((x) => (String(x.url || "").trim() === u ? { ...x, res: { u, fail: (e && e.code) || "fetch" } } : x))));
    });
  }, [resKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const pickToggle = (r) => {
    setReviewErr("");
    if (reviewPaused(r) && !pickSel.some((x) => x.id === r.id)) return; // pausiert – nicht wählbar
    setPickSel((sel) => sel.some((x) => x.id === r.id) ? sel.filter((x) => x.id !== r.id) : [...sel, r]);
  };
  // Profil-Fluss: in Schritt 5 die Bewertungen des gewählten Profils laden (einmal je Profil).
  const revLoadedFor = React.useRef("");
  // Einstieg „Einzelne Bewertungen" (Deep-Link ?start=reviews, Router-Kachel):
  // KEINE eigene Link-Eingabe mehr — normaler Profil-Fluss (Name → Profil), danach
  // wird in Schritt 4 automatisch „Einzelne Bewertungen löschen" gewählt und die
  // Bewertungsauswahl geöffnet. Ob das Produkt geht, entscheidet das Profil-Land.
  const [wantReviews, setWantReviews] = React.useState(false);
  const autoReviewsDone = React.useRef(false);
  const svcPickRef = React.useRef(false); // Leistung: Doppel-Tipp verhindern
  const [coHow, setCoHow] = React.useState(false); // Kasse: „Wie wird abgerechnet?" aufgeklappt
  const startReviewsFlow = () => { setWantReviews(true); setRouted(true); };
  React.useEffect(() => {
    if (initialReviews) startReviewsFlow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [unsureStep, setUnsureStep] = React.useState(0);
  const [pressData, setPressData] = React.useState({ urls: [""], email: "", desc: "", orm: "" });
  const [pressDone, setPressDone] = React.useState(false);
  const checkSent = React.useRef(false);
  const checkedRef = React.useRef(R ? R.placeId : null); // Schlüssel des zuletzt geprüften Profils — keine Wiederholung bei gleicher Wahl
  const bodyRef = React.useRef(null);
  // Info-Sheet / Rabatt-Pop-up offen → Hintergrund (Wizard-Body + Seite) nicht mehr scrollbar, Position bleibt erhalten.
  React.useEffect(() => {
    if (!swInfo && !payAsk && !priceInfo && !fpInfo) return;
    const el = bodyRef.current, html = document.documentElement, body = document.body;
    const prev = [el && el.style.overflow, html.style.overflow, body.style.overflow, body.style.overscrollBehavior];
    if (el) el.style.overflow = "hidden";
    html.style.overflow = "hidden"; body.style.overflow = "hidden"; body.style.overscrollBehavior = "none";
    // Ist die Seite am Handy hineingezoomt (Pinch/iOS-Auto-Zoom), sitzt ein fixes Pop-up im „großen" Layout und ragt über
    // den Rand. Dann das Pop-up genau auf den sichtbaren Bereich (visualViewport) legen.
    const vv = window.visualViewport;
    const fit = () => document.querySelectorAll(".sw-sheet-w,.pay-ask-w").forEach((w) => {
      if (!vv || vv.scale <= 1.01) { ["left", "top", "width", "height", "right", "bottom"].forEach((k) => { w.style[k] = ""; }); return; }
      Object.assign(w.style, { left: vv.offsetLeft + "px", top: vv.offsetTop + "px", width: vv.width + "px", height: vv.height + "px", right: "auto", bottom: "auto" });
    });
    const raf = requestAnimationFrame(fit);
    if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", fit); }
    return () => {
      cancelAnimationFrame(raf); if (vv) { vv.removeEventListener("resize", fit); vv.removeEventListener("scroll", fit); }
      if (el) el.style.overflow = prev[0] || ""; html.style.overflow = prev[1] || ""; body.style.overflow = prev[2] || ""; body.style.overscrollBehavior = prev[3] || "";
    };
  }, [swInfo, payAsk, priceInfo, fpInfo]);
  // Live-Suche in Schritt 1 (wie in der Kopfzeile): tippen schlägt echte Profile vor.
  const [sug, setSug] = React.useState([]);
  const [acOpen, setAcOpen] = React.useState(false);
  const acRef = React.useRef(null);
  const nameRef = React.useRef(null);

  React.useEffect(() => { if (bodyRef.current) window.scrollTo({ top: 0, behavior: "smooth" }); }, [step]);

  // Schritt 4 (Leistung) wird immer ohne Vorauswahl betreten — auch beim Zurückkommen.
  React.useEffect(() => { if (step === 3) setService(null); }, [step]);

  // GTM-/dataLayer-Funnel-Events. initiate_checkout beim Öffnen des Wizards
  // (= Aufruf der Profil-prüfen-Ansicht); die Schritt-Events einmalig pro Sitzung.
  const gtmFired = React.useRef({});
  React.useEffect(() => { gtmPush("initiate_checkout"); }, []);
  React.useEffect(() => {
    if (step === 3 && !gtmFired.current.check_profile) { gtmFired.current.check_profile = true; gtmPush("check_profile"); updateCheckStep(2); }  // „Schritt 4" (Leistung/Preis gesehen)
    if (step === 5 && !gtmFired.current.add_to_cart) { gtmFired.current.add_to_cart = true; gtmPush("add_to_cart"); updateCheckStep(3); }        // „Schritt 6" (Checkout erreicht)
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps

  // Autofokus auf das Namensfeld nur am Desktop — am Handy soll sich die Tastatur
  // nicht ungefragt öffnen (sie erscheint erst, wenn man das Feld antippt).
  React.useEffect(() => {
    if (step !== 0 || !nameRef.current) return;
    if (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(max-width: 620px)").matches) return;
    nameRef.current.focus();
  }, [step]);

  // Von der Startseite mit konkretem Profil: kurze Prüf-Animation, dann Schritt 3 (Bestätigen) + Konfetti.
  React.useEffect(() => {
    if (initialProfile) {
      // Profil aus der Live-Suche der Startseite: die Prüfung startet jetzt.
      trackLead(leadSource);
      const id = setTimeout(() => {
        checkedRef.current = initialProfile.placeId || initialProfile.name;
        persistCheck(initialProfile); // mit konkretem Profil gestartet → Prüfung zählen
        go(3); // eindeutiges Profil → Schritt 3 entfällt, direkt zu Schritt 4
        setPhase("found");
        setConfetti(true);
        setTimeout(() => setConfetti(false), 3000);
      }, 2400);
      return () => clearTimeout(id);
    }
    if (initialName && initialName.trim()) { startSearch(initialName, leadSource); }
    // eslint-disable-next-line
  }, []);

  // Entprellte Profilvorschläge, solange wir auf Schritt 1 (Namenseingabe) sind.
  React.useEffect(() => {
    if (step !== 0) { setSug([]); return; }
    const q = (name || "").trim();
    if (q.length < 2) { setSug([]); return; }
    let alive = true;
    const id = setTimeout(() => {
      searchProfiles(q, lang).then((r) => { if (alive) setSug(r || []); }).catch(() => { if (alive) setSug([]); });
    }, 280);
    return () => { alive = false; clearTimeout(id); };
  }, [name, lang, step]);
  React.useEffect(() => {
    const onDoc = (e) => { if (acRef.current && !acRef.current.contains(e.target)) setAcOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const selected = candidates.find((c) => c.id === selectedId) || candidates[0];
  // Profil-Löschung nach Branche (06.11.2026): Premium-Branche +25 % (559 € / $619, Neustart 1.059 € / $1.189) für Neukunden.
  // Sofort-Schätzung aus der Google-Kategorie, dann bestätigt der Server (/price-quote, mit E-Mail: Bestandskunden alter Preis).
  // Den verbindlichen Betrag legt der Server bei der Bestellung selbst fest.
  const selPid = (selected && selected.placeId) || "", selPtype = (selected && selected.ptype) || "";
  const profPremGuess = !!(selected && (selected.ptype || (Array.isArray(selected.types) && selected.types.length)) && isPremiumIndustry(industryOf(selected.ptype, selected.types)));
  const [profPremSrv, setProfPremSrv] = React.useState(null);
  // Großprofil (16.12.2026): > 500 Bewertungen → Festpreis. Sofort aus der Places-Suche, dann bestätigt der Server (Google-Anzahl).
  const selRc = selected && Number.isFinite(Number(selected.reviews)) ? Number(selected.reviews) : null;
  const [profBigSrv, setProfBigSrv] = React.useState(null);
  const [profRcSrv, setProfRcSrv] = React.useState(null);
  const emP = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(contact.email || "").trim()) ? String(contact.email).trim().toLowerCase() : "";
  React.useEffect(() => {
    setProfPremSrv(null); setProfBigSrv(null); setProfRcSrv(null);
    if (!selPid && !selPtype) return undefined;
    let live = true;
    const tm = setTimeout(() => { fetchPriceQuote({ placeId: selPid, placeType: selPtype, placeTypes: (selected && selected.types) || [], email: emP, reviews: selRc }).then((q) => { if (live && q) { setProfPremSrv(q.pp); setProfBigSrv(q.big); setProfRcSrv(q.rc); } }); }, emP ? 400 : 0);
    return () => { live = false; clearTimeout(tm); };
  }, [selPid, selPtype, emP]); // eslint-disable-line react-hooks/exhaustive-deps
  const profPrem = profPremSrv == null ? profPremGuess : profPremSrv;
  const profBig = profBigSrv == null ? isBigProfile(selRc) : profBigSrv;
  const profRc = profRcSrv != null ? profRcSrv : selRc;
  const bg = bigCopy(lang);
  const bigBul = (arr) => (profBig && Array.isArray(arr) ? arr.map((x) => (/24/.test(String(x)) ? bg.dur : x)) : arr);
  p = profBig ? { ...p0, ...profileBigStr(lang) } : profPrem ? { ...p0, ...profilePricesStr(lang, true) } : bfProfileStr(p0);
  // Express gibt es bei Großprofilen nicht (dazu das Zeitfenster, derzeit rund um die Uhr).
  const xOk = xHours && !profBig;
  React.useEffect(() => { if (profBig && express) setExpress(false); }, [profBig]); // eslint-disable-line react-hooks/exhaustive-deps
  // Land des Google-Profils (Adresse) → Verfahren je Bewertung (alte US-Bewertungen mit Text = Software).
  const revPlace = pickPlace || selected || null;
  const revCountry = (revPlace && revPlace.cc) || addrCountry((revPlace && revPlace.addr) || "");
  // Bewertungs-Produkt: Währung nach Land des Profils (US-Profil → $, sonst €), nicht nach Website-Sprache. Zahlen sind gleich.
  const rl = revCountry ? (revCountry === "US" ? "en" : "de") : lang;
  const revMethod = (r) => reviewMethod({ hasText: reviewHasText(r), days: r && r.days }, revCountry);
  React.useEffect(() => {
    if (step !== 4 || service !== "reviews") return;
    const pid = selected && selected.placeId;
    if (!pid) { setPickPhase("manual"); return; } // Profil nicht gefunden → nur Links eingeben
    if (revLoadedFor.current === pid) return;
    revLoadedFor.current = pid;
    setPickSel([]); setPickFilter("low"); setPickQ2(""); setShowManual(false);
    pickLoad(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, service, selected && selected.placeId]);
  React.useEffect(() => {
    if (!wantReviews || autoReviewsDone.current || step !== 3) return;
    autoReviewsDone.current = true; // nur einmal — „Zurück" aus der Auswahl zeigt Schritt 4 normal
    if (!reviewsAllowedFor(selected, t.code)) return; // DE/AT-Profil: Schritt 4 ohne Bewertungs-Option
    setService("reviews"); setExpress(false); setProtection(null);
    go(4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, wantReviews]);

  // Gewähltes Profil an die App melden → placeId landet als ?p= in der URL (teilbar).
  const selPlaceId = (selected && selected.placeId) || "";
  React.useEffect(() => { if (onSelectProfile) onSelectProfile(selPlaceId); }, [selPlaceId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Fortschritt fürs „Weitermachen" sichern: sobald ein Profil geprüft ist
  // („found"), den GANZEN Stand (Schritt + Auswahlen + Kontaktdaten) lokal
  // speichern — solange die Bestellung noch nicht abgeschickt ist (step < 6).
  React.useEffect(() => {
    if (phase === "found" && selPlaceId && !processing && step < 6) {
      saveWizardSnapshot({
        placeId: selPlaceId, name: (selected && selected.name) || "",
        step, candidates, selectedId, multi, service, express, protection, contact, routed,
      });
    }
  }, [phase, selPlaceId, step, candidates, selectedId, multi, service, express, protection, contact, routed, processing]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Meta-Pixel „Gratis-Check abgeschickt". Sitzt hier, weil der Wizard die
     EINZIGE Stelle ist, durch die jede Prüfung läuft — auch die, die nie über
     App.startWizard kommt: Einstieg über Nav/Sticky/Footer/Preise (öffnet den
     Wizard ohne Namen) und die elf Check-Seiten (/profil-pruefen,
     /en/check-profile, …), die den Wizard direkt rendern.
     `src` benennt das Feld: „hero"/„cta_band" von der Startseite, „wizard" für
     das Namensfeld hier. Leer = kein Lead (z. B. „Weitermachen").
     Bewusst OHNE den eingegebenen Firmennamen. */
  const trackLead = (src) => {
    if (!src) return;
    track("Lead", { content_name: "gratis_check", content_category: src }, leadEventId);
    oaiLead(leadEventId); // OpenAI-Pixel (ChatGPT Ads), dieselbe Ereignis-ID
  };

  const startSearch = (n, src) => {
    const nm = (n != null ? n : name);
    if (!nm.trim()) return; // leeres Feld: keine Prüfung, kein Lead
    trackLead(src === undefined ? "wizard" : src);
    setName(nm);
    setContact((c) => ({ ...c, company: nm }));
    setPhase("searching");
    setStep(1);
    runSearch(nm);
  };

  // Echte Google-Places-Suche; Mindest-Anzeigezeit für die Karten-Animation.
  const runSearch = async (nm) => {
    const minDelay = new Promise((r) => setTimeout(r, 2900)); // Suchanimation (3 Status-Zeilen) ~2,9 s
    let results = null;
    if (placesEnabled()) {
      try { results = await searchProfiles(nm, lang); }
      catch (e) { if (typeof console !== "undefined") console.warn("Places-Suche fehlgeschlagen:", e.message); }
    }
    await minDelay;
    let list;
    if (results && results.length) {
      // Nur die tatsächlich gefundenen Profile zeigen — kein Platzhalter mit dem getippten Titel.
      list = results.slice(0, 4);
    }
    else if (placesEnabled()) list = [{ ...manualCandidate(nm, lang)[0], unverified: true }];
    else list = makeCandidates(nm, lang);
    setCandidates(list);
    setSelectedId(list[0].id);
    setMulti(list.length > 1);
    setPhase("found");
  };

  const go = (n) => setStep(n);

  // Navigation per Wisch (nach links = ein Schritt zurück) und per Klick auf einen erledigten Stepper-Schritt.
  const canStepBack = step > 0 && step < 6 && !processing;

  // Abbruch-Frage (09.11.2026): einmal pro Sitzung, nur bei Leistung (3), Schutz (4) und Kasse (5) –
  // ausgelöst durch „Zur Startseite", Zurück auf der Leistungsseite, 60 s Inaktivität oder Maus verlässt das Fenster.
  const [exitQ, setExitQ] = React.useState(null); // { then, via, step, sent }
  const [exitOther, setExitOther] = React.useState(false);
  const [exitTxt, setExitTxt] = React.useState("");
  const exitOn = (step === 3 || step === 4 || step === 5) && !processing && !reviewMode && !!checkId;
  const askExit = (then, via) => {
    let done = false; try { done = sessionStorage.getItem("rr_exitq") === "1"; } catch (e) {}
    if (!exitOn || exitQ || done) { if (then) then(); return; }
    try { sessionStorage.setItem("rr_exitq", "1"); } catch (e) {}
    setExitOther(false); setExitTxt("");
    setExitQ({ then: then || null, via, step, sent: null });
  };
  const exitRef = React.useRef(askExit); exitRef.current = askExit;
  React.useEffect(() => {
    if (!exitOn) return undefined;
    const IDLE = 60000;
    let tm = setTimeout(() => exitRef.current(null, "idle"), IDLE);
    const reset = () => { clearTimeout(tm); tm = setTimeout(() => exitRef.current(null, "idle"), IDLE); };
    const out = (e) => { if (!e.relatedTarget && e.clientY <= 0) exitRef.current(null, "intent"); };
    const evs = ["pointerdown", "keydown", "scroll", "touchstart"];
    evs.forEach((k) => window.addEventListener(k, reset, { passive: true }));
    document.addEventListener("mouseout", out);
    return () => { clearTimeout(tm); evs.forEach((k) => window.removeEventListener(k, reset)); document.removeEventListener("mouseout", out); };
  }, [exitOn, step]); // eslint-disable-line react-hooks/exhaustive-deps
  const exitSend = (key, text) => {
    if (!exitQ) return;
    submitCheck({ checkId, exitReason: key, exitText: text || undefined, exitStep: exitQ.step, exitVia: exitQ.via }).catch(() => {});
    try { if (typeof window !== "undefined" && window.dataLayer) window.dataLayer.push({ event: "exit_reason", exit_reason: key, exit_step: exitQ.step }); } catch (e) {}
    setExitQ((q) => (q ? { ...q, sent: key } : q));
  };
  const exitClose = (leave) => { const f = exitQ && exitQ.then; setExitQ(null); if (leave && f) f(); };

  // Schriftliches Angebot (09.11.2026): Box in Schritt 4 + Angebots-Kontext an der Kasse.
  const [ofMail, setOfMail] = React.useState(() => (R && R.contact && R.contact.email) || "");
  const [ofRem, setOfRem] = React.useState(false);
  const [ofState, setOfState] = React.useState("idle"); // idle | sending | sent | error | bad
  const [ofRes, setOfRes] = React.useState(null); // { id, validUntil, email }
  const [offerCtx] = React.useState(() => readOfferCtx());
  const sendOffer = async () => {
    const em = ofMail.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(em)) { setOfState("bad"); return; }
    setOfState("sending");
    try {
      const sel = selected || {};
      const r = await requestOffer({
        checkId, email: em, reminders: ofRem, lang: t.code, service: "remove",
        placeId: sel.placeId || "", profile: sel.name || name || "", category: sel.cat || "", addr: sel.addr || "",
        country: String(sel.cc || addrCountry(sel.addr || "") || "").toUpperCase(), rating: sel.rating || "", reviews: Number(sel.reviews) || 0,
        placeType: sel.ptype || "", placeTypes: sel.types || [], source: (() => { try { return attributionPayload().source || ""; } catch (e) { return ""; } })(),
      });
      setOfRes({ id: r.id, validUntil: r.validUntil, email: em });
      setContact((c) => ({ ...c, email: c.email || em }));
      setOfState("sent");
      try { if (window.dataLayer) window.dataLayer.push({ event: "offer_request" }); } catch (e) {}
    } catch (e) { setOfState("error"); }
  };
  const fmtOfferDate = (iso) => { try { return new Intl.DateTimeFormat(t.code === "en" ? "en-GB" : t.code, { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso)); } catch (e) { return String(iso || "").slice(0, 10); } };
  const touchRef = React.useRef(null);
  const onTouchStart = (e) => {
    if (!e.touches || e.touches.length !== 1) { touchRef.current = null; return; }
    touchRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e) => {
    const s = touchRef.current; touchRef.current = null;
    if (!s || !canStepBack) return;
    const tt = e.changedTouches && e.changedTouches[0]; if (!tt) return;
    const dx = tt.clientX - s.x, dy = tt.clientY - s.y;
    // klarer horizontaler Rechtswisch (von links nach rechts, iOS-typisch) = ein Schritt zurück
    if (dx > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) go(step - 1);
  };

  /* pricing */
  // Bewertungs-Produkt: Preis = Anzahl gültiger Links × Stückpreis. Kein
  // Express, kein Schutz — beides gibt es nur beim Profil-Produkt.
  // Bewertungs-Abrechnung: eigener Zweig (reviewMode) ODER im Profil-Fluss in
  // Schritt 4 „Einzelne Bewertungen löschen" gewählt (service === "reviews").
  const revFlow = reviewMode || service === "reviews";
  // Angebot gilt nur für dasselbe Profil + „Profil löschen"/„Neustart" wie im Angebot.
  const offerOk = !!(offerCtx && !revFlow && selected && (!offerCtx.placeId || offerCtx.placeId === selected.placeId) && (offerCtx.service || "remove") === service);
  const reviewList = [
    ...(pickSel || []).map((r) => ({ url: (r.link || "").trim(), name: (r.name || "").trim(), text: (r.text || "").trim(), ...(!reviewHasText(r) ? { nt: true } : reviewIsOld(r) ? (revMethod(r) === "sw" ? { old: true, sw: true } : { old: true }) : {}), ...(r.rating ? { rating: r.rating } : {}), ...(r.days >= 0 ? { days: r.days } : {}) })),
    ...(reviewItems || []).map((it) => {
      // Per Hand eingefügter Link, aufgelöst (Sterne/Text/Alter bekannt) → gleicher Preis wie aus der Liste: ohne Text = Software 300
      const r = !it.alt && it.res && it.res.ok ? it.res : null;
      const base = { url: (it.url || "").trim(), name: (it.name || (r && r.name) || "").trim(), text: (it.text || (r && r.text) || "").trim() };
      if (!r) return base;
      return { ...base, ...(!reviewHasText(r) ? { nt: true } : reviewIsOld(r) ? (revMethod(r) === "sw" ? { old: true, sw: true } : { old: true }) : {}), ...(r.rating ? { rating: r.rating } : {}), ...(r.days >= 0 ? { days: r.days } : {}) };
    }),
  ].filter((it) => it.url || (it.name && (it.text || it.nt)));
  const reviewCount = reviewList.length;
  const pausedN = reviewList.filter((it) => isPausedReview(it)).length; // Pause 05.11.2026 (z. B. per Link eingefügte ältere Bewertung)
  // Preis nach Land × Branche (06.11.2026): Schätzung sofort aus Profil-Land + Google-Kategorie, dann bestätigt der Server
  // (/price-quote, inkl. E-Mail → Bestandskunden zahlen weiter 199). Der Server schreibt den Preis bei der Bestellung ohnehin selbst fest.
  const revPid = (revPlace && revPlace.placeId) || "", revPtype = (revPlace && revPlace.ptype) || "";
  const revTypes = (revPlace && Array.isArray(revPlace.types)) ? revPlace.types : [];
  const freshGuess = revPlace ? freshPriceFor(revCountry, isPremiumIndustry(industryOf(revPtype, revTypes))) : PRICE_V2_FRESH;
  const [freshSrv, setFreshSrv] = React.useState(null);
  const emQ = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(contact.email || "").trim()) ? String(contact.email).trim().toLowerCase() : "";
  React.useEffect(() => {
    setFreshSrv(null);
    if (!revFlow || !revPlace) return undefined;
    let live = true;
    const tm = setTimeout(() => { fetchFreshPrice({ placeId: revPid, placeType: revPtype, placeTypes: revTypes, country: revCountry, email: emQ }).then((v) => { if (live && v) setFreshSrv(v); }); }, emQ ? 400 : 0);
    return () => { live = false; clearTimeout(tm); };
  }, [revFlow, revPid, revPtype, revCountry, emQ]); // eslint-disable-line react-hooks/exhaustive-deps
  const freshUnit = freshSrv || freshGuess;
  const rq = reviewQuote(reviewList, lang, { express: rvx && xAvail, fresh: freshUnit, bf: true });
  const hasX = rq.n250 > 0; // Express nur, wenn mindestens eine 250er-Bewertung im Warenkorb ist
  const servicePriceNum = revFlow
    ? rq.total
    : num(service === "remove" ? p.deletion : p.reset);
  const serviceName = revFlow ? rv.service : (service === "remove" ? w.s4.opt1.t : w.s4.opt2.t);
  const protLabel = protection === "monthly" ? conv.tierMonthlyLabel : protection === "yearly" ? yc(t.code).tier : protection === "monitor" ? conv.tierMonitorLabel : protection === "lifetime" ? conv.tierLifetimeLabel : null;
  const protPriceVal = protection === "monthly" ? p.protMonthly : protection === "yearly" ? p.protYearly : protection === "monitor" ? p.protMonitor : protection === "lifetime" ? p.protLifetime : null;
  const recurringNum = (protection === "monthly" || protection === "monitor" || protection === "yearly") ? num(protPriceVal) : 0;
  const oneTimeTotal = revFlow ? servicePriceNum
    : servicePriceNum + (express ? num(p.express) : 0) + (protection === "lifetime" ? num(p.protLifetime) : 0);
  const leistungTotal = revFlow ? servicePriceNum : servicePriceNum + (express ? num(p.express) : 0);

  const country = lang === "en" || lang === "ja" ? "US" : "DE"; // Währung wie die angezeigten Preise (profileFor: EN + JA → USD) – intern „US" = USD
  // Funnel-Insights: Headline-Preis (z. B. 450/850 €) + Herkunft der Prüfung.
  const checkAmt = num(service === "reset" ? p.reset : p.deletion) || 0;
  // Herkunft: Last-Touch ist die Quelle, die zählt; First-Touch geht als zweite
  // Perspektive mit. Dazu die einzelnen Kampagnenfelder (utm_content trägt den
  // Motivschlüssel, z. B. „B03_melden") — damit im Admin sichtbar wird, welches
  // Motiv die Anfrage gebracht hat, nicht nur aus welchem Kanal sie kam.
  const attr = attributionPayload();
  const checkSource = attr.source;
  // Identifikatoren für die Conversions API. Sie werden IMMER am Datensatz
  // gespeichert (die eigene Datenbank beantwortet „aus welchem Kanal kam der
  // Auftrag" auch ohne Einwilligung — die Daten verlassen das Haus nicht).
  // Ob daraus ein Server-Event an Meta wird, entscheidet allein consentMarketing.
  const capiIds = {
    fbclid: (attr.attribution && attr.attribution.fbclid) || "",
    fbclidTs: (attr.attribution && attr.attribution.fbclid && attr.attribution.ts) || "",
    fbc: fbcFrom(attr.attribution),
    fbp: readFbp(),
    consentMarketing: hasMarketingConsent(),
    eventSourceUrl: typeof window !== "undefined" ? window.location.href.split("#")[0].slice(0, 500) : "",
  };
  const persistCheck = (prof) => {
    if (checkSent.current) return;
    checkSent.current = true;
    // prof kann direkt übergeben werden (State ist asynchron – beim Direkt-Pick/Link
    // ist `selected` noch nicht aktualisiert). Fällt sonst auf `selected` zurück.
    const sp = prof || selected;
    submitCheck({
      checkId, profile: sp ? sp.name : name, category: sp ? (sp.cat || "") : "",
      rating: sp ? (sp.rating || "") : "", reviews: sp ? (sp.reviews || 0) : 0,
      recommend: wantReviews || service === "reviews" ? "reviews" : service, name: name || (sp ? sp.name : ""), country, lang,
      step: 1, amount: checkAmt || undefined, source: checkSource, // Funnel: Stufe 1 + Preis + Quelle
      // Herkunft serverseitig festhalten — im localStorage sieht sie niemand,
      // der die Anfrage bearbeitet.
      sourceFirst: attr.sourceFirst, utmSource: attr.utmSource, utmMedium: attr.utmMedium,
      utmCampaign: attr.utmCampaign, utmContent: attr.utmContent, clickId: attr.clickId,
      referrer: attr.referrer, landing: attr.landing,
      attribution: attr.attribution, attributionFirst: attr.attributionFirst,
      // Conversions API: Klick-/Browser-Kennungen, Einwilligung und die geteilte
      // Ereignis-ID. Der Server sendet daraus das Lead-Ereignis — aber nur,
      // wenn consentMarketing wahr ist.
      ...capiIds, leadEventId,
      // Google-Profil-Bezug → Admin „Geprüfte Profile": klickbarer Maps-Link + Lead-Recherche.
      placeId: sp ? (sp.placeId || "") : "", mapsUri: sp ? (sp.mapsUri || "") : "", addr: sp ? (sp.addr || "") : "",
    }).catch((e) => { if (typeof console !== "undefined") console.warn("Prüfung senden fehlgeschlagen:", e.message); });
  };
  // Bewertungs-Fluss erst nach der Profilprüfung gewählt → Prüfung als „Einzelbewertungen“ markieren
  // (Admin › Geprüfte Profile trennt Profil- und Bewertungs-Prüfungen).
  const revMarked = React.useRef(false);
  React.useEffect(() => {
    if (service !== "reviews" || revMarked.current || !checkSent.current || !checkId) return;
    revMarked.current = true;
    submitCheck({ checkId, recommend: "reviews" }).catch(() => {});
  }, [service, checkId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Funnel-Stufe nachschärfen (nur aufwärts, einmal je Stufe): 2 = Preis gesehen, 3 = Checkout, 4 = Zahlung.
  const stepFired = React.useRef({});
  const updateCheckStep = (n) => {
    if (!checkId || stepFired.current[n]) return;
    stepFired.current[n] = true;
    submitCheck({ checkId, step: n }).catch(() => {});
  };
  const proceedFromSearch = () => {
    persistCheck();
    if (selected) setContact((c) => ({ ...c, company: selected.name }));
    // Schritt 3 (Bestätigen) NUR bei unklar identifiziertem Profil.
    if (selected && selected.unverified) { go(2); return; }
    // Löschbarkeit wurde in der Suchanimation schon „geprüft" → direkt zur Leistung.
    checkedRef.current = selected ? (selected.placeId || selected.name) : "";
    go(3);
  };
  // „Profil ist nicht in der Liste": mit dem getippten Namen weiter zu Schritt 3 (unklar identifiziert).
  const pickNotInList = () => {
    const c = { ...manualCandidate(name, lang)[0], id: "punsure", unverified: true };
    setCandidates([c]);
    setSelectedId("punsure");
    setMulti(false);
    setContact((x) => ({ ...x, company: name }));
    setProfileLink("");
    checkedRef.current = c.placeId || c.name;
    go(2);
  };
  // Bewertungs-Fluss, Profil nicht gefunden: direkt zur Link-Eingabe der Bewertungen
  // (ohne Profilprüfung). Wir prüfen die Links und melden uns beim Kunden.
  const reviewsLinksOnly = () => {
    const c = { ...manualCandidate(name, lang)[0], id: "plinks", unverified: true };
    setCandidates([c]);
    setSelectedId("plinks");
    setMulti(false);
    setContact((x) => ({ ...x, company: name }));
    checkedRef.current = c.placeId || c.name;
    autoReviewsDone.current = true;
    revLoadedFor.current = "";
    setService("reviews"); setExpress(false); setProtection(null);
    go(4);
  };
  // Echter Maps-Link eingetragen → Profil „prüfen" und danach das ECHTE Profil aus dem Link anzeigen.
  const verifyWithLink = () => {
    const fromLink = extractMapsName(profileLink);
    const linkUri = profileLink.trim();
    setPhase("checking");
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    const minDelay = new Promise((r) => setTimeout(r, 2400));
    const lookup = (fromLink && placesEnabled())
      ? searchProfiles(fromLink, lang).then((r) => (r && r.length ? r[0] : null)).catch(() => null)
      : Promise.resolve(null);
    Promise.all([lookup, minDelay]).then(([real]) => {
      setCandidates((cs) => cs.map((c) => {
        if (c.id !== selectedId) return c;
        if (real) return { ...real, id: c.id, primary: true, unverified: false, mapsUri: linkUri };
        return { ...c, name: fromLink || c.name, unverified: false, mapsUri: linkUri };
      }));
      const nm = real ? real.name : fromLink;
      if (nm) { setName(nm); setContact((x) => ({ ...x, company: nm })); }
      checkedRef.current = real ? (real.placeId || real.name) : (fromLink || (selected && selected.name) || "");
      persistCheck(real || (nm ? { name: nm } : null)); // Profil per Link verifiziert → Prüfung zählen
      go(3); // jetzt verifiziert → direkt zu Schritt 4
      setPhase("found");
      setConfetti(true);
      setTimeout(() => setConfetti(false), 3000);
    });
  };
  // Direktwahl eines eindeutigen Profils aus der Live-Suche → gleich zu Schritt 3.
  const pickProfile = (profile) => {
    setAcOpen(false);
    trackLead("wizard");
    setName(profile.name || "");
    setContact((c) => ({ ...c, company: profile.name || "" }));
    setCandidates([{ ...profile, id: "p1", primary: true }]);
    setSelectedId("p1");
    setMulti(false);
    persistCheck(profile); // Profil ausgewählt → Prüfung IMMER zählen
    const key = profile.placeId || profile.name;
    if (key && key === checkedRef.current) { go(3); return; }
    setPhase("checking");
    go(1);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => {
      checkedRef.current = key;
      go(3);
      setPhase("found");
      setConfetti(true);
      setTimeout(() => setConfetti(false), 3000);
    }, 2400);
  };

  // „Bestellung abschicken": erst prüfen, dann (außerhalb DACH) die Rabatt-Abfrage
  // Wise/PayPal −10 % zeigen; die Auswahl geht als payPref mit der Bestellung mit.
  const submit = () => {
    if (!validateCheckout()) return;
    // Land des Google-Profils (nicht die Website-Sprache); unbekannt → deutschsprachig gilt als DACH.
    const bizCc = revPlace ? String(revPlace.cc || addrCountry(revPlace.addr || "") || "").toUpperCase() : "";
    const dach = bizCc ? ["DE", "AT", "CH"].includes(bizCc) : lang === "de";
    if (!dach && !ppPaused() && (revFlow ? payDisc.reviews : payDisc.profiles)) { setPayAsk(true); return; } // Großprofil: Pop-up ohne Vorauszahlung (Zahlung nach der Löschung) // Black Friday: PayPal/Wise bis Mo. 30.11. 20:00 aus
    doSubmit("");
  };
  const validateCheckout = () => {
    const er = {};
    if (!contact.name.trim()) er.name = w.s5.errName;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact.email)) er.email = w.s5.errEmail;
    if (!contact.company.trim()) er.company = w.s5.errCompany;
    if (!agbOk) er.agb = (AGB_CONSENT[t.code] || AGB_CONSENT.en).err;
    if (!faggOk) er.fagg = (FAGG_CONSENT[t.code] || FAGG_CONSENT.en).err;
    if (revFlow && !riskOk) er.risk = (RISK_CONSENT[t.code] || RISK_CONSENT.en).err;
    setErrors(er);
    return !Object.keys(er).length;
  };
  const doSubmit = (payPref) => {
    setPayAsk(false);
    setProcessing(true);
    persistCheck();
    // Meta-Pixel: Auftrag erteilt (Profil bestätigt und freigegeben). Bewusst OHNE
    // Firmenname, E-Mail, Telefon oder Auftragsnummer — nur die Art der Leistung.
    track("InitiateCheckout", { content_name: "profil_loeschung" });
    // Funnel: Zahlung/Bestellung gestartet (Stufe 4) + finaler Gesamtpreis.
    submitCheck({ checkId, step: 4, amount: oneTimeTotal || undefined, source: checkSource }).catch(() => {});
    clearResumeProfile(); // Bestellung abgeschickt → Funnel abgeschlossen, CTA zurück auf „Gratis-Check"
    setOfferCtx(null);
    // Affiliate-Attribution (FirstPromoter): Tracking-ID (_fprom_tid) für die Sale-
    // Zuordnung UND den lesbaren Partner-Code (_fprom_ref) mitschicken, damit im
    // Admin/Push direkt sichtbar ist, von welchem Affiliate die Bestellung kommt.
    const fprCookie = (n) => (typeof document !== "undefined" && (document.cookie.match(new RegExp("(?:^|;\\s*)" + n + "=([^;]+)")) || [])[1]) || "";
    const fprTid = fprCookie("_fprom_tid");
    // Affiliate-Code: bevorzugt der selbst aus ?fpr= gesicherte Wert (rr_aff),
    // sonst FirstPromoters _fprom_ref-Cookie (Format/Existenz nicht garantiert).
    const fprRef = fprCookie("rr_aff") || fprCookie("_fprom_ref");
    // Bestellung im Hintergrund ans ops-Backend. Profil-Nachweis (Place-ID etc.) inklusive.
    setDupOrder(null);
    const sent = submitOrder({
      email: contact.email, name: contact.name, phone: contact.phone,
      company: contact.company, service: revFlow ? "reviews" : service, protection: revFlow ? "" : (protection || ""),
      // Die Links landen als Notiz am Auftrag — damit hat die Bearbeitung genau
      // die Bewertungen vor sich, die der Kunde bezahlt hat.
      ...(revFlow ? {
        note: `${rv.service} (${[rq.n99 ? `${rq.n99} × ${money(rl, freshUnit)}` : "", rq.n250 ? `${rq.n250} × ${money(rl, PRICE_V2_OTHER)}` : ""].filter(Boolean).join(" + ")}${rq.pct ? `, −${rq.pct} % Mengenrabatt` : ""}${rq.nX ? `, EXPRESS ${rq.nX} × ${money(rl, EXPRESS_FEE)}` : ""} = ${fmtMoney(rl, rq.total)}):\n${reviewList.map((it) => (it.url || `${it.name} — "${it.text}"`) + (listPriceV2(it) === PRICE_V2_OTHER ? `  [${money(rl, PRICE_V2_OTHER)}${rq.nX ? " · EXPRESS" : ""}]` : "")).join("\n")}`,
        reviewExpress: !!(rvx && hasX && xAvail), // Server setzt Express nur auf die 250er (und nur, wenn im Admin an)
        reviewItems: reviewList,
        reviewUrls: reviewList.map((it) => it.url).filter(Boolean),
        reviewCount,
      } : {}),
      express: !revFlow && !!express && xOk, expressAmount: !revFlow && express && xOk ? num(p.express) : 0,
      ...(!revFlow && profRc != null ? { reviewsTotal: profRc } : {}),
      chatSid: (() => { try { return sessionStorage.getItem("rr_site_chat_sid") || ""; } catch (e) { return ""; } })(), // Website-Chat ↔ Bestellung
      offerId: offerOk ? offerCtx.id : undefined, // schriftliches Angebot → Preisbindung + „angenommen"
      profile: reviewMode ? (contact.company || rv.service) : (selected ? selected.name : ""), orderId, lang,
      addr: selected ? (selected.addr || "") : "", mapsUri: selected ? (selected.mapsUri || "") : "",
      placeId: revFlow ? revPid : selected ? (selected.placeId || "") : "", businessStatus: selected ? (selected.businessStatus || "") : "",
      category: revFlow && revPlace ? (revPlace.cat || "") : selected ? selected.cat : "", rating: selected ? selected.rating : "",
      placeType: revFlow ? revPtype : selected ? (selected.ptype || "") : "", placeTypes: revFlow ? revTypes : selected && Array.isArray(selected.types) ? selected.types : [], // Branche (Google-Code) – Server prüft per placeId nach
      reviews: selected ? selected.reviews : 0,
      amount: leistungTotal, protAmount: protPriceVal ? num(protPriceVal) : 0,
      country, checkId, saleTotal: oneTimeTotal, fprTid, fprRef,
      placeName: revFlow && revPlace ? String(revPlace.name || "").slice(0, 200) : "", placeAddr: revFlow && revPlace ? String(revPlace.addr || "").slice(0, 300) : "", // Inhaber-Nachweis: Abgleich mit dem Google-Profil
      profileCountry: revFlow ? revCountry : selected ? String(selected.cc || addrCountry(selected.addr || "") || "").toUpperCase() : "", // Bewertungen: Software-Regel; Profil: Schweiz → Dashboard-Ablauf
      // Herkunft → Admin „Quelle". `attribution` ist der Last-Touch (die Quelle,
      // die zählt); der First-Touch geht daneben als zweite Perspektive mit.
      attribution: readLastTouch(), attributionFirst: readAttribution(),
      utmSource: attr.utmSource, utmMedium: attr.utmMedium, utmCampaign: attr.utmCampaign,
      utmContent: attr.utmContent, sourceFirst: attr.sourceFirst, source: attr.source,
      referrer: attr.referrer, landing: attr.landing,
      // Conversions API (serverseitiges InitiateCheckout / späteres Purchase).
      ...capiIds, leadEventId,
      // Einwilligungen (Nachweis): AGB/Widerruf akzeptiert + ausdrückliches Verlangen
      // auf vorzeitigen Leistungsbeginn (§ 18 Abs 1 Z 1 FAGG), inkl. Zeitstempel.
      // Bei Bewertungs-Aufträgen zusätzlich: Risikohinweis (Google kann Bewertungen wiederherstellen).
      agbConsent: true, faggConsent: true, consentAt: new Date().toISOString(),
      ...(revFlow ? { riskConsent: true, riskConsentVersion: RISK_CONSENT_VERSION } : {}),
      // Richtlinien-Zusicherung kommt im Dashboard (Gründe je Bewertung + Bestätigung) – nicht mehr im Checkout.
      // Rabatt-Abfrage: "wise" | "paypal" = 10 % Rabatt gewünscht, "none" = abgelehnt.
      ...(payPref ? { payPref } : {}),
    }).catch((e) => { if (typeof console !== "undefined") console.warn("Bestellung senden fehlgeschlagen:", e.message); return null; });
    // Conversion ans dataLayer (Google Tag Manager): Bestellung abgeschlossen.
    // „order" mit E-Mail + Telefon in der Datenschicht.
    gtmPush("order", { email: contact.email, phone: contact.phone, transaction_id: orderId, value: oneTimeTotal, currency: country === "US" ? "USD" : "EUR" });
    oaiOrder(orderId, oneTimeTotal, country === "US" ? "USD" : "EUR"); // OpenAI-Pixel (ChatGPT Ads): Bestellung, ohne Personendaten
    setTimeout(async () => {
      // Dieselbe Bewertung wurde schon beauftragt → keine neue Bestellung, Hinweis statt Danke-Seite.
      const r = await Promise.race([sent, new Promise((ok) => setTimeout(() => ok(null), 6000))]);
      setProcessing(false);
      if (r && r.error === "already_ordered") { setDupOrder(r); return; }
      if (r && r.error === "reviews_paused") { setReviewErr(reviewPauseErr(lang)); go(4); return; } // Pause 05.11.2026
      // Neues Konto → direkt ins Dashboard (einmaliger Code im #-Teil der Adresse, geht nicht an Server-Logs).
      if (r && r.autologin) { try { window.location.href = dashHref("/my-reviews") + "#a=" + encodeURIComponent(r.autologin); return; } catch (e) { /* Danke-Seite */ } }
      // Bestehendes Konto (Einzelbewertungen): auch ins Dashboard – eingeloggt sofort, sonst Login mit Hinweis auf den Mail-Link.
      if (r && r.ok && (revFlow || r.dash) && !r.duplicate) { try { sessionStorage.setItem("rr_login_email", String(contact.email || "").trim()); } catch (e) { /* */ } try { window.location.href = dashHref("/my-reviews?from=order&order=" + encodeURIComponent(orderId)); return; } catch (e) { /* Danke-Seite */ } }
      setStep(6);
    }, 2400);
  };

  /* ---------- step bodies ---------- */
  function StepName() {
    return (
      <div className="wz-grid-name">
        <div className="wz-card pad-lg">
          <div className="wz-eyebrow"><Icon.search size={14} /> {w.s1.eyebrow}</div>
          <h1 className="wz-h">{w.s1.h}</h1>
          <p className="wz-sub">{w.s1.sub}</p>
          <div className="hero-ac" ref={acRef}>
            <div className="wz-bigfield">
              <Icon.building size={22} />
              <input className="wz-biginput" ref={nameRef} placeholder={w.s1.placeholder} value={name}
                onChange={(e) => { setName(e.target.value); setAcOpen(true); }} onFocus={() => setAcOpen(true)}
                onKeyDown={(e) => e.key === "Enter" && startSearch(name)} />
            </div>
            {acOpen && name.trim().length >= 2 && (
              <div className="hero-ac-pop">
                {sug.map((s) => (
                  <button type="button" className="hero-ac-item" key={s.placeId || s.id} onClick={() => pickProfile(s)}>
                    <Icon.building />
                    <span className="ac-tx"><span className="ac-n">{s.name}</span>{s.addr ? <span className="ac-a">{s.addr}</span> : null}</span>
                  </button>
                ))}
                <button type="button" className="hero-ac-item use" onClick={() => { setAcOpen(false); startSearch(name); }}>
                  <Icon.arrowRight />
                  <span className="ac-tx"><span className="ac-n">„{name.trim()}“</span><span className="ac-a">{wm.continueTyped}</span></span>
                </button>
              </div>
            )}
          </div>
          <div className="wz-actions">
            <button className="btn btn-primary lg grow" onClick={() => startSearch(name)} disabled={!name.trim()}>
              <Icon.search size={19} /> {w.s1.button} <Icon.arrowRight size={18} />
            </button>
          </div>
        </div>
        <aside className="wz-aside">
          <button type="button" className="wz-expert" onClick={openTidioChat}>
            <span className="we-avas">
              <img src={asset("/assets/maximilian-hoelzl.jpg")} alt="Maximilian" width={42} height={42} />
              <img src={asset("/assets/matthias-lang.webp")} alt="Matthias" width={42} height={42} />
            </span>
            <span className="we-tx">{conv.expertCta}</span>
            <span className="we-arrow"><Icon.arrowRight size={16} /></span>
          </button>
          <Testimonial q={conv.quotes[0]} tp={`${conv.reviewsN} · ${conv.trustpilot}`} />
        </aside>
      </div>
    );
  }

  function StepSearch() {
    const mp = MULTI_PROFILE[t.code] || MULTI_PROFILE.en;
    return (
      <div className="wz-card">
        {phase === "checking" ? <CheckingAnim conv={conv} /> : (<React.Fragment>
        <div className="wz-eyebrow"><Icon.mapPin size={14} /> {w.s2.eyebrow}</div>
        {phase === "searching"
          ? <div className="search-status"><span className="spin"></span> {w.s2.searching}</div>
          : (multi
              ? <React.Fragment><h1 className="wz-h" style={{ fontSize: 26 }}>{w.s2.multiH}</h1><p className="wz-sub" style={{ marginBottom: 18 }}>{w.s2.multiSub}</p></React.Fragment>
              : <React.Fragment><h1 className="wz-h" style={{ fontSize: 26 }}>{w.s2.h}</h1><p className="wz-sub" style={{ marginBottom: 18 }}>{w.s2.sub}</p></React.Fragment>)
        }
        {phase === "found" && (
          <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 12 }}>
            {(multi ? candidates : candidates.filter((c) => c.primary)).map((c) => (
              <ProfileCard key={c.id} c={c} selected={selectedId === c.id} onClick={() => setSelectedId(c.id)} reviewsLabel={w.s2.reviews} />
            ))}
            <div className="nm-group">
            <div className="profile-card not-mine-card reveal-in" onClick={pickNotInList} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") pickNotInList(); }}>
              <div className="profile-thumb"><Icon.help /></div>
              <div className="profile-main"><div className="pn">{nil.tile}</div></div>
              <span className="nm-go"><Icon.arrowRight size={18} /></span>
            </div>
            {wantReviews && !reviewsBlocked(t.code) ? (
              <div className="profile-card not-mine-card reveal-in" onClick={reviewsLinksOnly} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") reviewsLinksOnly(); }}>
                <div className="profile-thumb"><Icon.starOff /></div>
                <div className="profile-main"><div className="pn">{pk.linksTile}</div></div>
                <span className="nm-go"><Icon.arrowRight size={18} /></span>
              </div>
            ) : null}
            <a className="profile-card not-mine-card reveal-in" href={"mailto:helpdesk@rapid-remove.com?subject=" + encodeURIComponent(mp.t)} style={{ textDecoration: "none", color: "inherit" }}>
              <div className="profile-thumb"><Icon.mail /></div>
              <div className="profile-main"><div className="pn">{mp.t}</div></div>
              <span className="nm-go"><Icon.arrowRight size={18} /></span>
            </a>
            </div>
            <div className="wz-actions" style={{ marginTop: 6 }}>
              <button className="btn btn-secondary" onClick={() => go(0)}><Icon.arrowLeft size={17} /> {w.back}</button>
              <button className="btn btn-primary grow" onClick={proceedFromSearch}><span className="wz-lbl-full">{w.s2.button}</span><span className="wz-lbl-short">{conv.toCheckout}</span> <Icon.arrowRight size={18} /></button>
            </div>
          </div>
        )}
        </React.Fragment>)}
      </div>
    );
  }

  function StepConfirm() {
    if (phase === "checking") return <div className="wz-card"><CheckingAnim conv={conv} /></div>;
    const unsure = !!(selected && selected.unverified);
    const linkOk = isGMapsLink(profileLink);
    return (
      <div className="wz-card">
        <div className="wz-eyebrow"><Icon.shieldCheck size={14} /> {w.s3.eyebrow}</div>
        <h1 className="wz-h" style={{ fontSize: 28 }}>{unsure ? nil.h : w.s3.h}</h1>
        <p className="wz-sub" style={{ marginBottom: 20 }}>{unsure ? nil.sub : w.s3.sub}</p>
        <ProfileCard c={selected} selectable={false} cta={!unsure} onClick={() => { persistCheck(); go(3); }} reviewsLabel={w.s2.reviews} assessOk />
        {unsure ? (
          <React.Fragment>
            <div className="fld full" style={{ marginTop: 16 }}>
              <label>{nil.linkLabel}</label>
              <input value={profileLink} onChange={(e) => setProfileLink(e.target.value)} placeholder="https://maps.google.com/…" inputMode="url" aria-label={nil.linkLabel} />
            </div>
            <div className="wz-actions" style={{ marginTop: 18 }}>
              <button className="btn btn-secondary" onClick={() => go(1)}><Icon.arrowLeft size={17} /> {w.back}</button>
              {linkOk
                ? <button className="btn btn-primary grow" onClick={verifyWithLink}>{nil.checkBtn} <Icon.arrowRight size={18} /></button>
                : <button className="btn btn-primary grow" onClick={() => { persistCheck(); go(3); }}>{conv.toCheckout} <Icon.arrowRight size={18} /></button>}
            </div>
          </React.Fragment>
        ) : (
          <React.Fragment>
            <div className="profile-card not-mine-card" onClick={() => go(0)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") go(0); }}>
              <div className="profile-thumb"><Icon.search /></div>
              <div className="profile-main"><div className="pn">{wm.notMine}</div></div>
              <span className="nm-go"><Icon.arrowRight size={18} /></span>
            </div>
            <div className="wz-actions" style={{ marginTop: 18 }}>
              <button className="btn btn-secondary" onClick={() => go(1)}><Icon.arrowLeft size={17} /> {w.back}</button>
              <button className="btn btn-primary grow" onClick={() => { persistCheck(); go(3); }}>{conv.toCheckout} <Icon.arrowRight size={18} /></button>
            </div>
          </React.Fragment>
        )}
      </div>
    );
  }

  function StepService() {
    // Keine Vorauswahl: Tippen auf eine Leistung wählt sie und springt sofort weiter.
    // Reset hat KEINEN Schutz → Schritt 5 (Schutz) überspringen, direkt zum Checkout.
    const pick = (s) => {
      setService(s);
      if (s === "reset") { setExpress(false); setProtection(null); go(5); }
      else if (s === "reviews") { setExpress(false); setRvx(false); setProtection(null); go(4); } // Schritt 5 = Bewertungsauswahl statt Schutz
      else go(4);
    };
    return (
      <div className="wz-card">
        <div className="wz-eyebrow"><Icon.trash size={14} /> {w.s4.eyebrow}</div>
        <h1 className="wz-h" style={{ fontSize: 28 }}>{w.s4.h}</h1>
        <p className="wz-sub" style={{ marginBottom: 14 }}>{w.s4.sub}</p>
        <div className="svc-ok"><Icon.checkCircle size={16} /> {conv.delOk}</div>

        <div className="opt-list">
          <div className={"opt" + (service === "remove" ? " sel" : "")} onClick={() => pick("remove")}>
            {w.s4.opt1.badge && <span className="opt-flag">{w.s4.opt1.badge}</span>}
            <div className="opt-radio"></div>
            <div className="opt-ic"><Icon.trash size={22} /></div>
            <div className="opt-main">
              <div className="ot">{w.s4.opt1.t}</div>
              <div className="od">{w.s4.opt1.d}</div>
            </div>
            <div className="opt-price">{money(lang, p.deletion)}<small>{vatNote(lang)} · {wm.afterSuccess}</small></div>
          </div>

          <div className={"opt" + (service === "reset" ? " sel" : "")} onClick={() => pick("reset")}>
            <div className="opt-radio"></div>
            <div className="opt-ic"><Icon.refresh size={22} /></div>
            <div className="opt-main">
              <div className="ot">{w.s4.opt2.t}</div>
              <div className="od">{w.s4.opt2.d}</div>
            </div>
            <div className="opt-price">{money(lang, p.reset)}<small>{vatNote(lang)} · {wm.afterSuccess}</small></div>
          </div>

          {/* Bewertungs-Produkt als dritte Option (nur außerhalb DACH): Wer über
              einen Firmennamen einsteigt, überspringt die Auswahlseite und käme
              sonst nie daran vorbei — dieser Schritt ist der einzige, den ALLE
              im Profil-Fluss sehen. */}
          {reviewsAllowedFor(selected, t.code) && (
            <div className={"opt" + (service === "reviews" ? " sel" : "")} onClick={() => pick("reviews")}>
              <div className="opt-radio"></div>
              <div className="opt-ic"><Icon.starOff size={22} /></div>
              <div className="opt-main">
                <div className="ot">{rv.tileT}</div>
                <div className="od">{rv.tileD}</div>
              </div>
              <div className="opt-price">{pk.fromPre ? <span className="opt-per">{pk.fromPre}</span> : null}{money(rl, p.review)}{pk.fromSuf}<small>{rv.per} · {vatNote(lang)}</small></div>
            </div>
          )}
        </div>

        <div className="wz-actions" style={{ marginTop: 22 }}>
          <button className="btn btn-secondary" onClick={() => go(selected && selected.unverified ? 2 : 1)}><Icon.arrowLeft size={17} /> {w.back}</button>
        </div>
      </div>
    );
  }

  /* Schritt 5 im Profil-Fluss bei „Einzelne Bewertungen löschen": Bewertungen
     des geprüften Profils (SerpApi) anhaken — ersetzt die Schutz-Auswahl. */
  /* Bewertungs-Zeile in der Auswahl: alle anhakbar, mit Erfolgschance;
     ältere als 4 Wochen ca. 50 % und mit Aufpreis. */
  function reviewItemRow(r) {
    const on = pickSel.some((x) => x.id === r.id);
    const old = reviewIsOld(r);
    const m = revMethod(r);
    const info = <button type="button" className="rv-sw-i" aria-label={pk.swInfo} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setSwInfo(true); }}><Icon.info size={14} /></button>;
    return (
      <label key={r.id} className={"rv-pick-item" + (on ? " on" : "") + (reviewPaused(r) && !on ? " paused" : "")}>
        <input type="checkbox" checked={on} disabled={reviewPaused(r) && !on} onChange={() => pickToggle(r)} />
        <span className="rv-pick-body">
          <span className="rv-pick-top"><b>{r.name}</b> <span className="rv-pick-stars">{"★".repeat(Math.max(0, Math.min(5, r.rating)))}{"☆".repeat(Math.max(0, 5 - Math.min(5, r.rating)))}</span>{r.date ? <span className="rv-pick-date" title={new Date(r.date).toLocaleDateString(lang)}>{relAge(r.days, lang)}</span> : null}</span>
          {reviewPaused(r) ? <span className="rv-chance paused">{(m === "sw" && !reviewHasText(r) ? pk.noText : pk.old) + " · " + reviewPauseText(lang)}</span>
            : m === "sw"
            ? <span className="rv-chance sw">{pk.swChip.replace("{price}", money(rl, REVIEW_NOTEXT_PRICE))}{info}</span>
            : <span className={"rv-chance" + (old ? " legal" : "")}>{old ? pk.ch50 : pk.ch90}{old ? " · " + pk.old + " · +" + money(rl, REVIEW_OLD_SURCHARGE) : ""}</span>}
          {r.text ? <span className="rv-pick-text">{r.text.length > 240 ? r.text.slice(0, 240) + " …" : r.text}</span> : null}
        </span>
      </label>
    );
  }
  // „Erfolgschance & Preis" als Button → Pop-up (mobil: Sheet von unten) mit den vier Regeln.
  function reviewInfoBox(style) {
    return (
      <button type="button" className="rv-price-btn" style={style} onClick={() => setPriceInfo(true)}>
        <span className="rv-price-ic"><Icon.info size={17} /></span>
        <span className="rv-price-t">{pk.infoH}</span>
        <Icon.arrowRight size={17} />
      </button>
    );
  }
  function reviewSumRows() {
    return (
      <React.Fragment>
        {rq.nNew ? <div className="sum-row"><span className="sl">{rq.nNew} × {money(rl, rq.base)}{rq.nOld ? " · " + pk.rowNew : ""}</span><span className="sv">{fmtMoney(rl, rq.nNew * rq.base)}</span></div> : null}
        {rq.nOld ? <div className="sum-row"><span className="sl">{rq.nOld} × {money(rl, rq.oldPrice)} · {pk.old}</span><span className="sv">{fmtMoney(rl, rq.nOld * rq.oldPrice)}</span></div> : null}
        {rq.nNt ? <div className="sum-row"><span className="sl">{rq.nNt} × {money(rl, rq.ntPrice)} · {pk.rowNt} <button type="button" className="rv-sw-i" aria-label={pk.swInfo} onClick={() => setSwInfo(true)}><Icon.info size={14} /></button></span><span className="sv">{fmtMoney(rl, rq.nNt * rq.ntPrice)}</span></div> : null}
        {rq.pct ? <div className="sum-row"><span className="sl">{pk.discLbl} −{rq.pct} %</span><span className="sv">−{fmtMoney(rl, rq.discount)}</span></div> : null}
        {rq.bf ? <div className="sum-row"><span className="sl">Black Friday −{rq.bf} %</span><span className="sv">−{fmtMoney(rl, rq.discount)}</span></div> : null}
        {!rq.n ? <div className="sum-row"><span className="sl">{money(rl, rq.base)} {rv.per}</span><span className="sv">0 ×</span></div> : null}
      </React.Fragment>
    );
  }

  function StepReviews() {
    // Suche nach Bewertername (oder Text) durchsucht ALLE geladenen Bewertungen,
    // unabhängig vom Sterne-Filter — man sucht ja eine bestimmte Person.
    const q = pickQ2.trim().toLowerCase();
    const shown = (pickReviews || []).filter((r) => q
      ? (String(r.name || "").toLowerCase().includes(q) || String(r.text || "").toLowerCase().includes(q))
      : (pickFilter === "all" || (r.rating >= 1 && r.rating <= 3)));
    const manualOnly = pickPhase === "manual";
    const cont = () => { if (!reviewCount) { setReviewErr(rv.need); return; } if (pausedN) { setReviewErr(reviewPauseErr(lang)); return; } setReviewErr(""); go(5); };
    return (
      <div className="wz-card">
        <div className="wz-eyebrow"><Icon.starOff size={14} /> {pk.stepLbl}</div>
        <h1 className="wz-h" style={{ fontSize: 28 }}>{manualOnly ? pk.manualH : pk.stepH}</h1>
        <p className="wz-sub" style={{ marginBottom: 14 }}>{manualOnly ? pk.manualNote : pk.stepSub}</p>

        {reviewInfoBox({ marginTop: 0 })}

        {pickPhase === "loading" ? <p className="rv-pick-note" style={{ marginTop: 16 }}>{pk.loading}</p> : null}

        {pickPhase === "list" ? (
          <React.Fragment>
            {(pickReviews || []).length ? (
              <div className="rv-search">
                <Icon.search size={17} />
                <input type="search" value={pickQ2} onChange={(e) => setPickQ2(e.target.value)} placeholder={pk.qPh} aria-label={pk.qPh} enterKeyHint="search" />
                {pickQ2 ? <button type="button" className="rv-search-x" onClick={() => setPickQ2("")} aria-label="×"><Icon.x size={15} /></button> : null}
              </div>
            ) : null}
            {!q ? (
              <div className="rv-filter">
                <button type="button" className={"rv-chip" + (pickFilter === "low" ? " on" : "")} onClick={() => setPickFilter("low")}>{pk.f13}</button>
                <button type="button" className={"rv-chip" + (pickFilter === "all" ? " on" : "")} onClick={() => setPickFilter("all")}>{pk.fAll}</button>
              </div>
            ) : null}
            {shown.length ? (
              <div className="rv-pick-list">
                {shown.map((r) => {
                  return reviewItemRow(r);
                })}
              </div>
            ) : <p className="rv-pick-note" style={{ marginTop: 10 }}>{q ? pk.noMatch.replace("{q}", pickQ2.trim()) : ((pickReviews || []).length ? pk.empty : pk.none)}</p>}
            {(pickReviews || []).length ? (
              showManual || reviewItems.some((it) => (it.url || "").trim() || (it.name || "").trim())
                ? manualLinks()
                : <button type="button" className="rv-more-link" onClick={() => setShowManual(true)}><Icon.edit size={15} /> {pk.notListed}</button>
            ) : null}
          </React.Fragment>
        ) : null}

        {manualOnly || pickPhase === "error" || (pickPhase === "list" && !(pickReviews || []).length) ? (
          <React.Fragment>
            {pickPhase === "error" ? <p className="rv-pick-note" style={{ marginTop: 16 }}>{pk.err}</p> : null}
            {manualLinks()}
          </React.Fragment>
        ) : null}

        {/* Nur die schwebende Preisleiste unten — die Aufschlüsselung kommt im Checkout (Schritt 6). */}
        {reviewErr ? <div className="fld-err" style={{ marginTop: 10, color: "var(--danger)", fontWeight: 700 }}>{reviewErr}</div> : null}

        <div className="svc-cta">
          {/* Preis immer sichtbar (sticky) + Hinweis auf die nächste Rabattstufe */}
          <div className="rv-sticky">
            <span className="rv-sticky-l">
              <span className="rv-sticky-n">{reviewCount} {pk.selected}{rq.pct ? ` · −${rq.pct} %` : ""}</span>
              {discountNudge(reviewCount, pk) ? <span className="rv-nudge">{discountNudge(reviewCount, pk)}</span> : null}
            </span>
            <span className="rv-sticky-t">{fmtMoney(rl, servicePriceNum)}</span>
          </div>
          <div className="wz-actions">
            <button className="btn btn-secondary" onClick={() => go(manualOnly ? 1 : 3)}><Icon.arrowLeft size={17} /> {w.back}</button>
            <button className="btn btn-primary grow" onClick={cont}>{conv.toCheckout} <Icon.arrowRight size={18} /></button>
          </div>
        </div>
      </div>
    );
  }

  function StepProtect() {
    // Gleiche Kachel-Darstellung wie Schritt 4 (.opt) — konsistentes Wizard-Bild.
    // „Kein Schutz" ist eine eigene Kachel; bei Auswahl erscheint Warnung + Animation.
    return (
      <div className="wz-card">
        <div className="wz-eyebrow"><Icon.shieldCheck size={14} /> {conv.protStepLabel}</div>
        <h1 className="wz-h" style={{ fontSize: 28 }}>{conv.protH}</h1>
        <p className="wz-sub" style={{ marginBottom: 22 }}>{conv.protSub}</p>

        <div className="opt-list">
          <div className={"opt" + (protection === "monthly" ? " sel" : "")} onClick={() => setProtection("monthly")}>
            <span className="opt-flag">{conv.mostChosen}</span>
            <div className="opt-radio"></div>
            <div className="opt-ic"><Icon.shieldCheck size={22} /></div>
            <div className="opt-main">
              <div className="ot">{conv.protMonthlyName}</div>
              <div className="od">{yc(t.code).monthly}</div>
            </div>
            <div className="opt-price">{conv.perMonthPre && <span className="opt-per">{conv.perMonthAffix} </span>}{money(lang, p.protMonthly)}{!conv.perMonthPre && <span className="opt-per">{conv.perMonthAffix}</span>}<small>{vatNote(lang)} · {conv.cancelAnytime}</small></div>
          </div>

          <div className={"opt" + (protection === "yearly" ? " sel" : "")} onClick={() => setProtection("yearly")}>
            <div className="opt-radio"></div>
            <div className="opt-ic"><Icon.shieldCheck size={22} /></div>
            <div className="opt-main">
              <div className="ot">{yc(t.code).name}</div>
              <div className="od">{yc(t.code).desc}</div>
            </div>
            <div className="opt-price">{money(lang, p.protYearly)}<span className="opt-per">{yc(t.code).per}</span><small>{vatNote(lang)} · {yc(t.code).sm}</small></div>
          </div>

          <div className={"opt" + (protection === "lifetime" ? " sel" : "")} onClick={() => setProtection("lifetime")}>
            <div className="opt-radio"></div>
            <div className="opt-ic"><Icon.shieldCheck size={22} /></div>
            <div className="opt-main">
              <div className="ot">{conv.protLifetimeName}</div>
              <div className="od">{wm.ptLifetimeNote}</div>
            </div>
            <div className="opt-price">{money(lang, p.protLifetime)}<small>{vatNote(lang)} · {conv.onceShort}</small></div>
          </div>

          <div className={"opt" + (protection === null ? " sel" : "")} onClick={() => setProtection(null)}>
            <div className="opt-radio"></div>
            <div className="opt-ic"><Icon.shield size={22} /></div>
            <div className="opt-main">
              <div className="ot">{conv.protNoneName}</div>
              <div className="od">{conv.protNoneDesc}</div>
            </div>
          </div>
        </div>

        {protection === null && (
          <React.Fragment>
            <div className="pt-skip-warn"><Icon.alert size={22} /><span>{conv.protOffBody}</span></div>
            <IngestionAnim lang={lang} />
          </React.Fragment>
        )}

        <div className="svc-cta">
          <div className="wz-actions">
            <button className="btn btn-secondary" onClick={() => go(3)}><Icon.arrowLeft size={17} /> {w.back}</button>
            <button className="btn btn-primary grow" onClick={() => go(5)}>{protection === null ? <React.Fragment><span className="wz-lbl-full">{conv.protOffContinue}</span><span className="wz-lbl-short">{conv.toCheckout}</span></React.Fragment> : conv.toCheckout} <Icon.arrowRight size={18} /></button>
          </div>
        </div>
      </div>
    );
  }

  function OrderSummary() {
    return (
      <div className="summary">
        <h3><Icon.cart size={20} /> {w.s5.sumTitle}</h3>
        {revFlow ? (
          <React.Fragment>
            {!reviewMode && selected ? <div className="sum-row"><span className="sl">{w.s5.sumProfile}</span><span className="sv ellip">{selected.name}</span></div> : null}
            <div className="sum-row"><span className="sl">{rv.service}</span><span className="sv">{reviewCount} ×</span></div>
            {reviewSumRows()}
            <div className="sum-row muted"><span className="sl">{w.s5.sumDueNow}</span><span className="sv">{money(rl, w.s5.dueNow)}</span></div>
            <div className="sum-total"><span className="sl">{rv.total} <span className="vat-n">{vatNote(lang)}</span></span><span className="sv">{fmtMoney(rl, oneTimeTotal)}</span></div>
            {/* Statt des generischen Hinweises die konkreten Abrechnungsregeln. */}
            <div className="sum-note"><Icon.shieldCheck /> {(rv.pay1 || "").replace("{per}", money(rl, p.review) + " (" + vatNote(lang) + ")")} {rv.pay2}</div>
          </React.Fragment>
        ) : (
          <React.Fragment>
        <div className="sum-row"><span className="sl">{w.s5.sumProfile}</span><span className="sv ellip">{selected.name}</span></div>
        <div className="sum-row"><span className="sl">{serviceName}</span><span className="sv">{fmtMoney(lang, servicePriceNum)}</span></div>

        {/* Express lässt sich hier zubuchen; der Schutz wird in Schritt 5 gewählt */}
        <div className="sum-opts">
          <div className="sum-opt">
            <span className="so-l"><Icon.zap size={16} /> {wm.expressTile}</span>
            <span className="so-r">
              {xOk ? <span className="so-price">+{money(lang, p.express)}</span> : <span className="so-price">{profBig ? xpCopy(lang).naS : xpCopy(lang).naH}</span>}
              {xOk ? <button type="button" className={"switch sm" + (express ? " on" : "")} aria-label={wm.expressTile} onClick={() => setExpress(!express)}></button> : null}
            </span>
          </div>
        </div>

        <div className="sum-row muted"><span className="sl">{w.s5.sumDueNow}</span><span className="sv">{money(lang, w.s5.dueNow)}</span></div>
        <div className="sum-total"><span className="sl">{w.s5.sumTotal} <span className="vat-n">{vatNote(lang)}</span></span><span className="sv">{fmtMoney(lang, oneTimeTotal)}</span></div>
        {recurringNum > 0 && <div className="sum-recurring">{conv.sumAfter} <b>{money(lang, protPriceVal)} {protection === "yearly" ? yc(t.code).per.trim() : conv.perMonthShort}</b></div>}
        <div className="sum-note"><Icon.shieldCheck /> {w.s5.sumNote}</div>
          </React.Fragment>
        )}
      </div>
    );
  }

  function StepCheckout() {
    const set = (k) => (e) => setContact((c) => ({ ...c, [k]: e.target.value }));
    const ag = AGB_CONSENT[t.code] || AGB_CONSENT.en;
    const fg = FAGG_CONSENT[t.code] || FAGG_CONSENT.en;
    if (processing) {
      return (
        <div className="wz-card">
          {/* Im Bewertungs-Zweig gibt es kein geprüftes Profil zum Anzeigen. */}
          {reviewMode ? null : (
          <div className="del-demo removing removed">
            <ProfileCard c={selected} selectable={false} reviewsLabel={w.s2.reviews} />
            <div className="del-stamp"><div className="ok"><div className="ring"><Icon.check /></div></div></div>
          </div>
          )}
          <div className="processing">
            <div className="ring"></div>
            <b>{w.s5.processing}</b>
            <span>{w.s5.payNote}</span>
          </div>
        </div>
      );
    }
    return (
      <div className="wz-split">
        <div className="wz-card">
          <div className="wz-eyebrow"><Icon.lock size={14} /> {w.s5.eyebrow}</div>
          <h1 className="wz-h" style={{ fontSize: 26 }}>{w.s5.h}</h1>
          <p className="wz-sub" style={{ marginBottom: 22 }}>{w.s5.sub}</p>
          {dupOrder ? (() => { const D = DUP_TXT[t.code] || DUP_TXT.en; return (
            <div role="alert" style={{ background: "#fff4e0", color: "#5c3a00", borderRadius: 16, padding: "14px 16px", margin: "0 0 18px", fontSize: 14.5, lineHeight: 1.45 }}>
              <b style={{ display: "block", fontSize: 15.5, marginBottom: 4 }}>{D.t}</b>
              {D.p((dupOrder.orders || []).join(", "))}{" "}
              <a href={dashHref("/my-reviews") + (dupOrder.orders && dupOrder.orders[0] ? "?order=" + encodeURIComponent(dupOrder.orders[0]) : "")} style={{ fontWeight: 700, color: "#5c3a00", textDecoration: "underline" }}>{D.l}</a>
            </div>
          ); })() : null}
          <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <div className="form-grid">
              <div className={"fld full" + (errors.name ? " err" : "")}>
                <input value={contact.name} onChange={set("name")} placeholder={w.s5.f.name} aria-label={w.s5.f.name}
                  type="text" name="name" autoComplete="name" autoCapitalize="words" enterKeyHint="next" />
                {errors.name && <div className="emsg">{errors.name}</div>}
              </div>
              <div className={"fld full" + (errors.email ? " err" : "")}>
                <input value={contact.email} onChange={set("email")} placeholder={w.s5.f.email} aria-label={w.s5.f.email}
                  type="email" name="email" autoComplete="email" inputMode="email" autoCapitalize="off" spellCheck={false} enterKeyHint="next" />
                {errors.email && <div className="emsg">{errors.email}</div>}
              </div>
              <div className="fld full">
                <input value={contact.phone} onChange={set("phone")} placeholder={w.s5.f.phone} aria-label={w.s5.f.phone}
                  type="tel" name="tel" autoComplete="tel" inputMode="tel" enterKeyHint="next" />
              </div>
              <div className={"fld full" + (errors.company ? " err" : "")}>
                <input value={contact.company} onChange={set("company")} placeholder={w.s5.f.company} aria-label={w.s5.f.company}
                  type="text" name="organization" autoComplete="organization" enterKeyHint="done" />
                {errors.company && <div className="emsg">{errors.company}</div>}
              </div>
            </div>

            <label className={"agb-consent" + (errors.agb ? " err" : "")} style={{ display: "flex", gap: 11, alignItems: "flex-start", marginTop: 22, fontSize: 13, lineHeight: 1.5, cursor: "pointer" }}>
              <input type="checkbox" checked={agbOk}
                onChange={(e) => { setAgbOk(e.target.checked); if (e.target.checked) setErrors((x) => { const { agb, ...r } = x; return r; }); }}
                style={{ marginTop: 2, width: 18, height: 18, flexShrink: 0, accentColor: "var(--primary)", cursor: "pointer" }} />
              <span style={{ color: errors.agb ? "var(--danger)" : "inherit" }}>
                {ag.pre}
                <a href={asset(pagePath("agb", t.code))} target="_blank" rel="noopener noreferrer"
                  style={{ color: "var(--primary)", textDecoration: "underline", fontWeight: 700 }}
                  onClick={(e) => e.stopPropagation()}>{ag.agb}</a>
                {ag.mid}
                <a href={asset(pagePath("widerruf", t.code))} target="_blank" rel="noopener noreferrer"
                  style={{ color: "var(--primary)", textDecoration: "underline", fontWeight: 700 }}
                  onClick={(e) => e.stopPropagation()}>{ag.wid}</a>
                {ag.post}
              </span>
            </label>
            {errors.agb && <div className="emsg" style={{ marginTop: 7, color: "var(--danger)", fontSize: 12, fontWeight: 700 }}>{errors.agb}</div>}
            <label className={"agb-consent" + (errors.fagg ? " err" : "")} style={{ display: "flex", gap: 11, alignItems: "flex-start", marginTop: 12, fontSize: 13, lineHeight: 1.5, cursor: "pointer" }}>
              <input type="checkbox" checked={faggOk}
                onChange={(e) => { setFaggOk(e.target.checked); if (e.target.checked) setErrors((x) => { const { fagg, ...r } = x; return r; }); }}
                style={{ marginTop: 2, width: 18, height: 18, flexShrink: 0, accentColor: "var(--primary)", cursor: "pointer" }} />
              <span style={{ color: errors.fagg ? "var(--danger)" : "inherit" }}>{fg.txt}</span>
            </label>
            {errors.fagg && <div className="emsg" style={{ marginTop: 7, color: "var(--danger)", fontSize: 12, fontWeight: 700 }}>{errors.fagg}</div>}
            {revFlow && (() => { const rk = RISK_CONSENT[t.code] || RISK_CONSENT.en; return (
              <React.Fragment>
                <label className={"agb-consent" + (errors.risk ? " err" : "")} style={{ display: "flex", gap: 11, alignItems: "flex-start", marginTop: 12, fontSize: 13, lineHeight: 1.5, cursor: "pointer" }}>
                  <input type="checkbox" checked={riskOk}
                    onChange={(e) => { setRiskOk(e.target.checked); if (e.target.checked) setErrors((x) => { const { risk, ...r } = x; return r; }); }}
                    style={{ marginTop: 2, width: 18, height: 18, flexShrink: 0, accentColor: "var(--primary)", cursor: "pointer" }} />
                  <span style={{ color: errors.risk ? "var(--danger)" : "inherit" }}>
                    {rk.pre}
                    <a href={asset(pagePath("agb", t.code)) + "#7-5"} target="_blank" rel="noopener noreferrer"
                      style={{ color: "var(--primary)", textDecoration: "underline", fontWeight: 700 }}
                      onClick={(e) => e.stopPropagation()}>{rk.link}</a>
                    {rk.post}
                  </span>
                </label>
                {errors.risk && <div className="emsg" style={{ marginTop: 7, color: "var(--danger)", fontSize: 12, fontWeight: 700 }}>{errors.risk}</div>}
              </React.Fragment>
            ); })()}
            <button type="submit" className="btn btn-primary btn-block lg co-submit-desktop" style={{ marginTop: 16 }}>
              <Icon.lock size={18} /> {w.s5.button}
            </button>
          </form>
          <div className="wz-actions" style={{ marginTop: 18 }}>
            <button type="button" className="btn btn-secondary" onClick={() => go(service === "reset" ? 3 : 4)}><Icon.arrowLeft size={17} /> {w.back}</button>
            <button type="button" className="btn btn-primary grow co-submit-mobile" onClick={submit}><Icon.lock size={17} /> {wm.finish}</button>
          </div>
        </div>
        <div className="wz-aside">
          <OrderSummary />
          <CheckoutHelp lang={lang} />
          <div className="checkout-testi"><Testimonial q={conv.quotes[0]} tp={`${conv.reviewsN} · ${conv.trustpilot}`} /></div>
        </div>
      </div>
    );
  }

  function StepDone() {
    return (
      <div className="wz-card pad-lg">
        <div className="ty-hero">
          <div className="ty-check"><div className="core"><Icon.check /></div></div>
          <div className="wz-eyebrow" style={{ justifyContent: "center", color: "var(--success)" }}><Icon.checkCircle size={14} /> {w.s6.badge}</div>
          <h1 className="wz-h" style={{ fontSize: 30 }}>{w.s6.h}</h1>
          <p className="wz-sub" style={{ margin: "0 auto 0", textAlign: "center" }}>{w.s6.sub}</p>
          <div className="ty-order">{w.s6.order} <b>#{orderId}</b></div>
        </div>

        {/* Bewertungs-Produkt: nur die Bestätigung. Fragebogen und Lösch-Pipeline
           beschreiben das Profil-Produkt und wären hier irreführend. */}
        {!revFlow && (
        <div style={{ marginTop: 24 }}>
          <OrderForm orderId={orderId} lang={t.code} />
        </div>
        )}

        {/* Optionale Frage NACH der Bestellung (stört den Bestellweg nicht) —
           fließt nur aggregiert in den Datenreport ein (checks.reason). */}
        {!revFlow && (
        <div className="wz-reason wz-reason-done" role="group" aria-label={wr.q}>
          <div className="wz-reason-q">{wr.q} <span>({wr.opt})</span></div>
          <div className="wz-reason-chips">
            {Object.keys(wr.o).map((k) => (
              <button type="button" key={k} className={"wz-reason-chip" + (reason === k ? " on" : "")} aria-pressed={reason === k}
                onClick={() => { setReason(k); if (checkId) submitCheck({ checkId, reason: k }).catch(() => {}); }}>{wr.o[k]}</button>
            ))}
          </div>
          {reason ? <div className="wz-reason-thx">✓ {wr.thx}</div> : null}
        </div>
        )}

        {!revFlow && (
        <div style={{ marginTop: 30 }}>
          <h4 style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 18, margin: "0 0 6px" }}>{w.s6.pipeTitle}</h4>
          <div className="pipeline">
            {w.s6.pipe.map((s, i) => (
              <div className={"pl-step" + (s.done ? " done" : s.now ? " active" : "")} key={i}>
                {i < w.s6.pipe.length - 1 && <div className="pl-rail"></div>}
                <div className="pl-dot">{s.done ? <Icon.check /> : s.now ? <Icon.clock /> : <span style={{ width: 8, height: 8, borderRadius: "50%", background: "currentColor", display: "block" }}></span>}</div>
                <div className="pl-body">
                  <h4>{s.t}</h4>
                  <p>{s.d}</p>
                  {s.now && <span className="tnow"><Icon.clock size={13} /> {wm.now}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
        )}

        <div className="ty-next">
          <h4>{w.s6.nextTitle}</h4>
          <p>{w.s6.nextBody}</p>
        </div>

        {!reviewMode && (onOrm || onDeindex) && (
          <div className="done-cross">
            <div className="dc-head">
              <h4>{conv.doneCrossH}</h4>
              <p>{conv.doneCrossSub}</p>
            </div>
            <div className="dc-grid">
              <button className="dc-card" onClick={() => onOrm && onOrm()}>
                <span className="dc-ic"><Icon.eye size={22} /></span>
                <span className="dc-main">
                  <span className="dc-t">{conv.xsOrmTitle}</span>
                  <span className="dc-d">{conv.xsOrmDesc}</span>
                  <span className="dc-p">{conv.xsOrmPrice}</span>
                </span>
                <Icon.arrowRight className="dc-arrow" size={18} />
              </button>
              <button className="dc-card" onClick={() => onDeindex && onDeindex()}>
                <span className="dc-ic"><Icon.globe size={22} /></span>
                <span className="dc-main">
                  <span className="dc-t">{conv.xsPressTitle}</span>
                  <span className="dc-d">{conv.xsPressDesc}</span>
                  <span className="dc-p">{conv.xsPressPrice}</span>
                </span>
                <Icon.arrowRight className="dc-arrow" size={18} />
              </button>
            </div>
          </div>
        )}

        <div className="ty-cta-row">
          <button className="btn btn-primary lg" onClick={onExit}>{w.s6.home} <Icon.arrowRight size={18} /></button>
        </div>
      </div>
    );
  }

  const Top = <WizardTop homeHref={asset(localePath(t.code))} label={w.backHome} onExit={onExit ? () => askExit(onExit, "close") : undefined} />;

  /* ---- erste Seite: Service-Router (mit den anderen Dienstleistungen) ---- */
  function RouterScreen() {
    const pick = (id) => {
      if (id === "delete") setRouted(true);
      else if (id === "press") setPressMode(true);
      else if (id === "reviews") startReviewsFlow();
      else setUnsureStep(1);
    };
    // Bewertungs-Kachel nur außerhalb DACH — direkt hinter der Hauptkachel,
    // weil sie inhaltlich am nächsten dran ist.
    const routerTiles = reviewsBlocked(t.code)
      ? rc.tiles
      : [rc.tiles[0], { id: "reviews", ic: "starOff", t: rv.tileT, d: rv.tileD }, ...rc.tiles.slice(1)];
    if (unsureStep > 0) {
      return (
        <div className="wz-card pad-lg router">
          <div className="wz-eyebrow"><Icon.info size={14} /> {rc.qH}</div>
          <h1 className="wz-h" style={{ fontSize: 28 }}>{unsureStep === 1 ? rc.q1 : rc.q2}</h1>
          <div className="router-q" style={{ marginTop: 18 }}>
            {unsureStep === 1 ? (
              <React.Fragment>
                <button className="rq-opt" onClick={() => setRouted(true)}><Icon.check /> {rc.q1yes}</button>
                <button className="rq-opt" onClick={() => setUnsureStep(2)}><Icon.arrowRight /> {rc.q1no}</button>
              </React.Fragment>
            ) : (
              <React.Fragment>
                <button className="rq-opt" onClick={() => { setUnsureStep(0); setPressMode(true); }}><Icon.edit /> {rc.q2yes}</button>
                <button className="rq-opt" onClick={() => setRouted(true)}><Icon.trash /> {rc.q2no}</button>
              </React.Fragment>
            )}
          </div>
          <div className="wz-actions" style={{ marginTop: 18 }}>
            <button className="btn btn-secondary" onClick={() => setUnsureStep(unsureStep === 2 ? 1 : 0)}><Icon.arrowLeft size={17} /> {w.back}</button>
          </div>
        </div>
      );
    }
    return (
      <div className="wz-card pad-lg router">
        <div className="wz-eyebrow"><Icon.search size={14} /> {rc.routerEyebrow}</div>
        <h1 className="wz-h" style={{ fontSize: 30 }}>{rc.routerH}</h1>
        <p className="wz-sub">{rc.routerSub}</p>
        <div className="router-tiles">
          {routerTiles.map((tl) => {
            const I = Icon[tl.ic] || (tl.ic === "fileText" ? Icon.edit : Icon.trash);
            return (
              <button className={"router-tile" + (tl.id === "delete" ? " primary" : "")} key={tl.id} onClick={() => pick(tl.id)}>
                {tl.badge && <span className="rt-badge">{tl.badge}</span>}
                <span className="rt-ic"><I size={27} /></span>
                <span className="rt-main">
                  <span className="rt-t">{tl.t}</span>
                  <span className="rt-d">{tl.d}</span>
                </span>
                <Icon.arrowRight className="rt-arrow" size={20} />
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  /* ---- Wizard fürs Löschen einzelner Treffer in der Google-Suche (Presse/Auslistung) ---- */
  /* Bewertungs-Eingabe: Links über die Teilen-Funktion sammeln, „+" für weitere.
     Die beiden Bedingungen stehen als Pflicht-Kasten darüber, nicht im Fußnotentext. */
  /* Manuelle Bewertungs-Links (Teilen-Link oder Name + Text) — im eigenen
     Bewertungs-Zweig und als Rückfall in der Bewertungsauswahl (Schritt 5). */
  function manualLinks() {
    const setIt = (i, k) => (e) => { const u = reviewItems.slice(); u[i] = { ...u[i], [k]: e.target.value }; setReviewItems(u); setReviewErr(""); };
    const toggleAlt = (i) => () => { const u = reviewItems.slice(); u[i] = { ...u[i], alt: !u[i].alt }; setReviewItems(u); };
    const addUrl = () => setReviewItems([...reviewItems, { url: "", name: "", text: "", alt: false }]);
    const rmUrl = (i) => () => setReviewItems(reviewItems.filter((_, j) => j !== i));
    return (
        <div className="form-grid" style={{ marginTop: 18 }}>
          <div className="fld full">
            <label>{rv.urlLabel} <span style={{ color: "var(--danger)" }}>*</span></label>
            <div className="url-list">
              {reviewItems.map((it, i) => (
                <div key={i} style={{ marginBottom: 10 }}>
                  <div className="url-row">
                    <input value={it.url} onChange={setIt(i, "url")} placeholder="https://…" disabled={it.alt} style={it.alt ? { opacity: 0.45 } : undefined} />
                    {reviewItems.length > 1 ? <button type="button" className="url-rm" onClick={rmUrl(i)} aria-label="—"><Icon.x /></button> : null}
                  </div>
                  {/* Alternative, wenn der Teilen-Link nicht auffindbar ist:
                      Name + Bewertungstext identifizieren die Bewertung ebenso. */}
                  <button type="button" onClick={toggleAlt(i)}
                    style={{ background: "none", border: "none", padding: "4px 2px 0", cursor: "pointer", fontSize: 12.5, fontWeight: 700, color: "var(--primary)", fontFamily: "inherit" }}>
                    {it.alt ? "↩ " : ""}{rv.altBtn}
                  </button>
                  {it.alt ? (
                    <div style={{ marginTop: 6, display: "grid", gap: 6 }}>
                      <input value={it.name} onChange={setIt(i, "name")} placeholder={rv.altName}
                        style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--hairline)", fontSize: 14, fontFamily: "inherit", fontWeight: 600 }} />
                      <textarea value={it.text} onChange={setIt(i, "text")} placeholder={rv.altText} rows={3}
                        style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--hairline)", fontSize: 14, fontFamily: "inherit", fontWeight: 600, resize: "vertical" }} />
                    </div>
                  ) : null}
                </div>
              ))}
              <button type="button" className="url-add" onClick={addUrl}><span aria-hidden="true" style={{ fontWeight: 800, fontSize: 15, lineHeight: 1 }}>+</span> {rv.addUrl}</button>
            </div>
          </div>
        </div>
    );
  }

  function ReviewIntake() {
    const cont = () => {
      if (!reviewCount) { setReviewErr(rv.need); return; }
      if (pausedN) { setReviewErr(reviewPauseErr(lang)); return; }
      setContact((c) => ({ ...c, company: c.company || "" }));
      go(5); // direkt in den Checkout — keine Profilsuche, kein Schutzschritt
    };
    return (
      <div className="wz-card pad-lg">
        <div className="wz-eyebrow"><Icon.starOff size={14} /> {rv.tileT}</div>
        <h1 className="wz-h" style={{ fontSize: 26 }}>{rv.h}</h1>
        <p className="wz-sub">{rv.sub}</p>

        <div className="press-price">
          <div className="pp-ic"><Icon.info /></div>
          <div className="pp-body">
            <b>{rv.howH}</b>
            <p>1. {rv.how1}<br />2. {rv.how2}<br />3. {rv.how3}</p>
          </div>
        </div>

        {/* Erfolgschance + Preisstaffel (ersetzt die früheren zwei Bedingungen). */}
        {reviewInfoBox()}

        {/* Abrechnungsregeln: nur gelöschte Bewertungen zahlen, fällig am Löschtag. */}
        <div className="press-alt">
          <b><Icon.shieldCheck size={15} /> {rv.payH}</b>
          <p style={{ margin: "6px 0 0" }}>{(rv.pay1 || "").replace("{per}", money(rl, p.review) + " (" + vatNote(lang) + ")")}<br />{rv.pay2}</p>
        </div>

        {pickOn ? (
          <div className="rv-pick">
            <b className="rv-pick-h"><Icon.search size={15} /> {pk.h}</b>
            <p className="rv-pick-sub">{pk.sub}</p>
            {!pickPlace ? (
              <div className="url-row">
                <input value={pickQ} onChange={(e) => setPickQ(e.target.value)} placeholder={pk.ph}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); pickSearch(); } }} />
                <button type="button" className="btn btn-primary" onClick={pickSearch} disabled={pickPhase === "searching"}>{pk.btn}</button>
              </div>
            ) : (
              <div className="rv-pick-place">
                <span><b>{pickPlace.name}</b>{pickPlace.addr ? " · " + pickPlace.addr : ""}</span>
                <button type="button" className="rv-pick-link" onClick={() => { setPickPlace(null); setPickReviews([]); setPickPhase("idle"); }}>{pk.change}</button>
              </div>
            )}
            {pickPhase === "searching" || pickPhase === "loading" ? <p className="rv-pick-note">{pk.loading}</p> : null}
            {pickPhase === "error" ? <p className="rv-pick-note">{pk.err}</p> : null}
            {pickPhase === "cands" ? (
              <div className="rv-pick-cands">
                <span className="rv-pick-note">{pk.pickProfile}</span>
                {pickCands.map((c) => (
                  <button type="button" key={c.placeId} className="rv-pick-cand" onClick={() => pickLoad(c)}>
                    <b>{c.name}</b><span>{[c.rating ? "★ " + c.rating : "", c.addr].filter(Boolean).join(" · ")}</span>
                  </button>
                ))}
              </div>
            ) : null}
            {pickPhase === "list" ? (
              pickReviews.length ? (
                <div className="rv-pick-list">
                  {pickReviews.map((r) => {
                    return reviewItemRow(r);
                  })}
                </div>
              ) : <p className="rv-pick-note">{pk.none}</p>
            ) : null}
            {pickSel.length ? <p className="rv-pick-note"><b>{pickSel.length} {pk.selected}</b></p> : null}
          </div>
        ) : null}

        {pickOn ? <div className="rv-pick-or">{pk.or}</div> : null}
        {manualLinks()}

        <div className="summary" style={{ marginTop: 18 }}>
          {reviewSumRows()}
          <div className="sum-total"><span className="sl">{rv.total} <span className="vat-n">{vatNote(lang)}</span></span><span className="sv">{fmtMoney(rl, servicePriceNum)}</span></div>
        </div>

        {reviewErr ? <div className="fld-err" style={{ marginTop: 10, color: "var(--danger)", fontWeight: 700 }}>{reviewErr}</div> : null}

        <button className="btn btn-primary btn-block lg" style={{ marginTop: 18 }} onClick={cont}>
          <Icon.arrowRight size={18} /> {rv.btn}
        </button>
        <div className="wz-actions" style={{ marginTop: 16 }}>
          <button className="btn btn-secondary" onClick={() => setReviewMode(false)}><Icon.arrowLeft size={17} /> {w.back}</button>
        </div>
      </div>
    );
  }

  function PressIntake() {
    const set = (k) => (e) => setPressData({ ...pressData, [k]: e.target.value });
    const setUrl = (i) => (e) => { const urls = pressData.urls.slice(); urls[i] = e.target.value; setPressData({ ...pressData, urls }); };
    const addUrl = () => setPressData({ ...pressData, urls: [...pressData.urls, ""] });
    const rmUrl = (i) => () => setPressData({ ...pressData, urls: pressData.urls.filter((_, j) => j !== i) });
    const pressUrlsOk = (pressData.urls || []).some((u) => u && u.trim());
    const pressEmailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((pressData.email || "").trim());
    const pressCanSubmit = pressUrlsOk && pressEmailOk;
    const submitPress = () => {
      if (!pressCanSubmit) return;
      const urls = (pressData.urls || []).filter((u) => u && u.trim());
      // Landet im Admin-Panel als Bestellung „deindex" (Presse auslisten – Prüfung):
      // Links + Beschreibung als Notiz, damit die Partnerkanzlei sie prüfen kann.
      const note = `Links:\n${urls.join("\n") || "—"}\n\nBeschreibung: ${pressData.desc || "—"}\nAlternative (Verdrängung) gewünscht: ${pressData.orm === "yes" ? "ja" : "nein"}`;
      submitOrder({ service: "deindex", email: pressData.email, profile: "Presse-Auslistung", note, company: "", amount: 0, protAmount: 0, lang, country, orderId }).catch(() => {});
      setPressDone(true);
    };
    if (pressDone) {
      return (
        <div className="wz-card pad-lg">
          <div className="ty-hero">
            <div className="ty-check"><div className="core"><Icon.check /></div></div>
            <h1 className="wz-h" style={{ fontSize: 28 }}>{rc.pressDoneH}</h1>
            <p className="wz-sub" style={{ margin: "0 auto", textAlign: "center" }}>{rc.pressDoneSub}</p>
          </div>
          <div className="ty-cta-row"><button className="btn btn-secondary lg" onClick={onExit}>{w.s6.home}</button></div>
        </div>
      );
    }
    return (
      <div className="wz-card pad-lg">
        <div className="wz-eyebrow"><Icon.edit size={14} /> {rc.pressIntakeH}</div>
        <h1 className="wz-h" style={{ fontSize: 26 }}>{rc.pressIntakeH}</h1>
        <p className="wz-sub">{rc.pressIntakeSub}</p>
        <div className="press-price">
          <div className="pp-ic"><Icon.info /></div>
          <div className="pp-body"><b>{rc.pressPriceH}</b><p>{rc.pressPriceSub}</p></div>
        </div>
        <div className="form-grid">
          <div className="fld full">
            <label>{rc.pressUrl} <span style={{ color: "var(--danger)" }}>*</span></label>
            <div className="url-list">
              {pressData.urls.map((u, i) => (
                <div className="url-row" key={i}>
                  <input value={u} onChange={setUrl(i)} placeholder="https://…" />
                  {pressData.urls.length > 1 ? <button type="button" className="url-rm" onClick={rmUrl(i)} aria-label="Entfernen"><Icon.x /></button> : null}
                </div>
              ))}
              <button type="button" className="url-add" onClick={addUrl}><span aria-hidden="true" style={{ fontWeight: 800, fontSize: 15, lineHeight: 1 }}>+</span> {rc.pressAddUrl}</button>
            </div>
          </div>
          <div className="fld full"><label>{rc.pressEmail} <span style={{ color: "var(--danger)" }}>*</span></label><input value={pressData.email} onChange={set("email")} placeholder="name@firma.com" /></div>
          <div className="fld full"><label>{rc.pressDesc}</label><input value={pressData.desc} onChange={set("desc")} placeholder="" /></div>
        </div>
        <div className="press-alt">
          <b>{rc.pressAltQ}</b>
          <p>{rc.pressAltHint}</p>
          <div className="pa-opts">
            <button type="button" className={"pa-opt" + (pressData.orm === "yes" ? " sel" : "")} onClick={() => setPressData({ ...pressData, orm: "yes" })}><Icon.check /> {rc.pressAltYes}</button>
            <button type="button" className={"pa-opt" + (pressData.orm === "no" ? " sel" : "")} onClick={() => setPressData({ ...pressData, orm: "no" })}>{rc.pressAltNo}</button>
          </div>
        </div>
        <button className="btn btn-primary btn-block lg" style={{ marginTop: 18 }} disabled={!pressCanSubmit} onClick={submitPress}><Icon.shieldCheck size={18} /> {rc.pressBtn}</button>
        <div className="wz-actions" style={{ marginTop: 16 }}>
          <button className="btn btn-secondary" onClick={() => setPressMode(false)}><Icon.arrowLeft size={17} /> {w.back}</button>
        </div>
      </div>
    );
  }

  // Bewertungs-Zweig: eigene Eingabe, danach der reguläre Checkout (step 5/6).
  if (reviewMode && step < 5) {
    return (
      <div className="wz">
        {Top}
        <div className="wz-body" ref={bodyRef}><div className="step-panel" key={"rev"}>{ReviewIntake()}</div></div>
      </div>
    );
  }

  if (!routed && !pressMode && !reviewMode) {
    // Übersicht „Worum geht es?" im neuen Design (Redesign 10/2026). Die Fragen hinter
    // „Nicht sicher?" (unsureStep > 0) laufen vorerst weiter über RouterScreen().
    if (unsureStep === 0) {
      const bp = bpCopy(t.code);
      const q0 = conv.quotes[0];
      const pick = (id) => {
        if (id === "delete") setRouted(true);
        else if (id === "press") setPressMode(true);
        else if (id === "reviews") startReviewsFlow();
        else setUnsureStep(1);
      };
      // Bewertungs-Kachel nur außerhalb DACH (wie bisher).
      const tiles = [
        { id: "delete", img: "/assets/bestell/profil.webp", hl: true, badge: bp.badgeTop },
        ...(reviewsBlocked(t.code) ? [] : [{ id: "reviews", img: "/assets/bestell/bewertungen.webp" }]),
        { id: "press", img: "/assets/bestell/presse.webp" },
        { id: "unsure", img: "/assets/bestell/unsicher.webp", quiet: true },
      ];
      return (
        <div className="wz">
          {Top}
          <div className="bpr" ref={bodyRef}>
            <main className="bpr-main">
              <section>
                <h1 className="bpr-h1 bpr-fade">{rc.routerH}</h1>
                <p className="bpr-sub bpr-fade" style={{ animationDelay: ".04s" }}>{bp.sub0}</p>
                <div className="bpr-opts">
                  {tiles.map((tl, i) => (
                    <button type="button" key={tl.id} className={"bpr-op bpr-fade" + (tl.hl ? " hl" : "") + (tl.quiet ? " quiet" : "")} style={{ animationDelay: (0.08 + i * 0.04) + "s" }} onClick={() => pick(tl.id)}>
                      {tl.badge ? <span className="bpr-bdg">{tl.badge}</span> : null}
                      <span className="ic"><img src={asset(tl.img)} alt="" width={64} height={64} /></span>
                      <span className="tx"><b>{bp.tiles[tl.id][0]}</b><span>{bp.tiles[tl.id][1]}</span></span>
                      <LArrowRight className="ar" />
                    </button>
                  ))}
                </div>
              </section>
              <aside className="bpr-aside">
                <button type="button" className="bpr-expert" onClick={openTidioChat}>
                  <span className="avs"><img src={asset("/assets/bestell/avatar-matthias.webp")} alt="" width={40} height={40} /><img src={asset("/assets/bestell/avatar-max.webp")} alt="" width={40} height={40} /></span>
                  <span className="t"><b>{bp.expert}</b><span><i />{bp.online}</span></span>
                  <LArrowUpRight className="ar" />
                </button>
                <div className="bpr-quote">
                  <span className="st">{[0, 1, 2, 3, 4].map((k) => <LStar key={k} />)}</span>
                  <p>„{q0.q}"</p>
                  <div className="who"><span className="m">{q0.a.charAt(0)}</span><span><b>{q0.a}</b><small>{q0.r}</small></span></div>
                </div>
              </aside>
            </main>
          </div>
        </div>
      );
    }
    return (
      <div className="wz">
        {Top}
        {UnsureNew()}
      </div>
    );
  }
  if (pressMode) {
    return (
      <div className="wz">
        {Top}
        {PressNew()}
      </div>
    );
  }

  const bodies = [StepName, StepSearch, StepConfirm, StepService, service === "reviews" ? StepReviews : StepProtect, StepCheckout, StepDone];
  const Body = bodies[step];
  const wideStep = [0, 5].includes(step) && !processing;
  // Schritt 1 (Firmenname) im neuen Design (Redesign 10/2026); übrige Schritte noch alt.
  // Bewertungs-Wunsch + Profil in DE/AT: eigener Hinweis-Schritt statt der alten Leistungsauswahl.
  const reviewsNA = step === 3 && wantReviews && !reviewsAllowedFor(selected, t.code) && !processing;
  const protNew = step === 4 && !processing; // Schutz bzw. Bewertungsauswahl im neuen Design
  const newStep1 = ((step === 0 || step === 1 || step === 2 || step === 3) && !processing) || reviewsNA || protNew || step === 5 || step === 6; // neues Design (Schritt 1–7)
  /* Gemeinsame Bausteine für die Nebenwege im neuen Design. */
  function bprExpert() {
    const bp = bpCopy(t.code);
    return (
      <button type="button" className="bpr-expert" onClick={openTidioChat}>
        <span className="avs"><img src={asset("/assets/bestell/avatar-matthias.webp")} alt="" width={40} height={40} /><img src={asset("/assets/bestell/avatar-max.webp")} alt="" width={40} height={40} /></span>
        <span className="t"><b>{bp.expert}</b><span><i />{bp.online}</span></span>
        <LArrowUpRight className="ar" />
      </button>
    );
  }
  /* Schritt 3 · Bestätigen (unklares Profil / Prüf-Animation) im neuen Design. */
  function StepConfirmNew() {
    const bp = bpCopy(t.code);
    const nm = (selected && selected.name) || name;
    if (phase === "checking") {
      return (
        <div className="bpr bpr-s1" ref={bodyRef} key="cfchk">
          <main className="bpr-main">
            <section><BpSearchAnim title={bp.checkH} sub={bp.checkSub(<b key="n">{nm}</b>)} steps={bp.st} /></section>
            <aside className="bpr-aside bpr-hide-sm">{bprExpert()}</aside>
          </main>
        </div>
      );
    }
    const unsure = !!(selected && selected.unverified);
    const linkOk = isGMapsLink(profileLink);
    const cont = () => { persistCheck(); go(3); };
    const c = selected;
    const a = c && c.rating != null ? ratingAssessment(c.rating, lang) : null;
    const back = <button type="button" className="bpr-back" onClick={() => go(1)}><LArrowLeft /><span>{w.back}</span></button>;
    const primary = unsure && linkOk
      ? <button type="button" className="bpr-go" onClick={verifyWithLink}>{nil.checkBtn}<LArrowRight /></button>
      : <button type="button" className="bpr-go" onClick={cont}>{conv.toCheckout}<LArrowRight /></button>;
    return (
      <div className="bpr bpr-s1 bpr-s2" ref={bodyRef} key="cf">
        <main className="bpr-main">
          <section className="bpr-res">
            <h1 className="bpr-h1 bpr-fade">{unsure ? nil.h : w.s3.h}</h1>
            <p className="bpr-sub bpr-fade" style={{ animationDelay: ".05s" }}>{unsure ? nil.sub : w.s3.sub}</p>
            {c ? (
              <div className="bpr-cards">
                <div className="bpr-card sel bpr-fade" style={{ animationDelay: ".1s", cursor: "default" }}>
                  <span className="ph"><LBuilding /></span>
                  <span className="bd">
                    <span className="nm">{c.name}</span>
                    {c.cat ? <span className="cat">{c.cat}</span> : null}
                    {c.rating != null ? <span className="rate"><span className="st">{[0, 1, 2, 3, 4].map((k) => <LStar key={k} />)}</span><b>{c.rating}</b>· {c.reviews} {w.s2.reviews}</span> : null}
                    <span className="chips">
                      {a ? <span className="chip ok"><LCircleCheck />{a.label}</span> : null}
                      {c.addr ? <span className="chip n"><LMapPin />{c.addr}</span> : null}
                    </span>
                  </span>
                  <span className="selc"><LCheck /></span>
                </div>
              </div>
            ) : null}
            {unsure ? (
              <label className="bpr-fl bpr-fade" style={{ marginTop: 16, animationDelay: ".14s" }}>
                <input value={profileLink} onChange={(e) => setProfileLink(e.target.value)} placeholder=" " inputMode="url" aria-label={nil.linkLabel} />
                <span>{nil.linkLabel}</span>
              </label>
            ) : (
              <div className="bpr-alts bpr-fade" style={{ animationDelay: ".16s" }}>
                <button type="button" className="bpr-alt" onClick={() => go(0)}><span className="ai"><LSearch /></span><span className="tx">{wm.notMine}<small>{bp.altNotMineSub}</small></span><LArrowRight className="ar" /></button>
              </div>
            )}
            <div className="bpr-acts bpr-fade" style={{ animationDelay: ".22s" }}>{back}{primary}</div>
          </section>
          <aside className="bpr-aside bpr-hide-sm">{bprExpert()}</aside>
        </main>
        <div className="bpr-mbar">{back}{primary}</div>
      </div>
    );
  }
  /* „Nicht sicher?" – zwei Fragen im neuen Design. */
  function UnsureNew() {
    const opts = unsureStep === 1
      ? [[rc.q1yes, LCheck, () => setRouted(true)], [rc.q1no, LArrowRight, () => setUnsureStep(2)]]
      : [[rc.q2yes, LFile, () => { setUnsureStep(0); setPressMode(true); }], [rc.q2no, LTrash, () => setRouted(true)]];
    const backFn = () => setUnsureStep(unsureStep === 2 ? 1 : 0);
    return (
      <div className="bpr bpr-s1" ref={bodyRef} key={"uq" + unsureStep}>
        <main className="bpr-main">
          <section className="bpr-res">
            <div className="bpr-qk bpr-fade">{rc.qH} · {unsureStep}/2</div>
            <h1 className="bpr-h1 bpr-fade" style={{ animationDelay: ".03s" }}>{unsureStep === 1 ? rc.q1 : rc.q2}</h1>
            <div className="bpr-opts" style={{ marginTop: 28 }}>
              {opts.map(([lbl, Ic, fn], i) => (
                <button type="button" key={i} className="bpr-op bpr-iop bpr-fade" style={{ animationDelay: (0.08 + i * 0.04) + "s" }} onClick={fn}>
                  <span className="ic"><Ic className="icn" /></span><span className="tx"><b>{lbl}</b></span><LArrowRight className="ar" />
                </button>
              ))}
            </div>
            <div className="bpr-acts bpr-fade" style={{ animationDelay: ".18s" }}><button type="button" className="bpr-back" onClick={backFn}><LArrowLeft /><span>{w.back}</span></button></div>
          </section>
          <aside className="bpr-aside bpr-hide-sm">{bprExpert()}</aside>
        </main>
        <div className="bpr-mbar"><button type="button" className="bpr-back full" onClick={backFn}><LArrowLeft /><span>{w.back}</span></button></div>
      </div>
    );
  }
  /* Presse / Suchergebnisse – Anfrage-Formular im neuen Design (Absenden unverändert). */
  function PressNew() {
    const set = (k) => (e) => setPressData({ ...pressData, [k]: e.target.value });
    const setUrl = (i) => (e) => { const urls = pressData.urls.slice(); urls[i] = e.target.value; setPressData({ ...pressData, urls }); };
    const addUrl = () => setPressData({ ...pressData, urls: [...pressData.urls, ""] });
    const rmUrl = (i) => () => setPressData({ ...pressData, urls: pressData.urls.filter((_, j) => j !== i) });
    const ok = (pressData.urls || []).some((u) => u && u.trim()) && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test((pressData.email || "").trim());
    const submitPress = () => {
      if (!ok) return;
      const urls = (pressData.urls || []).filter((u) => u && u.trim());
      // Landet im Admin-Panel als Bestellung „deindex" (Presse auslisten – Prüfung).
      const note = `Links:\n${urls.join("\n") || "—"}\n\nBeschreibung: ${pressData.desc || "—"}\nAlternative (Verdrängung) gewünscht: ${pressData.orm === "yes" ? "ja" : "nein"}`;
      submitOrder({ service: "deindex", email: pressData.email, profile: "Presse-Auslistung", note, company: "", amount: 0, protAmount: 0, lang, country, orderId }).catch(() => {});
      setPressDone(true);
    };
    if (pressDone) {
      return (
        <div className="bpr bpr-s1" ref={bodyRef} key="pd">
          <main className="bpr-main">
            <section className="bpr-res">
              <div className="bpr-ok64 bpr-fade"><LCheck /></div>
              <h1 className="bpr-h1 bpr-fade" style={{ animationDelay: ".03s" }}>{rc.pressDoneH}</h1>
              <p className="bpr-sub bpr-fade" style={{ animationDelay: ".06s" }}>{rc.pressDoneSub}</p>
              <div className="bpr-acts" style={{ display: "flex", maxWidth: 360 }}><button type="button" className="bpr-go dark" onClick={onExit}>{w.s6.home}<LArrowRight /></button></div>
            </section>
            <aside className="bpr-aside">{bprExpert()}</aside>
          </main>
        </div>
      );
    }
    const back = <button type="button" className="bpr-back" onClick={() => setPressMode(false)}><LArrowLeft /><span>{w.back}</span></button>;
    const goBtn = <button type="button" className="bpr-go" disabled={!ok} onClick={submitPress}><LShieldCheck />{rc.pressBtn}</button>;
    return (
      <div className="bpr bpr-s1" ref={bodyRef} key="pr">
        <main className="bpr-main bpr-co">
          <section className="bpr-res">
            <h1 className="bpr-h1 bpr-fade">{rc.pressIntakeH}</h1>
            <p className="bpr-sub bpr-fade" style={{ animationDelay: ".04s" }}>{rc.pressIntakeSub}</p>
            <div className="bpr-note bpr-fade" style={{ animationDelay: ".08s" }}><LInfo /><span><b>{rc.pressPriceH}</b>{rc.pressPriceSub}</span></div>
            <div className="bpr-form bpr-fade" style={{ marginTop: 24, animationDelay: ".1s" }}>
              {pressData.urls.map((u, i) => (
                <label className="bpr-fl" key={i}>
                  <input value={u} onChange={setUrl(i)} placeholder=" " inputMode="url" style={pressData.urls.length > 1 ? { paddingRight: 56 } : undefined} />
                  <span>{rc.pressUrl}</span>
                  {pressData.urls.length > 1 ? <button type="button" className="rm" onClick={rmUrl(i)} aria-label="×"><LX /></button> : null}
                </label>
              ))}
              <button type="button" className="bpr-add" onClick={addUrl}><LPlus />{rc.pressAddUrl}</button>
              <label className="bpr-fl"><input value={pressData.email} onChange={set("email")} placeholder=" " type="email" inputMode="email" autoComplete="email" /><span>{rc.pressEmail}</span></label>
              <label className="bpr-fl"><input value={pressData.desc} onChange={set("desc")} placeholder=" " /><span>{rc.pressDesc}</span></label>
              <div className="bpr-palt">
                <b>{rc.pressAltQ}</b>
                <p>{rc.pressAltHint}</p>
                <div className="bpr-ropts" style={{ marginTop: 14 }}>
                  {[["yes", rc.pressAltYes], ["no", rc.pressAltNo]].map(([k, l]) => (
                    <button type="button" key={k} className={"bpr-rop two" + (pressData.orm === k ? " sel" : "")} onClick={() => setPressData({ ...pressData, orm: k })} aria-pressed={pressData.orm === k}>
                      <span className="rd" /><span className="tx"><b>{l}</b></span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="bpr-acts" style={{ marginTop: 18 }}>{back}{goBtn}</div>
            </div>
          </section>
          <aside className="bpr-aside bpr-hide-sm">{bprExpert()}</aside>
        </main>
        <div className="bpr-mbar">{back}{goBtn}</div>
      </div>
    );
  }
  /* Schritt 7 · Danke-Seite im neuen Design (Inhalte wie bisher: Fragebogen, „Warum soll das Profil weg?",
     Ablauf, nächste Schritte, weitere Leistungen, zur Startseite). */
  function StepDoneNew() {
    const bp = bpCopy(t.code);
    return (
      <div className="bpr bpr-s1" ref={bodyRef} key="done">
        <main className="bpr-main">
          <section className="bpr-res">
            <div className="bpr-ok64 bpr-fade"><LCheck /></div>
            <div className="bpr-okk bpr-fade"><LCircleCheck />{w.s6.badge}</div>
            <h1 className="bpr-h1 bpr-fade" style={{ animationDelay: ".03s" }}>{w.s6.h}</h1>
            <p className="bpr-sub bpr-fade" style={{ animationDelay: ".06s" }}>{w.s6.sub}</p>
            <div className="bpr-ordno bpr-fade" style={{ animationDelay: ".08s" }}>{w.s6.order} <b>#{orderId}</b></div>
            <div className="bpr-done bpr-fade" style={{ animationDelay: ".12s" }}>
              {!revFlow ? <OrderForm orderId={orderId} lang={t.code} look="bp" /> : null}
              {!revFlow ? (
                <div className="bpr-reason" role="group" aria-label={wr.q}>
                  <div className="q">{wr.q} <span>({wr.opt})</span></div>
                  <div className="chs">
                    {Object.keys(wr.o).map((k) => (
                      <button type="button" key={k} className={reason === k ? "on" : ""} aria-pressed={reason === k}
                        onClick={() => { setReason(k); if (checkId) submitCheck({ checkId, reason: k }).catch(() => {}); }}>{wr.o[k]}</button>
                    ))}
                  </div>
                  {reason ? <div className="thx">✓ {wr.thx}</div> : null}
                </div>
              ) : null}
              {!revFlow ? (
                <div className="bpr-pipe">
                  <h4>{w.s6.pipeTitle}</h4>
                  {w.s6.pipe.map((st, i) => (
                    <div className={"st" + (st.done ? " done" : st.now ? " now" : "")} key={i}>
                      <span className="dt">{st.done ? <LCheck /> : st.now ? <LClock /> : <i />}</span>
                      <span className="bd"><b>{st.t}</b><span>{st.d}</span>{st.now ? <em>{wm.now}</em> : null}</span>
                    </div>
                  ))}
                </div>
              ) : null}
              <div className="bpr-next"><b>{w.s6.nextTitle}</b><p>{w.s6.nextBody}</p></div>
              <div className="bpr-reason bpr-heard" role="group" aria-label={wh.q}>
                <div className="q">{wh.q} <span>({wh.opt})</span></div>
                <div className="chs">
                  {Object.keys(wh.o).map((k) => (
                    <button type="button" key={k} className={heard === k ? "on" : ""} aria-pressed={heard === k}
                      onClick={() => { setHeard(k); submitOrderSource(orderId, k).catch(() => {}); }}>{wh.o[k]}</button>
                  ))}
                </div>
                {heard ? <div className="thx">✓ {wh.thx}</div> : null}
              </div>
              {!reviewMode && (onOrm || onDeindex) ? (
                <div className="bpr-xs">
                  <b>{conv.doneCrossH}</b><p>{conv.doneCrossSub}</p>
                  <div className="g">
                    <button type="button" className="bpr-op quiet" onClick={() => onOrm && onOrm()}><span className="ic"><LEye className="icn" /></span><span className="tx"><b>{conv.xsOrmTitle}</b><span>{conv.xsOrmDesc} · {conv.xsOrmPrice}</span></span><LArrowRight className="ar" /></button>
                    <button type="button" className="bpr-op quiet" onClick={() => onDeindex && onDeindex()}><span className="ic"><LGlobe className="icn" /></span><span className="tx"><b>{conv.xsPressTitle}</b><span>{conv.xsPressDesc} · {conv.xsPressPrice}</span></span><LArrowRight className="ar" /></button>
                  </div>
                </div>
              ) : null}
              <div className="bpr-acts" style={{ display: "flex" }}><button type="button" className="bpr-go dark" onClick={onExit}>{w.s6.home}<LArrowRight /></button></div>
            </div>
          </section>
          <aside className="bpr-aside bpr-sticky">
            <button type="button" className="bpr-expert" onClick={openTidioChat}>
              <span className="avs"><img src={asset("/assets/bestell/avatar-matthias.webp")} alt="" width={40} height={40} /><img src={asset("/assets/bestell/avatar-max.webp")} alt="" width={40} height={40} /></span>
              <span className="t"><b>{bp.expert}</b><span><i />{bp.online}</span></span>
              <LArrowUpRight className="ar" />
            </button>
          </aside>
        </main>
      </div>
    );
  }
  /* Schritt 6 · Kasse im neuen Design: Formular + Einwilligungen links, rechts schwarze Bestell-Übersicht,
     Hilfe-Karte + Kundenstimme. Validierung/Absenden unverändert über submit(). */
  function StepCheckoutNew() {
    const bp = bpCopy(t.code);
    if (processing) {
      return (
        <div className="bpr bpr-s1" ref={bodyRef} key="proc">
          <main className="bpr-main bpr-solo">
            <section className="bpr-res"><div className="bpr-proc bpr-fade"><div className="bpr-spin" /><h1 className="bpr-h1">{w.s5.processing}</h1><p className="bpr-sub">{w.s5.payNote}</p></div></section>
          </main>
        </div>
      );
    }
    const set = (k) => (e) => { setContact((c) => ({ ...c, [k]: e.target.value })); if (errors[k]) setErrors((x) => { const y = { ...x }; delete y[k]; return y; }); };
    const ag = AGB_CONSENT[t.code] || AGB_CONSENT.en;
    const fg = FAGG_CONSENT[t.code] || FAGG_CONSENT.en;
    const ch = CHECKOUT_HELP[t.code] || CHECKOUT_HELP.en;
    const q0 = conv.quotes[0];
    const tpN = (String(conv.reviewsN || "").match(/[\d.,]+\+?/) || ["260+"])[0];
    const back = () => { if (revFlow && hasX) { setTempoOn(true); return; } go(service === "reset" ? 3 : 4); };
    const cur = revFlow ? rl : lang;
    const xp = xpCopy(t.code);
    const nm = (selected && selected.name) || name || contact.company;
    const svcLabel = service === "reset" ? bp.svc2[0] : bp.svc1[0];
    const protNm = { monthly: conv.protMonthlyName, yearly: yc(t.code).name, monitor: conv.protMonitorName, lifetime: conv.protLifetimeName };
    const fmtProt = (k) => k === "lifetime" ? money(lang, p.protLifetime) : k === "yearly" ? money(lang, p.protYearly) + yc(t.code).per : money(lang, k === "monitor" ? p.protMonitor : p.protMonthly) + bp.perMonth;
    const help = (
      <div className="bpr-help">
        <div className="hh"><span className="bpr-avs"><img src={asset("/assets/bestell/avatar-matthias.webp")} alt="" width={44} height={44} /><img src={asset("/assets/bestell/avatar-max.webp")} alt="" width={44} height={44} /></span><div><b>{ch.title}</b><span><i className="bpr-dot" />{ch.sub}</span></div></div>
        <div className="bpr-hb">
          <a className="wa" href="https://wa.me/43624593053000" target="_blank" rel="noopener noreferrer" onClick={() => trackContact("whatsapp")}><LMsg />WhatsApp</a>
          <a href={t.code === "de" ? "tel:08000900001" : "tel:+4362459305300"} onClick={() => trackContact("phone")}><LTel />{ch.phone}</a>
          <button type="button" onClick={openTidioChat}><LChat />{ch.chat}</button>
          <a href="mailto:helpdesk@rapid-remove.com"><LMail />{ch.email}</a>
        </div>
      </div>
    );
    const rev = (
      <div className="bpr-rev">
        <div className="tp"><span className="st">{[0, 1, 2, 3, 4].map((k) => <LStar key={k} />)}</span><small>{bp.verified}</small></div>
        <p>„{q0.q}"</p>
        <div className="bpr-who"><div className="m">{q0.a.charAt(0)}</div><div><b>{q0.a}</b><span>{q0.r}</span></div></div>
        <div className="ft"><span className="tpl"><LStar /></span><span>{(() => { const [r, rest] = bp.tpFoot(conv.rating, tpN); return <React.Fragment><b>{r}</b>{rest}</React.Fragment>; })()}</span></div>
      </div>
    );
    const ck = (checked, onChange, err, children) => (
      <label className={"bpr-ck" + (err ? " err" : "")}>
        <input type="checkbox" checked={checked} onChange={onChange} />
        <span className="bx"><LCheck /></span>
        <span>{children}</span>
      </label>
    );
    // Bestell-Button: EU/EWR/UK/CH brauchen „mit Zahlungspflicht“ (Button-Lösung, § 8 FAGG / § 312j BGB / UK CCR) – sonst (z. B. USA, Kanada, Australien) auf Englisch nur „Place order“ (09.11.2026).
    const coCc = String((revFlow ? revCountry : selected && (selected.cc || addrCountry(selected.addr || ""))) || "").toUpperCase();
    const orderLbl = t.code === "en" && coCc && !BUTTON_LAW_CC.has(coCc) ? "Place order" : bp.order;
    const orderBtn = <button type="submit" form="bpr-co" className="bpr-go"><LLock />{orderLbl}</button>;
    const backBtn = <button type="button" className="bpr-back" onClick={back}><LArrowLeft /><span>{w.back}</span></button>;
    return (
      <div className="bpr bpr-s1" ref={bodyRef} key="co">
        <main className="bpr-main bpr-co">
          <section className="bpr-res">
            <h1 className="bpr-h1 bpr-fade">{w.s5.h}</h1>
            <p className="bpr-sub bpr-fade" style={{ animationDelay: ".04s" }}>{bp.coSub}</p>
            {offerOk ? <div className="bpr-ofb bpr-fade" style={{ animationDelay: ".06s" }}><LFile /><span>{offerUi(t.code).banner(offerCtx.id, fmtOfferDate(offerCtx.validUntil))}</span></div> : null}
            {dupOrder ? (() => { const D = DUP_TXT[t.code] || DUP_TXT.en; return (
              <div className="bpr-alert" role="alert"><b>{D.t}</b>{D.p((dupOrder.orders || []).join(", "))}{" "}<a href={dashHref("/my-reviews") + (dupOrder.orders && dupOrder.orders[0] ? "?order=" + encodeURIComponent(dupOrder.orders[0]) : "")}>{D.l}</a></div>
            ); })() : null}
            <form id="bpr-co" className="bpr-form bpr-fade" style={{ animationDelay: ".08s" }} onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
              <label className={"bpr-fl" + (errors.name ? " err" : "")}><input value={contact.name} onChange={set("name")} placeholder=" " type="text" name="name" autoComplete="name" autoCapitalize="words" enterKeyHint="next" /><span>{bp.f.name}</span>{errors.name ? <div className="emsg">{errors.name}</div> : null}</label>
              <label className={"bpr-fl" + (errors.email ? " err" : "")}><input value={contact.email} onChange={set("email")} placeholder=" " type="email" name="email" autoComplete="email" inputMode="email" autoCapitalize="off" spellCheck={false} enterKeyHint="next" /><span>{bp.f.email}</span>{errors.email ? <div className="emsg">{errors.email}</div> : null}</label>
              <div className="bpr-two">
                <label className="bpr-fl"><input value={contact.phone} onChange={set("phone")} placeholder=" " type="tel" name="tel" autoComplete="tel" inputMode="tel" enterKeyHint="next" /><span>{bp.f.phone}</span>{!contact.phone ? <em>{bp.f.optional}</em> : null}</label>
                <label className={"bpr-fl" + (errors.company ? " err" : "")}><input value={contact.company} onChange={set("company")} placeholder=" " type="text" name="organization" autoComplete="organization" enterKeyHint="done" /><span>{bp.f.company}</span>{errors.company ? <div className="emsg">{errors.company}</div> : null}</label>
              </div>
              <div className="bpr-cks">
                {ck(agbOk, (e) => { setAgbOk(e.target.checked); if (e.target.checked) setErrors((x) => { const { agb, ...r } = x; return r; }); }, errors.agb, <React.Fragment>
                  {ag.pre}<a href={asset(pagePath("agb", t.code))} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>{ag.agb}</a>{ag.mid}<a href={asset(pagePath("widerruf", t.code))} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>{ag.wid}</a>{ag.post}
                </React.Fragment>)}
                {errors.agb ? <div className="emsg">{errors.agb}</div> : null}
                {ck(faggOk, (e) => { setFaggOk(e.target.checked); if (e.target.checked) setErrors((x) => { const { fagg, ...r } = x; return r; }); }, errors.fagg, fg.txt)}
                {errors.fagg ? <div className="emsg">{errors.fagg}</div> : null}
                {revFlow && (() => { const rk = RISK_CONSENT[t.code] || RISK_CONSENT.en; return (
                  <React.Fragment>
                    {ck(riskOk, (e) => { setRiskOk(e.target.checked); if (e.target.checked) setErrors((x) => { const { risk, ...r } = x; return r; }); }, errors.risk, <React.Fragment>
                      {rk.pre}<a href={asset(pagePath("agb", t.code)) + "#7-5"} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>{rk.link}</a>{rk.post}
                    </React.Fragment>)}
                    {errors.risk ? <div className="emsg">{errors.risk}</div> : null}
                  </React.Fragment>
                ); })()}
              </div>
              <div className="bpr-acts" style={{ marginTop: 14 }}>{backBtn}{orderBtn}</div>
              <div className="bpr-sec"><LShieldCheck />{bp.nothingToday}</div>
            </form>
          </section>
          <aside className="bpr-aside bpr-sticky">
            <div className="bpr-cos">
              <div className="pf"><div className="ph"><LMapPin /></div><div><b>{nm}</b><span>{revFlow ? bp.delN(reviewCount) : svcLabel}</span></div></div>
              <div className="lines">
                {revFlow ? (<React.Fragment>
                  {rq.n99 ? <div className="ln"><span>{rq.n99} × {money(cur, freshUnit)}<small>{xp.fresh} · {xp.tf99}</small></span><b>{fmtMoney(cur, rq.n99 * freshUnit)}</b></div> : null}
                  {rq.n250 ? <div className="ln"><span>{rq.n250} × {money(cur, PRICE_V2_OTHER)}<small>{xp.other} · {xp.otherSub}{rvx ? "" : " · " + xp.stdD}</small></span><b>{fmtMoney(cur, rq.n250 * PRICE_V2_OTHER)}</b></div> : null}
                  {rq.pct ? <div className="ln dc"><span>{pk.discLbl} −{rq.pct} %</span><b>−{fmtMoney(cur, rq.discount)}</b></div> : null}
                  {rq.bf ? <div className="ln dc"><span>Black Friday −{rq.bf} %</span><b>−{fmtMoney(cur, rq.discount)}</b></div> : null}
                  {hasX && !xAvail ? (
                    <div className="ln xo na"><span><LZap className="bpx-z" />{xp.row}<small>{xp.na}</small></span><b className="na">{xp.naS}</b></div>
                  ) : hasX ? (
                    <div className={"ln xo" + (rvx ? " on" : "")}>
                      <span><LZap className="bpx-z" />{xp.row}<small>{(() => { const xd0 = expressWeekend() ? fmtXDue(expressDueMs(), t.code) : ""; const sub = xd0 ? xp.rowSubBy(money(cur, EXPRESS_FEE), xd0) : xp.rowSub(money(cur, EXPRESS_FEE), EXPRESS_HOURS); const pt = sub.split(" · "); return rvx ? `${rq.n250} × ${money(cur, EXPRESS_FEE)} · ${pt.length > 1 ? pt.slice(1).join(" · ") : sub}` : sub; })()}</small></span>
                      <button type="button" className={"bpr-sw" + (rvx ? " on" : "")} role="switch" aria-checked={rvx} aria-label={xp.row} onClick={() => setRvx(!rvx)}><b>+{fmtMoney(cur, rq.n250 * EXPRESS_FEE)}</b><i /></button>
                    </div>
                  ) : null}
                </React.Fragment>) : (<React.Fragment>
                  <div className="ln"><span>{svcLabel}<small>{profBig && profRc ? bg.h(profRc) + " · " : ""}{vatNote(lang)} · {bp.payOnSuccess}</small></span><b>{fmtMoney(lang, servicePriceNum)}</b></div>
                  {profBig ? null : xOk ? (
                  <div className={"ln xo" + (express ? " on" : "")}>
                    <span>{wm.expressTile}<small>{bp.expressSub}</small></span>
                    <button type="button" className={"bpr-sw" + (express ? " on" : "")} role="switch" aria-checked={express} aria-label={wm.expressTile} onClick={() => setExpress(!express)}><b>+{money(lang, p.express)}</b><i /></button>
                  </div>
                  ) : (
                  <div className="ln xo na"><span>{wm.expressTile}<small>{xp.naH}</small></span><b className="na">{xp.naS}</b></div>
                  )}
                  {protection ? <div className="ln"><span>{protNm[protection]}<small>{vatNote(lang)} · {bp.fromDel}</small></span><b>{fmtProt(protection)}</b></div> : null}
                </React.Fragment>)}
              </div>
              <div className="tot"><span>{bp.total} · {vatNote(lang)}</span><b>{fmtMoney(cur, oneTimeTotal)}</b></div>
              {!revFlow && profBig ? <p className="bpr-fpn bpr-big"><LInfo /><span>{bg.p}</span></p> : null}
              {!revFlow ? <p className="bpr-fpn"><LInfo /><span>{bp.fpCo} <button type="button" onClick={() => setFpInfo(true)}>{bp.fpMore}</button></span></p> : null}
              <div className="now"><span><LCircleCheck />{bp.today}</span><b>{money(cur, w.s5.dueNow)}</b></div>
              <button type="button" className={"more" + (coHow ? " open" : "")} onClick={() => setCoHow(!coHow)} aria-expanded={coHow}><LInfo />{bp.how}<LChevron /></button>
              {coHow ? <div className="bpr-how">{(revFlow ? bp.howA : bp.howB).map(([b, tx], i) => <div key={i}><i>{i + 1}</i><span><b>{b}</b>{tx}</span></div>)}</div> : null}
            </div>
            <div className="bpr-side">{help}{rev}</div>
          </aside>
        </main>
        <div className="bpr-mbar bpr-mbar2">
          <div className="ln2"><span>{bp.total}</span><b className="big">{fmtMoney(cur, oneTimeTotal)}</b></div>
          <div className="bt">{backBtn}{orderBtn}</div>
        </div>
      </div>
    );
  }
  /* Schritt 5A · Bewertungen auswählen im neuen Design (Ladeanimation → Liste mit Suche/Filter, rechts Summe). */
  function manualLinksNew() {
    const setIt = (i, k) => (e) => { const u = reviewItems.slice(); u[i] = { ...u[i], [k]: e.target.value }; setReviewItems(u); setReviewErr(""); };
    const toggleAlt = (i) => () => { const u = reviewItems.slice(); u[i] = { ...u[i], alt: !u[i].alt }; setReviewItems(u); };
    const addUrl = () => setReviewItems([...reviewItems, { url: "", name: "", text: "", alt: false }]);
    const rmUrl = (i) => () => setReviewItems(reviewItems.filter((_, j) => j !== i));
    return (
      <div className="bpr-manual">
        {reviewItems.map((it, i) => (
          <React.Fragment key={i}>
            {it.alt ? (<React.Fragment>
              <label className="bpr-fl"><input value={it.name || ""} onChange={setIt(i, "name")} placeholder=" " /><span>{rv.altName}</span></label>
              <label className="bpr-fl"><textarea value={it.text || ""} onChange={setIt(i, "text")} placeholder=" " rows={3} /><span>{rv.altText}</span></label>
            </React.Fragment>) : (
              <label className="bpr-fl">
                <input value={it.url || ""} onChange={setIt(i, "url")} placeholder=" " inputMode="url" style={reviewItems.length > 1 ? { paddingRight: 56 } : undefined} />
                <span>{rv.urlLabel}</span>
                {reviewItems.length > 1 ? <button type="button" className="rm" onClick={rmUrl(i)} aria-label="×"><LX /></button> : null}
              </label>
            )}
            {!it.alt && it.res ? (it.res.busy ? <div className="bpr-mres">{LKR(t.code).busy}</div>
              : it.res.ok && reviewPaused(it.res) ? <div className="bpr-mres bad"><b>{it.res.name || "Google"}</b><BprStars n={it.res.rating} /><span>{(reviewHasText(it.res) ? LKR(t.code).old : LKR(t.code).nt.split(" · ")[0]) + " · " + reviewPauseText(lang)}</span></div>
              : it.res.ok ? <div className="bpr-mres ok"><b>{it.res.name || "Google"}</b><BprStars n={it.res.rating} /><span>{reviewHasText(it.res) ? (reviewIsOld(it.res) ? LKR(t.code).old : LKR(t.code).recent) : LKR(t.code).nt}</span></div>
              : <div className={"bpr-mres" + (it.res.fail === "other_profile" ? " bad" : "")}>{it.res.fail === "other_profile" ? LKR(t.code).other : LKR(t.code).later}</div>) : null}
            <button type="button" className="alt" onClick={toggleAlt(i)}>{it.alt ? "↩ " + rv.urlLabel : rv.altBtn}</button>
          </React.Fragment>
        ))}
        <button type="button" className="bpr-add" onClick={addUrl}><LPlus />{rv.addUrl}</button>
      </div>
    );
  }
  /* Preismodell 2 · Schritt „Wie schnell?" (nur wenn 250er-Bewertungen gewählt sind): Standard oder Express (+100 je 250er,
     Ziel gelöscht in 30 Std., sonst entfällt der Aufpreis automatisch). Danach Kasse; dort bleibt Express als Schalter. */
  function StepTempoNew() {
    const bp = bpCopy(t.code);
    const xp = xpCopy(t.code);
    const back = () => { setTempoOn(false); go(4); };
    const goCo = () => setTempoOn(false);
    const f = money(rl, EXPRESS_FEE);
    // Express-Frist (17.10.2026): Start Mo–Fr 12:00 → 30 Std., sonst spätestens Dienstag 24:00 (Wiener Zeit) – Anzeige in Ortszeit.
    const xwk = expressWeekend();
    const xd = xwk ? fmtXDue(expressDueMs(), t.code) : "";
    return (
      <div className="bpr bpr-s1" ref={bodyRef} key="tempo">
        <main className="bpr-main">
          <section className="bpr-res">
            <h1 className="bpr-h1 bpr-fade">{xp.h}</h1>
            <p className="bpr-sub bpr-fade" style={{ animationDelay: ".04s" }}>{xp.sub}</p>
            <div className="bpr-ropts">
              <button type="button" className={"bpr-rop bpr-fade" + (!rvx ? " sel" : "")} style={{ animationDelay: ".1s" }} onClick={() => setRvx(false)} aria-pressed={!rvx}>
                <span className="rd" />
                <span className="tx"><b>{xp.stdT}</b><span>{xp.stdD}</span></span>
                <span className="pr"><strong>{xp.stdP}</strong><small>{xp.stdS}</small></span>
              </button>
              {xAvail ? (
              <button type="button" className={"bpr-rop bpx-xop bpr-fade" + (rvx ? " sel" : "")} style={{ animationDelay: ".13s" }} onClick={() => setRvx(true)} aria-pressed={rvx}>
                <span className="bpr-bdg bpx-bdg"><LZap />{xp.xBadge}</span>
                <span className="rd" />
                <span className="tx"><b>{xp.xT}</b><span>{xwk ? xp.xBy(xd) : xp.xD(EXPRESS_HOURS)}</span></span>
                <span className="pr"><strong>+{f}</strong><small>{xp.xS}</small></span>
              </button>
              ) : (
              <div className="bpr-rop bpx-xop bpx-na bpr-fade" style={{ animationDelay: ".13s" }} aria-disabled="true">
                <span className="rd" />
                <span className="tx"><b>{xp.xT}</b><span>{xp.na}</span></span>
                <span className="pr"><strong>{xp.naS}</strong></span>
              </div>
              )}
            </div>
            {rvx ? (
              <ul className="bpr-swf bpx-g bpr-fade">
                <li><LCircleCheck />{xp.g1}</li>
                <li><LCircleCheck />{xp.g2}</li>
                <li><LCircleCheck />{xwk ? xp.g3By(xd) : xp.g3(EXPRESS_HOURS)}</li>
              </ul>
            ) : null}
            <div className="bpx-cmp bpr-fade" style={{ animationDelay: ".16s" }}>
              <div className="h"><LClock />{xp.cmpH}</div>
              <div className={"r" + (!rvx ? " on" : "")}><span>{xp.cmpStd}{rq.n99 ? " · " + money(rl, PRICE_V2_OTHER) : ""}</span><div className="bar"><i style={{ width: durBarW(dur.other, dur) }} /></div><b>{xp.cmpStdV}</b></div>
              {rq.n99 ? <div className="r"><span>{xp.cmpStd} · {money(rl, freshUnit)}</span><div className="bar"><i style={{ width: durBarW(dur.fresh, dur) }} /></div><b>{xp.d99}</b></div> : null}
              {xAvail ? <div className={"r x" + (rvx ? " on" : "")}><span>{xp.cmpX}</span><div className="bar"><i style={{ width: "12%" }} /></div><b>{xwk ? xp.cmpXBy(fmtXDueShort(expressDueMs(), t.code)) : xp.cmpXV(EXPRESS_HOURS)}</b></div> : null}
            </div>
            <p className="bpr-fpn bpx-swn"><LInfo /><span>{xAvail ? xp.startNote + (xwk ? " " + xp.xWk : "") + " " : ""}{rq.n99 ? xp.only(rq.n99) : ""}</span></p>
            <div className="bpr-acts bpr-fade" style={{ animationDelay: ".22s" }}>
              <button type="button" className="bpr-back" onClick={back}><LArrowLeft /><span>{w.back}</span></button>
              <button type="button" className="bpr-go" onClick={goCo}>{xp.toCo}<LArrowRight /></button>
            </div>
          </section>
          <aside className="bpr-aside bpr-sticky">
            <div className="bpr-sum">
              <div className="lb">{bp.yourSel}</div>
              <div className="tot">{fmtMoney(rl, servicePriceNum)}<span className="vat-n">{vatNote(lang)}</span></div>
              <div className="rows rv">
                <div><span>{bp.selN(reviewCount)}</span><b>{fmtMoney(rl, servicePriceNum - rq.xTotal)}</b></div>
                <div className={rvx ? "xo" : ""}><span>{rvx ? xp.line(rq.nX, f) : xp.stdT}</span><b>{rvx ? "+" + fmtMoney(rl, rq.xTotal) : xp.stdP}</b></div>
              </div>
              <button type="button" className="bpr-go" onClick={goCo}>{xp.toCo}<LArrowRight /></button>
              <div className="pay">{bp.payAfter}</div>
            </div>
          </aside>
        </main>
        <div className="bpr-mbar bpr-mbar2">
          <div className="ln2"><span>{rvx ? xp.xT + " · " + xp.appliesTo(rq.nX) : xp.stdT + " · " + xp.cmpStdV}</span><b className="big">{fmtMoney(rl, servicePriceNum)}</b></div>
          <div className="bt"><button type="button" className="bpr-back" onClick={back}><LArrowLeft /><span>{w.back}</span></button><button type="button" className="bpr-go" onClick={goCo}>{xp.toCo}<LArrowRight /></button></div>
        </div>
      </div>
    );
  }
  function StepReviewsNew() {
    const bp = bpCopy(t.code);
    const manualOnly = pickPhase === "manual";
    const nameShown = (selected && selected.name) || name;
    if (!manualOnly && (pickPhase === "loading" || pickPhase === "idle" || (pickPhase === "list" && !revShow))) {
      return (
        <div className="bpr bpr-s1" ref={bodyRef} key="rvl">
          <main className="bpr-main bpr-solo">
            <section className="bpr-res">
              <BprReviewsLoader done={pickPhase === "list"} actual={(pickReviews || []).length}
                estimate={Math.max(8, Math.min(60, Number(selected && selected.reviews) || 24))}
                onFinish={() => setRevShow(true)} title={pk.loading} sub={bp.ldSub(<b key="n">{nameShown}</b>)} found={bp.ldFound} />
            </section>
          </main>
        </div>
      );
    }
    const all = pickReviews || [];
    const q = pickQ2.trim().toLowerCase();
    const shown = all.filter((r) => q
      ? (String(r.name || "").toLowerCase().includes(q) || String(r.text || "").toLowerCase().includes(q))
      : (pickFilter === "all" || (r.rating >= 1 && r.rating <= 3)));
    const allSel = shown.some((r) => !reviewPaused(r)) && shown.filter((r) => !reviewPaused(r)).every((r) => pickSel.some((x) => x.id === r.id));
    const shownOk = shown.filter((r) => !reviewPaused(r)); // Pause: nur wählbare
    const toggleAll = () => setPickSel((sel) => allSel ? sel.filter((x) => !shown.some((r) => r.id === x.id)) : [...sel, ...shownOk.filter((r) => !sel.some((x) => x.id === r.id))]);
    const n = reviewCount;
    const hint = discountNudge(n, pk);
    const cont = () => { if (!n) { setReviewErr(rv.need); return; } if (pausedN) { setReviewErr(reviewPauseErr(lang)); return; } setReviewErr(""); setTempoOn(hasX); go(5); };
    const back = () => go(manualOnly ? 1 : 3);
    const priceOf = (r) => listPriceV2({ nt: !reviewHasText(r), days: r.days }); // Preismodell 2: 199 (250er pausiert)
    const row = (r, k) => {
      const on = pickSel.some((x) => x.id === r.id);
      const m = revMethod(r);
      const hasT = reviewHasText(r);
      const off = reviewPaused(r) && !on; // Pause 05.11.2026
      return (
        <button type="button" key={r.id} className={"bpr-rv" + (on ? " sel" : "") + (off ? " paused" : "")} style={{ "--i": Math.min(k, 12) }} onClick={() => pickToggle(r)} aria-pressed={on} aria-disabled={off || undefined}>
          <span className="bpr-cb"><LCheck /></span>
          <span className="bd">
            <span className="bpr-rh"><b>{r.name}</b><BprStars n={r.rating} />{r.date ? <span className="ago">{relAge(r.days, lang)}</span> : null}</span>
            <span className={"bpr-rt" + (hasT ? "" : " none")}>{hasT ? r.text : bp.noText}</span>
            <span className="bpr-tags">
              {/* Preismodell 2: kein Software-Hinweis mehr für den Kunden – nur Kategorie + Preis. */}
              {off ? <span className="bpr-tag">{!hasT ? bp.cat.nt : bp.cat.legal}</span> : null}
              {off ? <span className="bpr-tag pause"><LClock />{reviewPauseText(lang)}</span> : null}
              {!off && m !== "sw" ? <span className="bpr-tag ok"><LCircleCheck />{bp.tag[m]}</span> : null}
              {!off ? <span className="bpr-tag">{!hasT ? bp.cat.nt : reviewIsOld(r) ? bp.cat.legal : bp.cat.std}</span> : null}
              {!off ? <span className="bpr-tag pr">{money(rl, priceOf(r))} {vatNote(lang)}</span> : null}
            </span>
          </span>
        </button>
      );
    };
    const hasManual = showManual || reviewItems.some((it) => (it.url || "").trim() || (it.name || "").trim());
    const list = manualOnly ? null : (<React.Fragment>
      {all.length ? (<React.Fragment>
        <div className="bpr-tools">
          <label className="bpr-rsrch"><LSearch /><input type="search" value={pickQ2} onChange={(e) => setPickQ2(e.target.value)} placeholder={pk.qPh} aria-label={pk.qPh} enterKeyHint="search" />{pickQ2 ? <button type="button" onClick={() => setPickQ2("")} aria-label="×"><LX /></button> : null}</label>
          <div className="bpr-seg"><button type="button" className={pickFilter === "low" && !q ? "on" : ""} onClick={() => { setPickFilter("low"); setPickQ2(""); }}>{pk.f13}</button><button type="button" className={pickFilter === "all" && !q ? "on" : ""} onClick={() => { setPickFilter("all"); setPickQ2(""); }}>{pk.fAll}</button></div>
        </div>
        <div className="bpr-meta"><span>{bp.nRev(shown.length)}</span>{shown.length ? <button type="button" onClick={toggleAll}>{allSel ? bp.selNone : bp.selAll}</button> : null}</div>
        {shown.length ? <div className="bpr-list">{shown.map(row)}</div> : <div className="bpr-empty">{q ? pk.noMatch.replace("{q}", pickQ2.trim()) : pk.empty}</div>}
      </React.Fragment>) : <div className="bpr-empty" style={{ marginTop: 24 }}>{pickPhase === "error" ? pk.err : pk.none}</div>}
      {all.length && !hasManual
        ? <button type="button" className="bpr-link" style={{ marginTop: 16 }} onClick={() => setShowManual(true)}><LPencil />{pk.notListed}</button>
        : manualLinksNew()}
    </React.Fragment>);
    return (
      <div className="bpr bpr-s1" ref={bodyRef} key="rv">
        <main className="bpr-main">
          <section className="bpr-res">
            <h1 className="bpr-h1 bpr-fade">{manualOnly ? pk.manualH : pk.stepH}</h1>
            <p className="bpr-sub bpr-fade" style={{ animationDelay: ".04s" }}>{manualOnly ? pk.manualNote : pk.stepSub}</p>
            <button type="button" className="bpr-link bpr-fade" style={{ animationDelay: ".06s" }} onClick={() => setPriceInfo(true)}><LInfo />{pk.infoH}</button>
            {manualOnly ? manualLinksNew() : list}
            {reviewErr ? <div className="bpr-err">{reviewErr}</div> : null}
          </section>
          <aside className="bpr-aside bpr-sticky">
            <div className="bpr-sum">
              <div className="lb">{bp.selN(n)}</div>
              <div className="tot">{fmtMoney(rl, servicePriceNum)}<span className="vat-n">{vatNote(lang)}</span></div>
              <div className="rows rv">
                {n ? (<React.Fragment>
                  <div><span>{bp.subtotal}</span><b>{fmtMoney(rl, rq.subtotal)}</b></div>
                  {rq.pct ? <div className="dc"><span>{pk.discLbl} −{rq.pct} %</span><b>−{fmtMoney(rl, rq.discount)}</b></div> : null}
                  {rq.bf ? <div className="dc"><span>Black Friday −{rq.bf} %</span><b>−{fmtMoney(rl, rq.discount)}</b></div> : null}
                  {rq.nX ? <div className="xo"><span>{xpCopy(t.code).line(rq.nX, money(rl, EXPRESS_FEE))}</span><b>+{fmtMoney(rl, rq.xTotal)}</b></div> : null}
                </React.Fragment>) : <div><span>{bp.pickOne}</span></div>}
              </div>
              {hint ? <div className="hint"><LSparkles /><span>{hint}</span></div> : null}
              <button type="button" className="bpr-go" disabled={!n} onClick={cont}>{bp.toCo}<LArrowRight /></button>
              <div className="pay">{bp.payAfter}</div>
            </div>
            <div className="bpr-bkw"><button type="button" className="bpr-back" onClick={back}><LArrowLeft /><span>{w.back}</span></button></div>
          </aside>
        </main>
        <div className="bpr-mbar bpr-mbar2">
          <div className="ln2"><span>{bp.selShort(n)}{rq.pct ? " · −" + rq.pct + " %" : ""}{hint ? <span className="h">{hint}</span> : null}</span><b className="big">{fmtMoney(rl, servicePriceNum)}</b></div>
          <div className="bt"><button type="button" className="bpr-back" onClick={back}><LArrowLeft /><span>{w.back}</span></button><button type="button" className="bpr-go" disabled={!n} onClick={cont}>{bp.toCo}<LArrowRight /></button></div>
        </div>
      </div>
    );
  }
  /* Schritt 5 · Schutz im neuen Design: 3 Schutz-Optionen + „Ohne Schutz" (Warnung + Rückkehr-Animation), rechts Ihre Auswahl. */
  function StepProtectNew() {
    const bp = bpCopy(t.code);
    const ab = abc(t.code);
    const ak = askc(t.code);
    const isAbo = protection === "monthly" || protection === "yearly";
    const bill = isAbo ? protection : aboBill;
    const yr = bill === "yearly";
    const mN = num(p.protMonthly), yN = num(p.protYearly);
    const saveV = fmtMoney(lang, Math.round((mN * 12 - yN) * 100) / 100);
    const pmV = fmtMoney(lang, Math.round((yN / 12) * 100) / 100);
    const yearOfM = fmtMoney(lang, Math.round(mN * 12 * 100) / 100);
    const pickBill = (k) => { setAboBill(k); setProtection(k); };
    const protNames = { monthly: ab.nameM, yearly: ab.nameY, lifetime: conv.protLifetimeName };
    const fmtProt = (k) => k === "lifetime" ? money(lang, p.protLifetime) : k === "yearly" ? fmtMoney(lang, yN) + yc(t.code).per : fmtMoney(lang, mN) + bp.perMonth;
    const protName = protection ? protNames[protection] || bp.protNone : bp.protNone;
    const svcLabel = service === "reset" ? bp.svc2[0] : bp.svc1[0];
    const back = () => go(3);
    const goCo = () => go(5);
    const Ck = () => <span className="ck"><LCheck /></span>;
    return (
      <div className="bpr bpr-s1" ref={bodyRef} key="prot">
        <main className="bpr-main">
          <section className="bpr-res">
            <h1 className="bpr-h1 bpr-fade">{bp.protH}</h1>
            <p className="bpr-sub bpr-fade" style={{ animationDelay: ".04s" }}>{bp.protSub}</p>
            {protAsk !== "yes" ? <p className="bpr-sub bpr-fade" style={{ animationDelay: ".07s" }}>{ak.why}</p> : null}
            {protAsk !== "yes" ? (
              <div className="bpr-ropts">
                <button type="button" className="bpr-rop bpr-fade" style={{ animationDelay: ".1s" }} onClick={() => { setProtAsk("yes"); setProtection(aboBill || "yearly"); }} aria-pressed={false}>
                  <span className="rd" />
                  <span className="tx"><b>{ak.yes}</b><span>{ak.yesD(pmV)}</span></span>
                </button>
                <button type="button" className="bpr-rop none bpr-fade" style={{ animationDelay: ".14s" }} onClick={() => { setProtAsk(null); setProtection(null); go(5); }} aria-pressed={false}>
                  <span className="rd" />
                  <span className="tx"><b>{ak.no}</b><span>{ak.noD}</span></span>
                </button>
              </div>
            ) : (<React.Fragment>
            <div className="bpr-ropts bpr-ropts-abo">
              <div className={"bpr-abo bpr-fade" + (isAbo ? " on" : "")} style={{ animationDelay: ".1s" }}>
                <span className="bdg"><LStar />{ab.badge}</span>
                <div className="hd">
                  <button type="button" className="pick" onClick={() => setProtection(bill)} aria-pressed={isAbo}>
                    <span className={"rd" + (isAbo ? " on" : "")} />
                    <span className="tx"><b>{ab.title}</b><span>{ab.desc}</span></span>
                  </button>
                  <div className="seg" role="group" aria-label={ab.aria}>
                    <button type="button" className={yr ? "on" : ""} aria-pressed={yr} onClick={() => pickBill("yearly")}>{ab.y} <span className="chip"><span className="l">{ab.free}</span><span className="s">{ab.freeS}</span></span></button>
                    <button type="button" className={yr ? "" : "on"} aria-pressed={!yr} onClick={() => pickBill("monthly")}>{ab.m}</button>
                  </div>
                </div>
                <div className="pz">
                  {yr ? (
                    <React.Fragment>
                      <div className="pl">
                        <div className="big"><strong>{fmtMoney(lang, yN)}</strong><em>{ab.perY}</em><s>{yearOfM}</s></div>
                        <div className="sub">{ab.onlyPm(pmV).map((x, i) => i === 1 ? <b key={i}>{x}</b> : <React.Fragment key={i}>{x}</React.Fragment>)}</div>
                      </div>
                      <div className="sv"><span>{ab.save}</span><b>{saveV}</b><small>{ab.saveSub}</small></div>
                    </React.Fragment>
                  ) : (
                    <React.Fragment>
                      <div className="pl">
                        <div className="big"><strong>{fmtMoney(lang, mN)}</strong><em>{ab.perM}</em></div>
                        <div className="sub">{ab.mSub(yearOfM)}</div>
                      </div>
                      <button type="button" className="sv sw" onClick={() => pickBill("yearly")}><span>{ab.swY}</span><b>{ab.swYB(saveV)}</b><LArrowRight /></button>
                    </React.Fragment>
                  )}
                </div>
                <ul className="ft">{ab.feats.map((f) => <li key={f}><Ck />{f}</li>)}</ul>
                <p className="fn">{vatNote(lang)} · {yr ? ab.footY : ab.footM}</p>
              </div>
              <button type="button" className={"bpr-rop bpr-fade" + (protection === "lifetime" ? " sel" : "")} style={{ animationDelay: ".14s" }} onClick={() => setProtection("lifetime")} aria-pressed={protection === "lifetime"}>
                <span className="rd" />
                <span className="tx"><b>{conv.protLifetimeName}</b><span>{bp.protD.lifetime}</span></span>
                <span className="pr"><strong>{money(lang, p.protLifetime)}</strong><small>{vatNote(lang)} · {bp.once}</small></span>
              </button>
              <button type="button" className={"bpr-rop none bpr-fade" + (protection === null ? " sel" : "")} style={{ animationDelay: ".18s" }} onClick={() => setProtection(null)} aria-pressed={protection === null}>
                <span className="rd" /><span className="tx"><b>{bp.protNone}</b><span>{bp.protNoneD}</span></span>
              </button>
            </div>
            {protection === null ? (<React.Fragment>
              <div className="bpr-warn"><LAlert /><span><b>{bp.warnB}</b>{bp.warnR}</span></div>
            </React.Fragment>) : null}
            </React.Fragment>)}
            <div className="bpr-acts bpr-fade" style={{ animationDelay: ".22s" }}>
              <button type="button" className="bpr-back" onClick={back}><LArrowLeft /><span>{w.back}</span></button>
              {protAsk === "yes" ? <button type="button" className="bpr-go" onClick={goCo}>{bp.toCo}<LArrowRight /></button> : null}
            </div>
          </section>
          <aside className="bpr-aside bpr-sticky">
            <div className="bpr-sum">
              <div className="lb">{bp.yourSel}</div>
              <div className="rows">
                <div><span>{svcLabel}<small>{vatNote(lang)} · {wm.afterSuccess}</small></span><b>{fmtMoney(lang, servicePriceNum)}</b></div>
                {protAsk === "yes" ? <div><span>{protName}<small>{vatNote(lang)} · {bp.fromDel}</small></span><b>{protection ? fmtProt(protection) : "—"}</b></div> : null}
                {protection === "yearly" ? <div className="svr"><span>{ab.sumSave}</span><b>{ab.sumSaveV(saveV)}</b></div> : null}
              </div>
              <div className="now"><span>{bp.today}</span><b>{money(lang, w.s5.dueNow)}</b></div>
              <div className="note">{bp.billNote}</div>
            </div>
            <button type="button" className="bpr-expert" onClick={openTidioChat}>
              <span className="avs"><img src={asset("/assets/bestell/avatar-matthias.webp")} alt="" width={40} height={40} /><img src={asset("/assets/bestell/avatar-max.webp")} alt="" width={40} height={40} /></span>
              <span className="t"><b>{bp.expert}</b><span><i />{bp.online}</span></span>
              <LArrowUpRight className="ar" />
            </button>
          </aside>
        </main>
        <div className="bpr-mbar bpr-mbar2">
          <div className="ln2"><span>{svcLabel}{protection ? " + " + protName : ""}</span><b>{bp.todayShort(money(lang, w.s5.dueNow))}</b></div>
          {protection === "yearly" ? <div className="ln3">{ab.barSave(saveV)}</div> : null}
          <div className="bt"><button type="button" className="bpr-back" onClick={back}><LArrowLeft /><span>{w.back}</span></button>{protAsk === "yes" ? <button type="button" className="bpr-go" onClick={goCo}>{bp.toCo}<LArrowRight /></button> : null}</div>
        </div>
      </div>
    );
  }
  /* Schritt 4 · Leistung im neuen Design: Profil löschen / Neustart (+ Einzelbewertungen außerhalb DACH). */
  function StepServiceNew() {
    const bp = bpCopy(t.code);
    const revOk = reviewsAllowedFor(selected, t.code);
    const pick = (s) => {
      if (svcPickRef.current) return;
      svcPickRef.current = true;
      setService(s); // kurz als ausgewählt zeigen, dann weiter
      setTimeout(() => {
        svcPickRef.current = false;
        if (s === "reset") { setExpress(false); setProtection(null); go(5); }
        else if (s === "reviews") { setExpress(false); setProtection(null); go(4); } // Schritt 5 = Bewertungsauswahl
        else go(4);
      }, 220);
    };
    const opt = (id, img, title, desc, bullets, price, small, badge, i, pre, fp) => (
      <button type="button" key={id} className={"bpr-op bpr-svc bpr-fade" + (service === id ? " sel" : "")} style={{ animationDelay: (0.12 + i * 0.04) + "s" }} onClick={() => pick(id)}>
        {badge ? <span className="bpr-bdg">{badge}</span> : null}
        <span className="ic">{img ? <img src={asset(img)} alt="" width={64} height={64} /> : <LRefresh className="icn" />}</span>
        <span className="tx"><b>{title}</b><span>{desc}</span>
          {bullets ? <ul className="bpr-bl">{bullets.map((x, j) => <li key={j}><LCheck />{x}</li>)}</ul> : null}
        </span>
        <span className="pr"><strong>{pre ? <em>{pre}</em> : null}{price}</strong><small>{vatNote(lang)} · {small}</small></span>
      </button>
    );
    const back = () => askExit(() => go(selected && selected.unverified ? 2 : 1), "back");
    const nm = (selected && selected.name) || name;
    return (
      <div className="bpr bpr-s1" ref={bodyRef} key="svc">
        <main className="bpr-main">
          <section className="bpr-res">
            <h1 className="bpr-h1 bpr-fade">{bp.svcH}</h1>
            <p className="bpr-sub bpr-fade" style={{ animationDelay: ".04s" }}>{bp.svcSub}</p>
            <div className="bpr-okpill bpr-fade" style={{ animationDelay: ".08s" }}><LCircleCheck />{bp.svcOk}</div>
            <div className="bpr-opts" style={{ marginTop: 22 }}>
              {opt("remove", "/assets/bestell/profil.webp", bp.svc1[0], bp.svc1[1], bigBul(bp.svc1[2]), money(lang, p.deletion), wm.afterSuccess, w.s4.opt1.badge, 0, null, true)}
              {opt("reset", null, bp.svc2[0], bp.svc2[1], bigBul(bp.svc2[2]), money(lang, p.reset), wm.afterSuccess, null, 1, null, true)}
              {revOk ? opt("reviews", "/assets/bestell/bewertungen.webp", rv.tileT, rv.tileD, null, money(rl, p.review) + (pk.fromSuf || ""), rv.per, null, 2, (pk.fromPre || "").trim()) : null}
            </div>
            {profBig ? <p className="bpr-fpn bpr-big bpr-fade"><LInfo /><span><b>{profRc ? bg.h(profRc) : ""}</b>{profRc ? " – " : ""}{bg.p}</span></p> : null}
            {selected && !offerCtx ? (() => {
              const oc = offerUi(t.code);
              if (ofState === "sent" && ofRes) {
                const [a1, a2, a3, a4, a5] = oc.sentP(ofRes.email, fmtOfferDate(ofRes.validUntil));
                return (
                  <div className="bpr-offer sent bpr-fade">
                    <div className="oh"><span className="oi ok"><LCheck /></span><div><b>{oc.sentH}</b><span>{a1}<strong>{a2}</strong>{a3}<strong>{a4}</strong>{a5}</span></div></div>
                    <div className="oq"><span>{oc.quick}</span><span className="ob">
                      <a href="https://wa.me/43624593053000" target="_blank" rel="noopener noreferrer" onClick={() => trackContact("whatsapp")}><LMsg />WhatsApp</a>
                      <a href={t.code === "de" ? "tel:08000900001" : "tel:+4362459305300"} onClick={() => trackContact("phone")}><LTel />{oc.call}</a>
                    </span></div>
                  </div>
                );
              }
              return (
                <div className="bpr-offer bpr-fade" style={{ animationDelay: ".2s" }}>
                  <div className="oh"><span className="oi"><LFile /></span><div><b>{oc.boxH}</b><span>{oc.boxP}</span></div></div>
                  <form className="of" noValidate onSubmit={(e) => { e.preventDefault(); if (ofState !== "sending") sendOffer(); }}>
                    <input type="email" inputMode="email" autoComplete="email" placeholder={oc.ph} value={ofMail} onChange={(e) => { setOfMail(e.target.value); if (ofState === "bad" || ofState === "error") setOfState("idle"); }} aria-label={oc.ph} />
                    <button type="submit" disabled={ofState === "sending"}>{ofState === "sending" ? oc.sending : oc.send}</button>
                  </form>
                  <label className="or"><input type="checkbox" checked={ofRem} onChange={(e) => setOfRem(e.target.checked)} /><span className="bx"><LCheck /></span><span>{oc.rem}</span></label>
                  {ofState === "bad" || ofState === "error" ? <p className="oe">{ofState === "bad" ? oc.bad : oc.err}</p> : null}
                </div>
              );
            })() : null}
            <div className="bpr-acts bpr-fade" style={{ animationDelay: ".22s" }}><button type="button" className="bpr-back" onClick={back}><LArrowLeft /><span>{w.back}</span></button></div>
          </section>
          <aside className="bpr-aside">
            <div className="bpr-pcard"><span className="ph"><LMapPin /></span><span className="t"><b>{nm}</b>{selected && selected.addr ? <small>{selected.addr}</small> : null}</span><button type="button" onClick={() => go(0)}>{bp.change}</button></div>
            <div className="bpr-risk"><LShieldCheck /><b>{bp.riskT}</b><p>{bp.riskD}</p></div>
            <button type="button" className="bpr-expert" onClick={openTidioChat}>
              <span className="avs"><img src={asset("/assets/bestell/avatar-matthias.webp")} alt="" width={40} height={40} /><img src={asset("/assets/bestell/avatar-max.webp")} alt="" width={40} height={40} /></span>
              <span className="t"><b>{bp.expert}</b><span><i />{bp.online}</span></span>
              <LArrowUpRight className="ar" />
            </button>
          </aside>
        </main>
        <div className="bpr-mbar"><button type="button" className="bpr-back full" onClick={back}><LArrowLeft /><span>{w.back}</span></button></div>
      </div>
    );
  }
  /* Bewertungen gewünscht, Profil liegt in DE/AT → Hinweis + Profil-Löschung als Alternative. */
  function StepReviewsNA() {
    const bp = bpCopy(t.code);
    const cc = String((selected && selected.cc) || addrCountry((selected && selected.addr) || "") || "DE").toUpperCase();
    let country = cc === "AT" ? "Austria" : "Germany";
    try { country = new Intl.DisplayNames([t.code], { type: "region" }).of(cc) || country; } catch (e) { /* */ }
    const pick = (s) => {
      setService(s);
      if (s === "reset") { setExpress(false); setProtection(null); go(5); }
      else go(4);
    };
    const opt = (id, img, title, desc, price, badge, i, fp = true) => (
      <button type="button" key={id} className={"bpr-op bpr-svc bpr-fade" + (service === id ? " sel" : "")} style={{ animationDelay: (0.14 + i * 0.04) + "s" }} onClick={() => pick(id)}>
        {badge ? <span className="bpr-bdg">{badge}</span> : null}
        <span className="ic">{img ? <img src={asset(img)} alt="" width={64} height={64} /> : <LRefresh className="icn" />}</span>
        <span className="tx"><b>{title}</b><span>{desc}</span></span>
        <span className="pr"><strong>{price}</strong><small>{vatNote(lang)} · {wm.afterSuccess}</small></span>
      </button>
    );
    return (
      <div className="bpr bpr-s1" ref={bodyRef} key="na">
        <main className="bpr-main">
          <section className="bpr-res">
            <div className="bpr-na-ic bpr-fade"><img src={asset("/assets/bestell/bewertungen.webp")} alt="" width={80} height={80} /><span className="x" aria-hidden="true">{cc}</span></div>
            <h1 className="bpr-h1 bpr-fade" style={{ animationDelay: ".03s" }}>{bp.naH(country)}</h1>
            <p className="bpr-sub bpr-fade" style={{ animationDelay: ".06s" }}>{bp.naSub(country)}</p>
            <div className="bpr-na-k bpr-fade" style={{ animationDelay: ".1s" }}>{bp.naOpts}</div>
            <div className="bpr-opts" style={{ marginTop: 14 }}>
              {opt("remove", "/assets/bestell/profil.webp", bp.svc1[0], bp.svc1[1], money(lang, p.deletion), w.s4.opt1.badge, 0)}
              {opt("reset", null, bp.svc2[0], bp.svc2[1], money(lang, p.reset), null, 1)}
            </div>
            <div className="bpr-alts bpr-fade" style={{ animationDelay: ".22s" }}>
              <button type="button" className="bpr-alt" onClick={() => go(0)}><span className="ai"><LSearch /></span><span className="tx">{bp.naWrong}<small>{(selected && selected.name) || name}{selected && selected.addr ? " · " + selected.addr : ""}</small></span><LArrowRight className="ar" /></button>
            </div>
            <p className="bpr-legal bpr-fade" style={{ animationDelay: ".26s" }}><LInfo />{bp.naLegal}</p>
            <div className="bpr-acts bpr-fade" style={{ animationDelay: ".26s" }}><button type="button" className="bpr-back" onClick={() => go(1)}><LArrowLeft /><span>{w.back}</span></button></div>
          </section>
          <aside className="bpr-aside">
            <div className="bpr-risk"><LShieldCheck /><b>{bp.riskT}</b><p>{bp.riskD}</p></div>
            <button type="button" className="bpr-expert" onClick={openTidioChat}>
              <span className="avs"><img src={asset("/assets/bestell/avatar-matthias.webp")} alt="" width={40} height={40} /><img src={asset("/assets/bestell/avatar-max.webp")} alt="" width={40} height={40} /></span>
              <span className="t"><b>{bp.expert}</b><span><i />{bp.online}</span></span>
              <LArrowUpRight className="ar" />
            </button>
          </aside>
        </main>
        <div className="bpr-mbar"><button type="button" className="bpr-back full" onClick={() => go(1)}><LArrowLeft /><span>{w.back}</span></button></div>
      </div>
    );
  }
  function StepSearchNew() {
    const bp = bpCopy(t.code);
    const q0 = conv.quotes[0];
    const mp = MULTI_PROFILE[t.code] || MULTI_PROFILE.en;
    const aside = (
      <aside className="bpr-aside bpr-hide-sm">
        <button type="button" className="bpr-expert" onClick={openTidioChat}>
          <span className="avs"><img src={asset("/assets/bestell/avatar-matthias.webp")} alt="" width={40} height={40} /><img src={asset("/assets/bestell/avatar-max.webp")} alt="" width={40} height={40} /></span>
          <span className="t"><b>{bp.expert}</b><span><i />{bp.online}</span></span>
          <LArrowUpRight className="ar" />
        </button>
        <div className="bpr-quote">
          <span className="st">{[0, 1, 2, 3, 4].map((k) => <LStar key={k} />)}</span>
          <p>„{q0.q}"</p>
          <div className="who"><span className="m">{q0.a.charAt(0)}</span><span><b>{q0.a}</b><small>{q0.r}</small></span></div>
        </div>
      </aside>
    );
    if (phase !== "found") {
      const chk = phase === "checking";
      const nm = chk ? ((selected && selected.name) || name) : name;
      return (
        <div className="bpr bpr-s1" ref={bodyRef} key={"srch" + phase}>
          <main className="bpr-main">
            <section><BpSearchAnim title={chk ? bp.checkH : bp.searchH} sub={(chk ? bp.checkSub : bp.searchSub)(<b key="n">{nm}</b>)} steps={bp.st} /></section>
            {aside}
          </main>
        </div>
      );
    }
    const list = multi ? candidates : candidates.filter((c) => c.primary);
    const linksA = wantReviews && !reviewsBlocked(t.code);
    const card = (c, i) => {
      const sel = multi ? selectedId === c.id : true;
      const a = c.rating != null ? ratingAssessment(c.rating, lang) : null;
      return (
        <button type="button" key={c.id} className={"bpr-card bpr-fade" + (sel ? " sel" : "")} style={{ animationDelay: (0.1 + i * 0.04) + "s" }} onClick={() => setSelectedId(c.id)} aria-pressed={sel}>
          <span className="ph"><LBuilding /></span>
          <span className="bd">
            <span className="nm">{c.name}</span>
            {c.cat ? <span className="cat">{c.cat}</span> : null}
            {c.rating != null ? <span className="rate"><span className="st">{[0, 1, 2, 3, 4].map((k) => <LStar key={k} />)}</span><b>{c.rating}</b>· {c.reviews} {w.s2.reviews}</span> : null}
            <span className="chips">
              {a ? <span className="chip ok"><LCircleCheck />{a.label}</span> : null}
              {c.addr ? <span className="chip n"><LMapPin />{c.addr}</span> : null}
            </span>
          </span>
          <span className="selc"><LCheck /></span>
        </button>
      );
    };
    const back = <button type="button" className="bpr-back" onClick={() => go(0)}><LArrowLeft /><span>{w.back}</span></button>;
    const goBtn = <button type="button" className="bpr-go" onClick={proceedFromSearch}>{w.s2.button}<LArrowRight /></button>;
    return (
      <div className="bpr bpr-s1 bpr-s2" ref={bodyRef} key="found">
        <main className="bpr-main">
          <section className="bpr-res">
            <h1 className="bpr-h1 bpr-fade">{multi ? w.s2.multiH : w.s2.h}</h1>
            <p className="bpr-sub bpr-fade" style={{ animationDelay: ".05s" }}>{multi ? w.s2.multiSub : w.s2.sub}</p>
            <div className="bpr-cards">{list.map(card)}</div>
            <div className="bpr-alts bpr-fade" style={{ animationDelay: ".16s" }}>
              <button type="button" className="bpr-alt" onClick={() => go(0)}><span className="ai"><LSearch /></span><span className="tx">{wm.notMine}<small>{bp.altNotMineSub}</small></span><LArrowRight className="ar" /></button>
              <button type="button" className="bpr-alt" onClick={linksA ? reviewsLinksOnly : pickNotInList}><span className="ai"><LLink /></span><span className="tx">{bp.altNotFound}<small>{linksA ? bp.altNotFoundA : bp.altNotFoundB}</small></span><LArrowRight className="ar" /></button>
              <a className="bpr-alt" href={"mailto:helpdesk@rapid-remove.com?subject=" + encodeURIComponent(mp.t)}><span className="ai"><LLayers /></span><span className="tx">{mp.t}<small>{mp.d}</small></span><LArrowRight className="ar" /></a>
            </div>
            <div className="bpr-acts bpr-fade" style={{ animationDelay: ".22s" }}>{back}{goBtn}</div>
          </section>
          {aside}
        </main>
        <div className="bpr-mbar">{back}{goBtn}</div>
      </div>
    );
  }
  function StepNameNew() {
    const bp = bpCopy(t.code);
    const q0 = conv.quotes[0];
    const can = name.trim().length >= 2;
    const go1 = () => { if (!can) return; setAcOpen(false); startSearch(name); };
    return (
      <div className="bpr bpr-s1" ref={bodyRef}>
        <main className="bpr-main">
          <section>
            <h1 className="bpr-h1 bpr-fade">{w.s1.h}</h1>
            <p className="bpr-sub bpr-fade" style={{ animationDelay: ".04s" }}>{bp.sub1}</p>
            <div className="bpr-acwrap bpr-fade" style={{ animationDelay: ".08s" }} ref={acRef}>
              <label className="bpr-field">
                <LBuilding className="fi" />
                <input ref={nameRef} type="text" placeholder={w.s1.placeholder} value={name} autoComplete="organization" enterKeyHint="search"
                  onChange={(e) => { setName(e.target.value); setAcOpen(true); }} onFocus={() => setAcOpen(true)}
                  onKeyDown={(e) => { if (e.key === "Enter") go1(); }} aria-label={w.s1.h} />
                <button type="button" className="bpr-go" disabled={!can} onClick={go1}>{bp.find}<LArrowRight /></button>
              </label>
              {acOpen && can && sug.length ? (
                <div className="bpr-ac">
                  {sug.map((sg) => (
                    <button type="button" key={sg.placeId || sg.id} onClick={() => pickProfile(sg)}>
                      <span className="ai"><LBuilding /></span><span className="tx"><b>{sg.name}</b>{sg.addr ? <small>{sg.addr}</small> : null}</span>
                    </button>
                  ))}
                  <button type="button" onClick={go1}>
                    <span className="ai"><LArrowRight /></span><span className="tx"><b>„{name.trim()}“</b><small>{wm.continueTyped}</small></span>
                  </button>
                </div>
              ) : null}
            </div>
          </section>
          <aside className="bpr-aside">
            <button type="button" className="bpr-expert" onClick={openTidioChat}>
              <span className="avs"><img src={asset("/assets/bestell/avatar-matthias.webp")} alt="" width={40} height={40} /><img src={asset("/assets/bestell/avatar-max.webp")} alt="" width={40} height={40} /></span>
              <span className="t"><b>{bp.expert}</b><span><i />{bp.online}</span></span>
              <LArrowUpRight className="ar" />
            </button>
            <div className="bpr-quote">
              <span className="st">{[0, 1, 2, 3, 4].map((k) => <LStar key={k} />)}</span>
              <p>„{q0.q}"</p>
              <div className="who"><span className="m">{q0.a.charAt(0)}</span><span><b>{q0.a}</b><small>{q0.r}</small></span></div>
            </div>
          </aside>
        </main>
        <div className="bpr-mcta"><button type="button" className="bpr-go" disabled={!can} onClick={go1}><LSearch />{bp.find}</button></div>
      </div>
    );
  }

  return (
    <div className="wz">
      {Top}
      {reviewMode ? null : (() => {
        const bp = bpCopy(t.code);
        const isA = service === "reviews" || (wantReviews && step < 3);
        const eta = step <= 2 ? bp.eta2 : step <= 4 ? bp.eta1 : step === 5 ? bp.almost : bp.doneLbl;
        // Preismodell 2: mit 250er-Bewertungen kommt der Schritt „Wie schnell?" dazu (8 statt 7 Schritte).
        if (service === "reviews" && hasX && step >= 4) {
          const lb = [...bp.labelsA.slice(0, 5), xpCopy(t.code).label, ...bp.labelsA.slice(5)];
          const vs = step <= 4 ? step : step === 5 ? (tempoOn ? 5 : 6) : 7;
          return <Stepper step={vs} onNav={null} labels={lb} eta={eta} stepOf={bp.stepOf} wide={wideStep} full={newStep1} />;
        }
        return <Stepper step={step} onNav={canStepBack ? go : null} labels={isA ? bp.labelsA : bp.labelsB} eta={eta} stepOf={bp.stepOf} wide={wideStep} full={newStep1} />;
      })()}
      {newStep1 ? (step === 0 ? StepNameNew() : step === 1 ? StepSearchNew() : step === 2 ? StepConfirmNew() : reviewsNA ? StepReviewsNA() : step === 4 ? (service === "reviews" ? StepReviewsNew() : StepProtectNew()) : step === 5 ? (revFlow && hasX && tempoOn ? StepTempoNew() : StepCheckoutNew()) : step === 6 ? StepDoneNew() : StepServiceNew()) : (
      <div className={"wz-body" + (wideStep ? " wide" : "")} ref={bodyRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div className="step-panel" key={step + (processing ? "p" : "") + phase}>
          {Body()}
        </div>
      </div>
      )}
      <ActivityToast />
      {confetti && <Confetti />}
      {priceInfo ? (() => {
        const bp = bpCopy(t.code);
        return (
        <div className="sw-sheet-w" onMouseDown={(e) => { if (e.target === e.currentTarget) setPriceInfo(false); }}>
          <div className="sw-sheet bpr-sheet" ref={piRef} role="dialog" aria-modal="true" aria-labelledby="pi-sheet-t">
            <div className="grab" aria-hidden="true" />
            <div className="hd"><h3 id="pi-sheet-t">{pk.infoH}</h3><button type="button" className="x" onClick={() => setPriceInfo(false)} aria-label="×"><LX /></button></div>
            <div className="bpr-tiers">
              {(() => { const xp = xpCopy(t.code); return (<React.Fragment>
                <div className="bpr-tier"><b>{xp.t1[0]}</b><div className="p">{revPlace ? money(rl, freshUnit) : fromPrice(lang, money(rl, PRICE_V2_FRESH))}<small>{bp.sheet.per} · {vatNote(lang)}</small></div><span>{xp.t1[1]}</span><span className="q"><LClock />{xp.tf99}</span></div>
                {/* Pause 05.11.2026: ältere/textlose (250er) und Express nicht bestellbar → nur Hinweis. */}
                <div className="bpr-tier paused"><b>{xp.other}</b><div className="p pz">{reviewPauseText(lang)}</div><span>{xp.otherSub}</span></div>
              </React.Fragment>); })()}
            </div>
            <div className="bpr-disc"><b>{pk.discLbl}</b><div className="dg">{[[3, 10], [5, 15], [10, 30]].map(([k, pc]) => <div key={k}><strong>−{pc} %</strong>{bp.sheet.from(k)}</div>)}</div></div>
            <div className="bpr-srisk"><LShieldCheck /><span><b>{bp.riskT}</b>{bp.sheet.riskR}</span></div>
            <button type="button" className="ok" onClick={() => setPriceInfo(false)}>{pk.swOk}</button>
          </div>
        </div>
        );
      })() : null}
      {exitQ ? (() => {
        const ec = EXIT_COPY[t.code] || EXIT_COPY.en;
        return (
        <div className="sw-sheet-w" onMouseDown={(e) => { if (e.target === e.currentTarget) exitClose(false); }}>
          <div className="sw-sheet bpr-sheet bpr-exs" role="dialog" aria-modal="true" aria-labelledby="ex-sheet-t">
            <div className="grab" aria-hidden="true" />
            {!exitQ.sent ? (<React.Fragment>
              <div className="hd"><h3 id="ex-sheet-t">{ec.h}</h3><button type="button" className="x" onClick={() => exitClose(false)} aria-label="×"><LX /></button></div>
              <p className="exs-sub">{ec.sub}</p>
              {!exitOther ? (
                <div className="bpr-exq">{EXIT_KEYS.map((k) => <button key={k} type="button" onClick={() => (k === "other" ? setExitOther(true) : exitSend(k))}>{ec.o[k]}<LArrowRight /></button>)}</div>
              ) : (
                <div className="bpr-exo">
                  <textarea rows={3} maxLength={500} value={exitTxt} onChange={(e) => setExitTxt(e.target.value)} placeholder={ec.ph} autoFocus />
                  <button type="button" className="ok" onClick={() => exitSend("other", exitTxt.trim())}>{ec.send}</button>
                </div>
              )}
              <button type="button" className="exs-skip" onClick={() => exitClose(true)}>{ec.skip}</button>
            </React.Fragment>) : (<React.Fragment>
              <div className="hd"><h3 id="ex-sheet-t">{ec.thx}</h3><button type="button" className="x" onClick={() => exitClose(false)} aria-label="×"><LX /></button></div>
              <div className="bpr-srisk"><LShieldCheck /><span>{ec.tip[exitQ.sent] || ec.tipX}</span></div>
              <button type="button" className="exs-chat" onClick={(e) => { exitClose(false); openTidioChat(e); }}><LChat />{ec.chat}</button>
              <button type="button" className="ok" onClick={() => exitClose(false)}>{ec.stay}</button>
              {exitQ.then ? <button type="button" className="exs-skip" onClick={() => exitClose(true)}>{ec.leave}</button> : null}
            </React.Fragment>)}
          </div>
        </div>
        );
      })() : null}
      {fpInfo ? (() => {
        const bp = bpCopy(t.code);
        const [nb, nt] = bp.fpNo(money(lang, "290").replace(" ", "\u00a0"));
        return (
        <div className="sw-sheet-w" onMouseDown={(e) => { if (e.target === e.currentTarget) setFpInfo(false); }}>
          <div className="sw-sheet bpr-sheet" role="dialog" aria-modal="true" aria-labelledby="fp-sheet-t">
            <div className="grab" aria-hidden="true" />
            <div className="hd"><h3 id="fp-sheet-t">{bp.fpH}</h3><button type="button" className="x" onClick={() => setFpInfo(false)} aria-label="×"><LX /></button></div>
            <ul className="bpr-fpl">{bp.fpReq.map((x, i) => <li key={i}><LCheck />{x}</li>)}</ul>
            <div className="bpr-fpx"><b>{nb}</b>{nt}</div>
            <div className="bpr-srisk"><LShieldCheck /><span><b>{bp.fpChk[0]}</b>{bp.fpChk[1]}</span></div>
            <button type="button" className="ok" onClick={() => setFpInfo(false)}>{pk.swOk}</button>
          </div>
        </div>
        );
      })() : null}
      {swInfo ? (
        <div className="sw-sheet-w" onMouseDown={(e) => { if (e.target === e.currentTarget) setSwInfo(false); }}>
          <div className="sw-sheet bpr-sheet" ref={swRef} role="dialog" aria-modal="true" aria-labelledby="sw-sheet-t">
            <div className="grab" aria-hidden="true" />
            <div className="hd"><div><span className="bpr-paytag">{pk.swK}</span><h3 id="sw-sheet-t">{pk.swH}</h3></div><button type="button" className="x" onClick={() => setSwInfo(false)} aria-label="×"><LX /></button></div>
            <p>{pk.swP1}</p>
            <p className="strong">{pk.swP2}</p>
            <ul className="bpr-swf"><li><LCircleCheck />{pk.swF1}</li><li><LCircleCheck />{pk.swF2}</li><li><LCircleCheck />{pk.swF3}</li></ul>
            <button type="button" className="ok" onClick={() => setSwInfo(false)}>{pk.swOk}</button>
          </div>
        </div>
      ) : null}
      {payAsk ? (() => {
        const pa0 = PAY_ASK[t.code] || PAY_ASK.en;
        const pBig = !revFlow && profBig; // Großprofil: PayPal/Wise mit Rabatt, aber nach der Löschung bezahlt
        const pa = pBig ? { ...pa0, t: bg.payT, d: bg.payD, no: bg.payNo, after: bg.payAfter } : pa0;
        return (
          <div className="sw-sheet-w" onMouseDown={(e) => { if (e.target === e.currentTarget) setPayAsk(false); }}>
            <div className="sw-sheet bpr-sheet" role="dialog" aria-modal="true" aria-labelledby="pay-ask-t">
              <div className="grab" aria-hidden="true" />
              <div className="hd"><div><span className="bpr-paytag">{pa.tag}</span><h3 id="pay-ask-t">{pa.t}</h3></div><button type="button" className="x" onClick={() => setPayAsk(false)} aria-label="×"><LX /></button></div>
              <p>{revFlow ? pa.dRev : pa.d}</p>
              <div className="bpr-payopts">
                <button type="button" className="bpr-payopt" onClick={() => doSubmit("wise")}><span className="lg wise">Wise</span>{pa.wise}<LArrowRight /></button>
                <button type="button" className="bpr-payopt" onClick={() => doSubmit("paypal")}><span className="lg pp">PayPal</span>{pa.pp}<LArrowRight /></button>
                <button type="button" className="bpr-payno" onClick={() => doSubmit("none")}>{pa.no}</button>
              </div>
              <div className="bpr-payafter"><LShieldCheck />{revFlow ? pa.afterRev : pa.after}</div>
            </div>
          </div>
        );
      })() : null}
    </div>
  );
}

export { Wizard };
