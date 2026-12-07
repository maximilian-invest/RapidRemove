/* Template: Auftragsbestätigung / Order Confirmation (DE/EN).
   Enthält AGB + Widerrufsbelehrung im Volltext (dauerhafter Datenträger, FAGG). */
import * as React from "react";
import { EmailShell, P, NoteBox, brand } from "./components";
import { DashBox, type DashInfo } from "./DashBox";
import { LegalSection } from "./legal";
import { PrepayBox, prepayIntro, prepayPreview, type PrepayInfo } from "./Prepay";

export interface AuftragsbestaetigungProps {
  lang?: "de" | "en" | "es" | "fr" | "it" | "nl" | "pt" | "ja" | "sv" | "da" | "no";
  /** optionale persönliche Anrede, sonst formell */
  anrede?: string;
  /** Kunden-Dashboard (Profil-Aufträge mit automatischer Abbuchung) */
  dash?: DashInfo;
  /** Zahlungsart muss erst hinterlegt werden (Auftrag startet danach) */
  payGate?: boolean;
  /** Profil-Löschung (Text der Dashboard-Box ohne „jede Bewertung") */
  profile?: boolean;
  /** Zahlungsart schon hinterlegt (Bezeichnung, z. B. „Visa •• 4242", oder "" ohne Bezeichnung) → Hinweis auf automatische Abbuchung */
  savedPm?: string;
  /** Vorauszahlung PayPal/Wise (−12,5 %, 25.11.2026): Zahlungsdaten + „wir starten nach Zahlungseingang" */
  prepay?: PrepayInfo;
  /** „Mit Google verbinden" ist an (Admin-Schalter): Inhaberschaft im Dashboard per Google-Anmeldung statt über die Google-Mail */
  gbp?: boolean;
}

/** „Mit Google verbinden" (12/2026): [fett, Text] – ersetzt den Hinweis auf die Google-Mail („Antworten"). Anrede: de/nl Sie/u, Rest wie Mail. */
const GBP_NOTE: Record<string, [string, string]> = {
  de: ["Wichtig — Inhaberschaft übertragen (dauert 30 Sekunden):", " Öffnen Sie Ihr Dashboard und klicken Sie auf „Mit Google verbinden“. Melden Sie sich mit dem Google-Konto an, mit dem Sie Ihr Unternehmensprofil verwalten – wir übernehmen die Inhaberschaft dann automatisch und starten. Ihr Passwort sehen wir nie, Gmail, Ads und YouTube bleiben unberührt, und Ihr Zugang wird danach sofort wieder getrennt."],
  en: ["Important — transfer ownership (takes 30 seconds):", " Open your dashboard and click “Connect with Google”. Sign in with the Google account you use to manage your Business Profile – we then take over ownership automatically and get started. We never see your password, Gmail, Ads and YouTube stay untouched, and your access is disconnected again right after."],
  es: ["Importante: transfiere la propiedad (30 segundos):", " Abre tu panel y haz clic en «Conectar con Google». Inicia sesión con la cuenta de Google con la que gestionas tu perfil de empresa: asumimos la propiedad automáticamente y empezamos. Nunca vemos tu contraseña, Gmail, Ads y YouTube no se tocan y tu acceso se desconecta justo después."],
  fr: ["Important — transfère la propriété (30 secondes) :", " Ouvre ton espace client et clique sur « Se connecter avec Google ». Connecte-toi avec le compte Google qui gère ta fiche d'établissement – nous reprenons alors la propriété automatiquement et commençons. Nous ne voyons jamais ton mot de passe, Gmail, Ads et YouTube ne sont pas touchés, et ton accès est déconnecté juste après."],
  it: ["Importante — trasferisci la proprietà (30 secondi):", " Apri la dashboard e clicca su «Collegati con Google». Accedi con l'account Google con cui gestisci il profilo dell'attività: ne assumiamo la proprietà automaticamente e partiamo. Non vediamo mai la tua password, Gmail, Ads e YouTube restano intatti e il tuo accesso viene scollegato subito dopo."],
  nl: ["Belangrijk — eigendom overdragen (duurt 30 seconden):", " Open uw dashboard en klik op ‘Koppelen met Google’. Log in met het Google-account waarmee u uw bedrijfsprofiel beheert – wij nemen het eigendom dan automatisch over en starten. Uw wachtwoord zien wij nooit, Gmail, Ads en YouTube blijven onaangeroerd en uw toegang wordt direct daarna weer losgekoppeld."],
  pt: ["Importante — transfere a propriedade (30 segundos):", " Abre o teu painel e clica em «Ligar ao Google». Inicia sessão com a conta Google com que geres o perfil da empresa – assumimos a propriedade automaticamente e começamos. Nunca vemos a tua palavra-passe, Gmail, Ads e YouTube ficam intactos e o teu acesso é desligado logo a seguir."],
  ja: ["重要 — オーナー権限の移行（約30秒）:", " ダッシュボードを開き「Googleと連携」をクリックしてください。ビジネスプロフィールを管理しているGoogleアカウントでログインすると、オーナー権限が自動で移行され、作業を開始します。パスワードが当社に伝わることはなく、Gmail・広告・YouTubeには影響しません。連携は完了後すぐに解除されます。"],
  sv: ["Viktigt — överför ägarskapet (tar 30 sekunder):", " Öppna din översikt och klicka på ”Anslut med Google”. Logga in med det Google-konto som du hanterar din företagsprofil med – då tar vi över ägarskapet automatiskt och sätter igång. Vi ser aldrig ditt lösenord, Gmail, Ads och YouTube påverkas inte och din åtkomst kopplas bort direkt efteråt."],
  da: ["Vigtigt — overdrag ejerskabet (tager 30 sekunder):", " Åbn dit dashboard, og klik på „Forbind med Google“. Log ind med den Google-konto, du administrerer din virksomhedsprofil med – så overtager vi ejerskabet automatisk og går i gang. Vi ser aldrig din adgangskode, Gmail, Ads og YouTube berøres ikke, og din adgang afbrydes igen lige bagefter."],
  no: ["Viktig — overfør eierskapet (tar 30 sekunder):", " Åpne dashbordet og klikk på «Koble til Google». Logg inn med Google-kontoen du administrerer bedriftsprofilen med – da overtar vi eierskapet automatisk og setter i gang. Vi ser aldri passordet ditt, Gmail, Ads og YouTube berøres ikke, og tilgangen din kobles fra igjen rett etterpå."],
};

/** Einleitung, wenn erst die Zahlungsart fehlt: NICHT „wir beginnen umgehend" (14.10.2026). [vor, fett, nach] */
const GATE_INTRO: Record<string, [string, string, string]> = {
  de: ["vielen Dank für Ihren Auftrag. ", "Wir starten, sobald Sie in Ihrem Dashboard eine Zahlungsart hinterlegt haben", "."],
  en: ["thank you for your order. ", "We start as soon as you've added a payment method in your dashboard", "."],
  es: ["gracias por tu pedido. ", "Empezamos en cuanto añadas un método de pago en tu panel", "."],
  fr: ["merci pour ta commande. ", "Nous commençons dès que tu as ajouté un moyen de paiement dans ton espace client", "."],
  it: ["grazie per il tuo ordine. ", "Iniziamo non appena aggiungi un metodo di pagamento nella dashboard", "."],
  nl: ["bedankt voor uw opdracht. ", "We starten zodra u in uw dashboard een betaalmethode heeft toegevoegd", "."],
  pt: ["obrigado pela tua encomenda. ", "Começamos assim que adicionares um método de pagamento no teu painel", "."],
  ja: ["ご注文ありがとうございます。", "ダッシュボードでお支払い方法をご登録いただき次第、作業を開始します", "。"],
  sv: ["tack för din beställning. ", "Vi börjar så snart du har lagt till en betalningsmetod i din översikt", "."],
  da: ["tak for din ordre. ", "Vi går i gang, så snart du har tilføjet en betalingsmetode i dit dashboard", "."],
  no: ["takk for bestillingen. ", "Vi starter så snart du har lagt til en betalingsmetode i dashbordet ditt", "."],
};
/** Zahlungsart schon hinterlegt: [Titel, Text mit {pm}] */
const SAVED_PM: Record<string, [string, string]> = {
  de: ["Zahlungsart hinterlegt", "Ihre hinterlegte Zahlungsart{pm} wird automatisch belastet – erst wenn Ihr Profil tatsächlich gelöscht ist. Vorher zahlen Sie nichts."],
  en: ["Payment method on file", "Your saved payment method{pm} is charged automatically – only once your profile has actually been removed. Nothing before that."],
  es: ["Método de pago guardado", "Tu método de pago guardado{pm} se cobra automáticamente, solo cuando tu perfil se haya eliminado de verdad. Antes no pagas nada."],
  fr: ["Moyen de paiement enregistré", "Ton moyen de paiement enregistré{pm} est débité automatiquement – uniquement une fois ton profil réellement supprimé. Rien avant."],
  it: ["Metodo di pagamento salvato", "Il metodo di pagamento salvato{pm} viene addebitato automaticamente – solo quando il profilo è stato davvero rimosso. Prima non paghi nulla."],
  nl: ["Betaalmethode opgeslagen", "Uw opgeslagen betaalmethode{pm} wordt automatisch belast – pas als uw profiel echt is verwijderd. Daarvoor betaalt u niets."],
  pt: ["Método de pagamento guardado", "O teu método de pagamento guardado{pm} é cobrado automaticamente – só quando o teu perfil for realmente removido. Antes disso não pagas nada."],
  ja: ["お支払い方法は登録済みです", "登録済みのお支払い方法{pm}には、プロフィールが実際に削除された後に自動で請求されます。それまでは一切かかりません。"],
  sv: ["Betalningsmetod sparad", "Din sparade betalningsmetod{pm} debiteras automatiskt – först när din profil faktiskt har tagits bort. Inget innan dess."],
  da: ["Betalingsmetode gemt", "Din gemte betalingsmetode{pm} trækkes automatisk – først når din profil faktisk er fjernet. Intet før."],
  no: ["Betalingsmetode lagret", "Den lagrede betalingsmetoden din{pm} belastes automatisk – først når profilen faktisk er fjernet. Ingenting før det."],
};

/** Profil-Löschung mit automatischer Abbuchung: Zahlungsart hinterlegen, dann starten wir. */
const PGP: Record<string, [string, string]> = {
  de: ["Letzter Schritt: Zahlungsart hinterlegen", "Bitte hinterlegen Sie in Ihrem Dashboard eine Zahlungsart (Karte, PayPal …). Abgebucht wird erst, wenn Ihr Profil tatsächlich gelöscht ist – vorher zahlen Sie nichts. Sobald die Zahlungsart hinterlegt ist, starten wir."],
  en: ["Last step: add a payment method", "Please add a payment method (card, PayPal …) in your dashboard. You're only charged once your profile has actually been removed – nothing before that. As soon as it's saved, we start."],
  es: ["Último paso: añade un método de pago", "Añade un método de pago (tarjeta, PayPal…) en tu panel. Solo se cobra cuando tu perfil se haya eliminado de verdad; antes no pagas nada. En cuanto esté guardado, empezamos."],
  fr: ["Dernière étape : ajoute un moyen de paiement", "Ajoute un moyen de paiement (carte, PayPal…) dans ton espace client. Tu n'es débité qu'une fois ton profil réellement supprimé – rien avant. Dès qu'il est enregistré, nous commençons."],
  it: ["Ultimo passo: aggiungi un metodo di pagamento", "Aggiungi un metodo di pagamento (carta, PayPal…) nella dashboard. L'addebito avviene solo quando il profilo è stato davvero rimosso – prima non paghi nulla. Appena è salvato, iniziamo."],
  nl: ["Laatste stap: voeg een betaalmethode toe", "Voeg in uw dashboard een betaalmethode toe (kaart, PayPal …). Er wordt pas afgeschreven als uw profiel echt is verwijderd – daarvoor betaalt u niets. Zodra die is opgeslagen, starten we."],
  pt: ["Último passo: adiciona um método de pagamento", "Adiciona um método de pagamento (cartão, PayPal…) no teu painel. Só é cobrado quando o teu perfil for realmente removido – antes disso não pagas nada. Assim que estiver guardado, começamos."],
  ja: ["最後のステップ：お支払い方法の登録", "ダッシュボードでお支払い方法（カード、PayPalなど）をご登録ください。請求はプロフィールが実際に削除された後のみで、それまでは一切かかりません。登録が完了次第、開始します。"],
  sv: ["Sista steget: lägg till en betalningsmetod", "Lägg till en betalningsmetod (kort, PayPal …) i din översikt. Du debiteras först när din profil faktiskt har tagits bort – inget innan dess. Så snart den är sparad börjar vi."],
  da: ["Sidste trin: tilføj en betalingsmetode", "Tilføj en betalingsmetode (kort, PayPal …) i dit dashboard. Der trækkes først, når din profil faktisk er fjernet – intet før. Så snart den er gemt, går vi i gang."],
  no: ["Siste steg: legg til en betalingsmetode", "Legg til en betalingsmetode (kort, PayPal …) i dashbordet. Du belastes først når profilen din faktisk er fjernet – ingenting før det. Så snart den er lagret, starter vi."],
};

const T = {
  de: {
    title: "Auftragsbestätigung ✓",
    preview: "Vielen Dank für Ihren Auftrag – wir beginnen umgehend mit der Bearbeitung.",
    greeting: "Sehr geehrte Damen und Herren,",
    intro: "vielen Dank für Ihren Auftrag. Wir ",
    introBold: "beginnen umgehend",
    introRest: " mit der Bearbeitung.",
    noteBold: "Wichtig — Anfrage zur Inhaberschaft:",
    note: " Unter Umständen erhalten Sie eine E-Mail von Google, in welcher wir die Bearbeitungsrechte des Profils anfordern. Bitte klicken Sie in dieser E-Mail auf „Antworten“ und übertragen Sie die Rechte. Wir erhalten dadurch keinen Zugriff auf persönliche Daten oder andere Google-Dienste.",
    outro: "Sie hören in Kürze wieder von uns. Bei Fragen antworten Sie einfach auf diese E-Mail – wir sind schnell für Sie da.",
    subject: "Auftragsbestätigung – RapidRemove",
  },
  en: {
    title: "Order Confirmed ✓",
    preview: "Thank you for your order – we will begin processing it immediately.",
    greeting: "Dear Sir or Madam,",
    intro: "thank you for your order. We will begin processing it ",
    introBold: "immediately",
    introRest: ".",
    noteBold: "Important — Request for Ownership:",
    note: " You may receive an email from Google requesting profile editing rights. Please click “Respond” in this email and transfer the rights. We will not gain access to personal data or other Google services.",
    outro: "You will hear from us again shortly. If you have any questions, simply reply to this email – we are quick to assist you.",
    subject: "Order confirmation – RapidRemove",
  },
  es: {
    title: "Confirmación del pedido ✓",
    preview: "Muchas gracias por su pedido: comenzaremos a tramitarlo de inmediato.",
    greeting: "Estimados señores:",
    intro: "muchas gracias por su pedido. ",
    introBold: "Comenzaremos de inmediato",
    introRest: " con la tramitación.",
    noteBold: "Importante: solicitud de titularidad:",
    note: " Es posible que reciba un correo de Google en el que solicitamos los derechos de edición del perfil. Haga clic en «Responder» en ese correo y transfiéranos los derechos. De este modo no obtenemos acceso a datos personales ni a otros servicios de Google.",
    outro: "Volveremos a ponernos en contacto con usted en breve. Si tiene alguna duda, basta con que responda a este correo: le atenderemos con rapidez.",
    subject: "Confirmación del pedido – RapidRemove",
  },
  fr: {
    title: "Confirmation de commande ✓",
    preview: "Merci beaucoup pour votre commande – nous commençons le traitement sans délai.",
    greeting: "Madame, Monsieur,",
    intro: "merci beaucoup pour votre commande. Nous ",
    introBold: "commençons sans délai",
    introRest: " le traitement.",
    noteBold: "Important — demande de propriété :",
    note: " Il se peut que vous receviez un e-mail de Google par lequel nous demandons les droits de modification de la fiche. Veuillez cliquer sur « Répondre » dans cet e-mail et nous transférer les droits. Nous n'obtenons ainsi aucun accès à vos données personnelles ni à d'autres services Google.",
    outro: "Vous aurez bientôt de nos nouvelles. Pour toute question, répondez simplement à cet e-mail – nous sommes là pour vous répondre rapidement.",
    subject: "Confirmation de commande – RapidRemove",
  },
  it: {
    title: "Conferma dell'ordine ✓",
    preview: "Grazie mille per il suo ordine: iniziamo subito la lavorazione.",
    greeting: "Gentili Signore e Signori,",
    intro: "grazie mille per il suo ordine. ",
    introBold: "Iniziamo subito",
    introRest: " la lavorazione.",
    noteBold: "Importante — richiesta di titolarità:",
    note: " Potrebbe ricevere un'e-mail da Google con cui richiediamo i diritti di modifica del profilo. La preghiamo di cliccare su «Rispondi» in questa e-mail e di trasferirci i diritti. In questo modo non otteniamo alcun accesso a dati personali o ad altri servizi Google.",
    outro: "Avrà presto nostre notizie. Per qualsiasi domanda, risponda semplicemente a questa e-mail: siamo a sua disposizione in tempi rapidi.",
    subject: "Conferma dell'ordine – RapidRemove",
  },
  nl: {
    title: "Orderbevestiging ✓",
    preview: "Hartelijk dank voor uw bestelling – we beginnen direct met de verwerking.",
    greeting: "Geachte heer/mevrouw,",
    intro: "hartelijk dank voor uw bestelling. We ",
    introBold: "beginnen direct",
    introRest: " met de verwerking.",
    noteBold: "Belangrijk — verzoek om eigenaarschap:",
    note: " Mogelijk ontvangt u een e-mail van Google waarin wij de bewerkingsrechten van het profiel aanvragen. Klik in die e-mail op ‘Beantwoorden’ en draag de rechten over. Wij krijgen daardoor geen toegang tot persoonlijke gegevens of andere Google-diensten.",
    outro: "U hoort binnenkort weer van ons. Heeft u vragen, antwoord dan gewoon op deze e-mail – we staan snel voor u klaar.",
    subject: "Orderbevestiging – RapidRemove",
  },
  pt: {
    title: "Confirmação da encomenda ✓",
    preview: "Muito obrigado pela sua encomenda – iniciamos o processamento de imediato.",
    greeting: "Exmos. Senhores,",
    intro: "muito obrigado pela sua encomenda. ",
    introBold: "Iniciamos de imediato",
    introRest: " o processamento.",
    noteBold: "Importante — pedido de titularidade:",
    note: " Poderá receber um e-mail da Google no qual solicitamos os direitos de edição do perfil. Clique em «Responder» nesse e-mail e transfira-nos os direitos. Desta forma não obtemos acesso a dados pessoais nem a outros serviços Google.",
    outro: "Voltaremos a contactá-lo em breve. Em caso de dúvidas, basta responder a este e-mail – estamos rapidamente ao seu dispor.",
    subject: "Confirmação da encomenda – RapidRemove",
  },
  ja: {
    title: "注文確認 ✓",
    preview: "ご注文ありがとうございます。直ちに処理を開始いたします。",
    greeting: "ご担当者様",
    intro: "ご注文いただき誠にありがとうございます。",
    introBold: "直ちに",
    introRest: "処理を開始いたします。",
    noteBold: "重要 — 所有権の確認依頼:",
    note: " Googleから、プロフィールの編集権限を求めるメールが届く場合があります。そのメール内の「返信」をクリックし、権限を移譲してください。これにより、当社が個人データやその他のGoogleサービスにアクセスすることはありません。",
    outro: "近日中に改めてご連絡いたします。ご不明な点がございましたら、このメールにご返信ください。迅速に対応いたします。",
    subject: "注文確認 – RapidRemove",
  },
  sv: {
    title: "Orderbekräftelse ✓",
    preview: "Tack så mycket för din beställning – vi börjar handlägga den omgående.",
    greeting: "Hej,",
    intro: "tack så mycket för din beställning. Vi ",
    introBold: "börjar omgående",
    introRest: " med handläggningen.",
    noteBold: "Viktigt — begäran om ägarskap:",
    note: " Du kan komma att få ett e-postmeddelande från Google där vi begär redigeringsrättigheter till profilen. Klicka på ”Svara” i det e-postmeddelandet och överför rättigheterna till oss. På så sätt får vi ingen åtkomst till personuppgifter eller andra Google-tjänster.",
    outro: "Du hör snart från oss igen. Om du har några frågor svarar du bara på det här e-postmeddelandet – vi hjälper dig snabbt.",
    subject: "Orderbekräftelse – RapidRemove",
  },
  da: {
    title: "Ordrebekræftelse ✓",
    preview: "Mange tak for din bestilling – vi går i gang med behandlingen med det samme.",
    greeting: "Kære kunde,",
    intro: "mange tak for din bestilling. Vi ",
    introBold: "går i gang med det samme",
    introRest: " med behandlingen.",
    noteBold: "Vigtigt — anmodning om ejerskab:",
    note: " Du modtager muligvis en e-mail fra Google, hvori vi anmoder om redigeringsrettighederne til profilen. Klik på „Besvar“ i denne e-mail, og overfør rettighederne til os. På den måde får vi ikke adgang til personlige data eller andre Google-tjenester.",
    outro: "Du hører snart fra os igen. Har du spørgsmål, så svar blot på denne e-mail – vi er hurtigt klar til at hjælpe dig.",
    subject: "Ordrebekræftelse – RapidRemove",
  },
  no: {
    title: "Ordrebekreftelse ✓",
    preview: "Tusen takk for bestillingen din – vi starter behandlingen umiddelbart.",
    greeting: "Hei,",
    intro: "tusen takk for bestillingen din. Vi ",
    introBold: "starter umiddelbart",
    introRest: " med behandlingen.",
    noteBold: "Viktig — forespørsel om eierskap:",
    note: " Det kan hende du mottar en e-post fra Google der vi ber om redigeringsrettighetene til profilen. Klikk på «Svar» i denne e-posten, og overfør rettighetene til oss. På denne måten får vi ikke tilgang til personopplysninger eller andre Google-tjenester.",
    outro: "Du hører snart fra oss igjen. Har du spørsmål, kan du bare svare på denne e-posten – vi er raskt klare til å hjelpe deg.",
    subject: "Ordrebekreftelse – RapidRemove",
  },
};

export function subject(p: AuftragsbestaetigungProps = {}): string {
  return (T[p.lang || "de"] || T.de).subject;
}

export default function Auftragsbestaetigung({ lang = "de", anrede, dash, payGate, profile, savedPm, prepay, gbp }: AuftragsbestaetigungProps = {}) {
  const t = T[lang] || T.de;
  const pi = prepay ? prepayIntro(lang) : null;
  return (
    <EmailShell preview={prepay ? prepayPreview(lang, prepay) : payGate ? (GATE_INTRO[lang] || GATE_INTRO.en)[1] + "." : t.preview} title={t.title} lang={lang}>
      <P><strong>{anrede || t.greeting}</strong></P>
      {pi ? <P>{pi[0]}<strong>{pi[1]}</strong>{pi[2]}</P> : null}
      {prepay ? <PrepayBox lang={lang} p={prepay} /> : null}
      {prepay ? null : payGate
        ? <P>{(GATE_INTRO[lang] || GATE_INTRO.en)[0]}<strong>{(GATE_INTRO[lang] || GATE_INTRO.en)[1]}</strong>{(GATE_INTRO[lang] || GATE_INTRO.en)[2]}</P>
        : <P>{t.intro}<strong>{t.introBold}</strong>{t.introRest}</P>}
      {!payGate && savedPm !== undefined ? (
        <NoteBox>
          <span style={{ color: brand.tintText, fontWeight: 700 }}>{(SAVED_PM[lang] || SAVED_PM.en)[0]}</span><br />
          {(SAVED_PM[lang] || SAVED_PM.en)[1].replace("{pm}", savedPm ? ` (${savedPm})` : "")}
        </NoteBox>
      ) : null}
      {payGate ? (
        <NoteBox>
          <span style={{ color: brand.tintText, fontWeight: 700 }}>{(PGP[lang] || PGP.en)[0]}</span><br />
          {(PGP[lang] || PGP.en)[1]}
        </NoteBox>
      ) : null}
      {dash ? <DashBox lang={lang} dash={dash} profile={profile} /> : null}
      <NoteBox>
        {gbp && dash
          ? <><strong>{(GBP_NOTE[lang] || GBP_NOTE.en)[0]}</strong>{(GBP_NOTE[lang] || GBP_NOTE.en)[1]}</>
          : <><strong>{t.noteBold}</strong>{t.note}</>}
      </NoteBox>
      <P muted>{t.outro}</P>
      <LegalSection lang={lang} />
    </EmailShell>
  );
}
