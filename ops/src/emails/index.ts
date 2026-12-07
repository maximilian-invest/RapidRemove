/* Zentrale Template-Registry — neue Vorlagen hier eintragen.
   Wird von Vorschau-Server, Render- und Test-Skript genutzt.
   Alle Templates sind zweisprachig (sample.lang = "de" | "en"). */
import * as React from "react";
import Auftragsbestaetigung, { subject as auftragSubject } from "./Auftragsbestaetigung";
import PaymentLink, { subject as paymentSubject } from "./PaymentLink";
import ZahlungsbestaetigungGutschein, { subject as zahlungSubject } from "./ZahlungsbestaetigungGutschein";
import Verifizieren, { subject as verifizierenSubject } from "./Verifizieren";
import RechteBenoetigt, { subject as rechteSubject } from "./RechteBenoetigt";
import Adresse, { subject as adresseSubject } from "./Adresse";
import NachweiseBenoetigt, { subject as nachweiseSubject } from "./NachweiseBenoetigt";
import Storno, { subject as stornoSubject } from "./Storno";
import Kundenstorno, { subject as kundenstornoSubject } from "./Kundenstorno";
import Rechtestorno, { subject as rechtestornoSubject } from "./Rechtestorno";
import KeineRechte, { subject as keineRechteSubject } from "./KeineRechte";
import Scamstorno, { subject as scamstornoSubject } from "./Scamstorno";
import Reset, { subject as resetSubject } from "./Reset";
import NichtGefunden, { subject as nichtGefundenSubject } from "./NichtGefunden";
import NeuesAbo, { subject as neuesAboSubject } from "./NeuesAbo";
import Schutzhinweis, { subject as schutzhinweisSubject } from "./Schutzhinweis";
import AboDeaktiviert, { subject as aboDeaktiviertSubject } from "./AboDeaktiviert";
import Garantiefall, { subject as garantiefallSubject } from "./Garantiefall";
import ProfilWiedererschienen, { subject as profilWiedererschienenSubject } from "./ProfilWiedererschienen";
import Mahnung, { subject as mahnungSubject } from "./Mahnung";
import Reaktivierung, { subject as reaktivierungSubject } from "./Reaktivierung";
import Fragebogen, { subject as fragebogenSubject } from "./Fragebogen";
import PresseEingang, { subject as presseEingangSubject } from "./PresseEingang";
import Verzoegerung, { subject as verzoegerungSubject } from "./Verzoegerung";
import PaypalAngebot, { subject as paypalAngebotSubject, T as paypalAngebotTexts } from "./PaypalAngebot";
import PaypalErinnerung, { subject as paypalErinnerungSubject, T as paypalErinnerungTexts } from "./PaypalErinnerung";
import PaypalMahnung, { subject as paypalMahnungSubject, WiseMahnung } from "./PaypalMahnung";
import PaypalZahlungBestaetigt, { subject as paypalZahlungBestaetigtSubject, T as paypalZahlungBestaetigtTexts } from "./PaypalZahlungBestaetigt";
import AuftragsbestaetigungReviews, { subject as auftragsbestaetigungReviewsSubject, T as auftragsbestaetigungReviewsTexts } from "./AuftragsbestaetigungReviews";
import LoeschbestaetigungReviews, { subject as loeschbestaetigungReviewsSubject, T as loeschbestaetigungReviewsTexts } from "./LoeschbestaetigungReviews";
import BearbeitungGestartetReviews, { subject as bearbeitungGestartetReviewsSubject, T as bearbeitungGestartetReviewsTexts } from "./BearbeitungGestartetReviews";
import StornoReviews, { subject as stornoReviewsSubject, T as stornoReviewsTexts } from "./StornoReviews";
import StornoReviewsAll, { subject as stornoReviewsAllSubject, T as stornoReviewsAllTexts } from "./StornoReviewsAll";
import { StornoReviewsCustomer, StornoReviewsNoreply, subjectCustomer as stornoReviewsCustomerSubject, subjectNoreply as stornoReviewsNoreplySubject, TC as stornoReviewsCustomerTexts, TN as stornoReviewsNoreplyTexts } from "./StornoReviewsMore";
import { StornoPresseImpossible, StornoPresseCustomer, StornoPresseNoreply, StornoPresseScam, subject as stornoPresseSubject } from "./StornoPresse";
import KeineRueckmeldung, { subject as keineRueckmeldungSubject } from "./KeineRueckmeldung";
import MahnungReviews, { subject as mahnungReviewsSubject, T as mahnungReviewsTexts } from "./MahnungReviews";
import NeueBewertung, { subject as neueBewertungSubject } from "./NeueBewertung";
import StornoReviewEdited, { subject as stornoReviewEditedSubject } from "./StornoReviewEdited";
import Rueckgewinnung, { subject as rueckgewinnungSubject, T as rueckgewinnungTexts } from "./Rueckgewinnung";
import VorauszahlungErhalten, { vorauszahlungErhaltenSubject } from "./Prepay";

export interface TemplateEntry {
  label: string;
  /** Gruppierung im Admin-Panel/Vorschau */
  group: "Bestellung" | "Mitwirkung" | "Storno" | "Schutz";
  component: React.ComponentType<any>;
  subject: (props: any) => string;
  sample: Record<string, unknown>;
  /** Default-Texte je Sprache (nur gesetzt, wenn die Vorlage im Admin bearbeitbar ist).
   *  Editierbar sind daraus die String-Felder; Funktionen (z. B. greeting) bleiben im Code.
   *  `any`, weil die per-Vorlage-Entry-Typen keine String-Index-Signatur haben. */
  texts?: Record<string, any>;
}

const de = { lang: "de" as const };

export const TEMPLATES: Record<string, TemplateEntry> = {
  // ── Bestellung / Zahlung ─────────────────────────────────────────
  auftragsbestaetigung: {
    label: "Auftragsbestätigung",
    group: "Bestellung",
    component: Auftragsbestaetigung,
    subject: auftragSubject,
    sample: de,
  },
  zahlungslink: {
    label: "Zahlungslink",
    group: "Bestellung",
    component: PaymentLink,
    subject: paymentSubject,
    sample: {
      lang: "de",
      total: "668,90 € (netto)",
      expressLabel: "Löschung am selben Tag · +149 €",
      protectionLabel: "Enthält monatlichen Schutz + Überwachung",
      upgradeUrl: "https://www.rapid-remove.com/",
      due: "sofort",
      payUrl: "https://buy.stripe.com/test_00000000",
    },
  },
  zahlungsbestaetigung: {
    label: "Zahlung erfolgreich + Gutschein",
    group: "Bestellung",
    component: ZahlungsbestaetigungGutschein,
    subject: zahlungSubject,
    sample: de,
  },
  "presse-eingang": {
    label: "Presse-Anfrage erhalten (Prüfung)",
    group: "Bestellung",
    component: PresseEingang,
    subject: presseEingangSubject,
    sample: de,
  },
  mahnung: {
    label: "Mahnung / Zahlungserinnerung",
    group: "Bestellung",
    component: Mahnung,
    subject: mahnungSubject,
    sample: { lang: "de", total: "519,90 €", due: "innerhalb 7 Tagen", payUrl: "https://buy.stripe.com/test_00000000" },
  },
  verzoegerung: {
    label: "Verzögerung (Profil von Google blockiert)",
    group: "Bestellung",
    component: Verzoegerung,
    subject: verzoegerungSubject,
    sample: de,
  },
  "vorauszahlung-erhalten": {
    label: "Vorauszahlung erhalten – Auftrag startet (PayPal/Wise −12,5 %)",
    group: "Bestellung",
    component: VorauszahlungErhalten,
    subject: vorauszahlungErhaltenSubject,
    sample: { lang: "en", amount: "$433.13", method: "paypal" },
  },
  "paypal-angebot": {
    label: "PayPal-Vorteil · 10 % (außerhalb DACH, Altbestand)",
    group: "Bestellung",
    component: PaypalAngebot,
    subject: paypalAngebotSubject,
    sample: { lang: "en", name: "Alex", hasSub: true, offer: { regular: "$748.80", paypal: "$654", savings: "$94.80", sub: { monthly: "$24.90", regular: "$298.80", paypal: "$249" } } },
    texts: paypalAngebotTexts,
  },
  "paypal-erinnerung": {
    label: "PayPal-Zahlungserinnerung · 48 Std. (außerhalb DACH)",
    group: "Bestellung",
    component: PaypalErinnerung,
    subject: paypalErinnerungSubject,
    sample: { lang: "en", name: "Alex", offer: { regular: "$748.80", paypal: "$654", savings: "$94.80", sub: null } },
    texts: paypalErinnerungTexts,
  },
  "paypal-mahnung": {
    label: "PayPal-Mahnung · 4-stufig (außerhalb DACH)",
    group: "Bestellung",
    component: PaypalMahnung,
    subject: paypalMahnungSubject,
    sample: { lang: "en", name: "Alex", stage: 1, offer: { regular: "$748.80", paypal: "$654", savings: "$94.80", sub: null } },
  },
  "wise-mahnung": {
    label: "Wise-Mahnung · 4-stufig (außerhalb DACH)",
    group: "Bestellung",
    component: WiseMahnung,
    subject: paypalMahnungSubject,
    sample: { lang: "en", name: "Alex", stage: 1, offer: { regular: "$748.80", paypal: "$654", savings: "$94.80", sub: null } },
  },
  "auftragsbestaetigung-reviews": {
    label: "Auftragsbestätigung Bewertungs-Löschung (außerhalb DACH)",
    group: "Bestellung",
    component: AuftragsbestaetigungReviews,
    subject: auftragsbestaetigungReviewsSubject,
    sample: { lang: "en", name: "Alex", items: [{ url: "https://maps.app.goo.gl/example1" }, { url: "https://maps.app.goo.gl/example2" }, { name: "John D.", text: "Terrible service, would not recommend.", old: true }], per: "$179 / $229 (−10 %)", total: "$528", currency: "usd", orderId: "RR-123456" },
    texts: auftragsbestaetigungReviewsTexts,
  },
  "bearbeitung-gestartet-reviews": {
    label: "Bearbeitung gestartet (Bewertungen, außerhalb DACH)",
    group: "Bestellung",
    component: BearbeitungGestartetReviews,
    subject: bearbeitungGestartetReviewsSubject,
    sample: { lang: "en", name: "Alex", items: [{ url: "https://maps.app.goo.gl/example1" }, { url: "https://maps.app.goo.gl/example2" }, { name: "John D.", text: "Terrible service, would not recommend.", old: true }], per: "$179 / $229 (−10 %)", currency: "usd", orderId: "RR-123456" },
    texts: bearbeitungGestartetReviewsTexts,
  },
  // Vorschau Preismodell 2 (179/250 + Express) – gleiche Vorlage, nur andere Beispieldaten (Texte bearbeitet man in der Hauptvorlage).
  "auftragsbestaetigung-reviews-v2": {
    label: "Auftragsbestätigung Bewertungs-Löschung · Preismodell 2 (179/250 + Express) – Vorschau",
    group: "Bestellung",
    component: AuftragsbestaetigungReviews,
    subject: auftragsbestaetigungReviewsSubject,
    sample: { lang: "en", name: "Alex", items: [{ url: "https://maps.app.goo.gl/example1", lp: 179 }, { url: "https://maps.app.goo.gl/example2", old: true, lp: 250, x: true }, { name: "John D.", nt: true, lp: 250 }], per: "$179 / $250 (−10 %)", total: "$711", currency: "usd", orderId: "RR-123457" },
  },
  "bearbeitung-gestartet-reviews-v2": {
    label: "Bearbeitung gestartet (Bewertungen) · Preismodell 2 (179/250 + Express) – Vorschau",
    group: "Bestellung",
    component: BearbeitungGestartetReviews,
    subject: bearbeitungGestartetReviewsSubject,
    sample: { lang: "en", name: "Alex", items: [{ url: "https://maps.app.goo.gl/example1", lp: 179 }, { url: "https://maps.app.goo.gl/example2", old: true, lp: 250, x: true }, { name: "John D.", nt: true, lp: 250 }], per: "$179 / $250 (−10 %)", currency: "usd", orderId: "RR-123457" },
  },
  "storno-reviews": {
    label: "Storno Bewertungen (zu alt / kein Text, außerhalb DACH)",
    group: "Storno",
    component: StornoReviews,
    subject: stornoReviewsSubject,
    sample: { lang: "en", name: "Alex", reason: "age", items: [{ url: "https://maps.app.goo.gl/example1" }], orderId: "RR-123456" },
    texts: stornoReviewsTexts,
  },
  "storno-reviews-all": {
    label: "Storno Bewertungen (Löschung nicht möglich, ganze Bestellung)",
    group: "Storno",
    component: StornoReviewsAll,
    subject: stornoReviewsAllSubject,
    sample: { lang: "en", name: "Alex", orderId: "RR-123456" },
    texts: stornoReviewsAllTexts,
  },
  "kundenstorno-reviews": {
    label: "Storno Bewertungen (auf Kundenwunsch)",
    group: "Storno",
    component: StornoReviewsCustomer,
    subject: stornoReviewsCustomerSubject,
    sample: { lang: "en", name: "Alex", orderId: "RR-123456" },
    texts: stornoReviewsCustomerTexts,
  },
  "keine-rueckmeldung-reviews": {
    label: "Storno Bewertungen (keine Rückmeldung)",
    group: "Storno",
    component: StornoReviewsNoreply,
    subject: stornoReviewsNoreplySubject,
    sample: { lang: "en", name: "Alex", orderId: "RR-123456" },
    texts: stornoReviewsNoreplyTexts,
  },
  "loeschbestaetigung-reviews": {
    label: "Löschbestätigung + Rechnung Bewertungen (außerhalb DACH)",
    group: "Bestellung",
    component: LoeschbestaetigungReviews,
    subject: loeschbestaetigungReviewsSubject,
    sample: { lang: "en", name: "Alex", removedItems: [{ name: "Sarah K.", url: "https://maps.app.goo.gl/example1" }, { name: "John D.", url: "https://www.google.com/maps/reviews/data=!4m8!14m7!1m6!2m5!1sChdDSUhNMG9nS0VJQ0FnSURQ" }], submittedCount: 3, per: "$179", total: "$358", payUrl: "https://buy.stripe.com/example", orderId: "RR-123456" },
    texts: loeschbestaetigungReviewsTexts,
  },
  "mahnung-reviews": {
    label: "Mahnung Bewertungen · 3-stufig, 48 h (außerhalb DACH)",
    group: "Bestellung",
    component: MahnungReviews,
    subject: mahnungReviewsSubject,
    sample: { lang: "en", name: "Alex", removedItems: [{ name: "Sarah K.", url: "https://maps.app.goo.gl/example1" }, { name: "John D.", url: "https://www.google.com/maps/reviews/data=!4m8!14m7!1m6!2m5!1sChdDSUhNMG9nS0VJQ0FnSURQ" }], per: "$179", total: "$358", payUrl: "https://buy.stripe.com/example", orderId: "RR-123456", stage: 3 },
    texts: mahnungReviewsTexts,
  },
  "paypal-zahlung-bestaetigt": {
    label: "PayPal-Zahlung bestätigt (+ Schutz aktiv, außerhalb DACH)",
    group: "Bestellung",
    component: PaypalZahlungBestaetigt,
    subject: paypalZahlungBestaetigtSubject,
    sample: { lang: "en", name: "Alex", hasProtection: true, offer: { regular: "$748.80", paypal: "$654", savings: "$94.80", sub: null } },
    texts: paypalZahlungBestaetigtTexts,
  },
  rueckgewinnung: {
    label: "Rückgewinnung (geprüft, nicht beauftragt)",
    group: "Bestellung",
    component: Rueckgewinnung,
    subject: rueckgewinnungSubject,
    sample: { lang: "de", company: "Muster GmbH" },
    texts: rueckgewinnungTexts,
  },

  // ── Mitwirkung des Kunden nötig ──────────────────────────────────
  verifizieren: {
    label: "Profil verifizieren",
    group: "Mitwirkung",
    component: Verifizieren,
    subject: verifizierenSubject,
    sample: de,
  },
  "rechte-benoetigt": {
    label: "Zugriffsrechte erteilen",
    group: "Mitwirkung",
    component: RechteBenoetigt,
    subject: rechteSubject,
    sample: de,
  },
  "keine-rechte": {
    label: "Keine Rechte (Mehraufwand +290 €, Zustimmung)",
    group: "Mitwirkung",
    component: KeineRechte,
    subject: keineRechteSubject,
    sample: { lang: "de", extra: "290 €", net: true },
  },
  adresse: {
    label: "Adresse hinterlegen",
    group: "Mitwirkung",
    component: Adresse,
    subject: adresseSubject,
    sample: de,
  },
  "nachweise-benoetigt": {
    label: "Nachweise benötigt",
    group: "Mitwirkung",
    component: NachweiseBenoetigt,
    subject: nachweiseSubject,
    sample: de,
  },
  "nicht-gefunden": {
    label: "Profil nicht gefunden",
    group: "Mitwirkung",
    component: NichtGefunden,
    subject: nichtGefundenSubject,
    sample: de,
  },

  // ── Storno / Änderung ────────────────────────────────────────────
  storno: {
    label: "Storno (Löschung nicht möglich)",
    group: "Storno",
    component: Storno,
    subject: stornoSubject,
    sample: de,
  },
  kundenstorno: {
    label: "Kundenstorno (auf Wunsch)",
    group: "Storno",
    component: Kundenstorno,
    subject: kundenstornoSubject,
    sample: de,
  },
  rechtestorno: {
    label: "Rechtestorno (keine Rechte)",
    group: "Storno",
    component: Rechtestorno,
    subject: rechtestornoSubject,
    sample: de,
  },
  scamstorno: {
    label: "Scamstorno (unlautere Praktiken)",
    group: "Storno",
    component: Scamstorno,
    subject: scamstornoSubject,
    sample: de,
  },
  "keine-rueckmeldung": {
    label: "Storno Profil (keine Rückmeldung)",
    group: "Storno",
    component: KeineRueckmeldung,
    subject: keineRueckmeldungSubject,
    sample: de,
  },
  // Presse auslisten (deindex) – eigene Texte, kein Bezug aufs Unternehmensprofil
  "storno-presse": {
    label: "Storno Presse (Auslistung nicht möglich)",
    group: "Storno",
    component: StornoPresseImpossible,
    subject: (p) => stornoPresseSubject({ ...p, reason: "impossible" }),
    sample: de,
  },
  "kundenstorno-presse": {
    label: "Storno Presse (auf Kundenwunsch)",
    group: "Storno",
    component: StornoPresseCustomer,
    subject: (p) => stornoPresseSubject({ ...p, reason: "customer" }),
    sample: de,
  },
  "keine-rueckmeldung-presse": {
    label: "Storno Presse (keine Rückmeldung)",
    group: "Storno",
    component: StornoPresseNoreply,
    subject: (p) => stornoPresseSubject({ ...p, reason: "noreply" }),
    sample: de,
  },
  "scamstorno-presse": {
    label: "Storno Presse (unlautere Praktiken / öffentliches Interesse)",
    group: "Storno",
    component: StornoPresseScam,
    subject: (p) => stornoPresseSubject({ ...p, reason: "scam" }),
    sample: de,
  },
  reaktivierung: {
    label: "Auftrag wieder aktiviert",
    group: "Storno",
    component: Reaktivierung,
    subject: reaktivierungSubject,
    sample: de,
  },
  reset: {
    label: "Zurücksetzen statt Löschen",
    group: "Storno",
    component: Reset,
    subject: resetSubject,
    sample: de,
  },

  // ── Schutz / Abo ─────────────────────────────────────────────────
  "neues-abo": {
    label: "Schutz aktiviert (neues Abo)",
    group: "Schutz",
    component: NeuesAbo,
    subject: neuesAboSubject,
    sample: de,
  },
  schutzhinweis: {
    label: "Hinweis zum Schutzmodell (Upsell)",
    group: "Schutz",
    component: Schutzhinweis,
    subject: schutzhinweisSubject,
    sample: de,
  },
  "abo-deaktiviert": {
    label: "Schutz deaktiviert",
    group: "Schutz",
    component: AboDeaktiviert,
    subject: aboDeaktiviertSubject,
    sample: de,
  },
  "profil-wiedererschienen": {
    label: "Profil wieder erschienen (Monitor)",
    group: "Schutz",
    component: ProfilWiedererschienen,
    subject: profilWiedererschienenSubject,
    sample: de,
  },
  garantiefall: {
    label: "Garantiefall (kostenfrei entfernt)",
    group: "Schutz",
    component: Garantiefall,
    subject: garantiefallSubject,
    sample: de,
  },
  fragebogen: {
    label: "Fragebogen anfordern",
    group: "Mitwirkung",
    component: Fragebogen,
    subject: fragebogenSubject,
    sample: { lang: "de", formUrl: "https://www.rapid-remove.com/auftrag/RR-000000" },
  },
  "storno-bewertung-bearbeitet": {
    label: "Storno einzelne Bewertung (bearbeitet, ursprünglich älter als 4 Wochen – automatisch)",
    group: "Storno",
    component: StornoReviewEdited,
    subject: stornoReviewEditedSubject,
    sample: { lang: "en" },
  },
  "neue-bewertung": {
    label: "Bewertungs-Wächter: neue negative Bewertung",
    group: "Bestellung",
    component: NeueBewertung,
    subject: neueBewertungSubject,
    sample: { lang: "en" },
  },
};

export type TemplateKey = string;
