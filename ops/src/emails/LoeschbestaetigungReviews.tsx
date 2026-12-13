/* Template: Löschbestätigung + Rechnung „Einzelne Bewertungen löschen".
   Wird aus dem Admin gesendet, sobald Bewertungen tatsächlich gelöscht sind.
   Bestätigt WELCHE Bewertungen weg sind, weist den Preis JE Löschung aus
   (abgerechnet wird nur, was wirklich gelöscht wurde) und trägt den
   Stripe-Zahlungslink. Fällig am Tag der Löschung — also heute.
   Variante PayPal/Wise (Kunde hat beim Absenden 10 % Rabatt gewählt): KEIN
   Stripe-Link, sondern der rabattierte Betrag + bei PayPal der Hinweis, dass der
   PayPal-Link separat kommt (unbedingt „Freunde & Familie"), bei Wise die Kontodaten.
   Deutsche Fassung enthalten (Sie-Form, für manuell angelegte Aufträge aus DACH);
   übrige Sprachen im „du"-Ton. */
import * as React from "react";
import { DashButton } from "./DashBox";
import { EmailShell, P, NoteBox, CtaButton, brand, type MailLang } from "./components";
import { BilledReviewList } from "./BilledReviews";

/** Eine gelöschte Bewertung: Teilen-Link ODER Name + Bewertungstext
   (so, wie der Kunde sie im Wizard identifiziert hat). */
export interface RemovedRef { url?: string; name?: string; text?: string }

export interface LoeschbestaetigungReviewsProps {
  lang?: MailLang;
  name?: string;
  /** Die GELÖSCHTEN Bewertungen (nur diese werden berechnet). */
  removedItems?: RemovedRef[];
  /** Veraltet: nur Links — wird zu removedItems normalisiert. */
  removedUrls?: string[];
  /** Anzahl eingereichter Bewertungen (für „X von Y"). */
  submittedCount?: number;
  /** Formatierter Stückpreis, z. B. "$179". */
  per?: string;
  /** Formatierter Rechnungsbetrag (Anzahl gelöscht × Stückpreis). */
  total?: string;
  /** Stripe-Zahlungslink (nicht bei PayPal/Wise). */
  payUrl?: string;
  /** Zahlweg mit 10 % Rabatt — dann ohne Stripe-Link. */
  method?: "paypal" | "wise";
  /** Rabattierter Betrag bei PayPal/Wise. */
  payTotal?: string;
  /** Rabatt in % (Standard 10 = Altbestand; seit 25.11.2026 12,5). */
  pct?: number;
  /** Wise-Kontodaten, je Zeile „Bezeichnung: Wert". */
  bankLines?: string[];
  /** PayPal.me-Link mit Betrag (Button „Jetzt mit PayPal senden"). */
  ppUrl?: string;
  orderId?: string;
  /** Link zum Kunden-Dashboard. */
  dashUrl?: string;
  _overrides?: Record<string, string>;
}

interface Entry {
  subject: (n: number) => string; preview: string; title: string;
  greeting: (n: string) => string;
  p1: (n: number, of: number) => string;
  listH: string;
  billH: string; billLine: (n: number, per: string, total: string) => string;
  billOnly: string; due: string;
  cta: string;
  close: string; signoff: string;
}

export const T: Record<string, Entry> = {
  de: {
    subject: (n) => `Erledigt: ${n} Bewertung${n === 1 ? "" : "en"} gelöscht – Ihre Rechnung`,
    preview: "Die Bewertungen sind entfernt. Hier sind Ihre Bestätigung und Ihre Rechnung.",
    title: "Bewertungen gelöscht ✓",
    greeting: (n) => (n ? `Guten Tag ${n},` : "Guten Tag,"),
    p1: (n, of) => of > n
      ? `gute Nachrichten – wir haben ${n} der ${of} von Ihnen eingereichten Bewertungen gelöscht. Wie zugesagt bezahlen Sie nur, was tatsächlich entfernt wurde.`
      : `gute Nachrichten – ${n === 1 ? "die von Ihnen eingereichte Bewertung wurde" : `alle ${n} von Ihnen eingereichten Bewertungen wurden`} gelöscht.`,
    listH: "Gelöschte Bewertungen",
    billH: "Ihre Rechnung",
    billLine: (n, per, total) => `${n} gelöschte Bewertung${n === 1 ? "" : "en"} × ${per} = ${total}`,
    billOnly: "Berechnet werden ausschließlich gelöschte Bewertungen – eingereichte Bewertungen, die noch online sind, kosten Sie nichts.",
    due: "Heute fällig – die Zahlung ist am Tag der Löschung fällig.",
    cta: "Jetzt sicher bezahlen",
    close: "Vielen Dank für Ihr Vertrauen! Bei Fragen zur Rechnung antworten Sie einfach auf diese E-Mail.",
    signoff: "Freundliche Grüße,",
  },
  en: {
    subject: (n) => `Done: ${n} review${n === 1 ? "" : "s"} removed — your invoice`,
    preview: "The reviews are gone. Here's your confirmation and invoice.",
    title: "Reviews removed ✓",
    greeting: (n) => (n ? `Hi ${n},` : "Hi there,"),
    p1: (n, of) => of > n
      ? `good news — we've removed ${n} of the ${of} reviews you submitted. As promised, you only pay for what's actually gone.`
      : `good news — ${n === 1 ? "the review you submitted has" : `all ${n} reviews you submitted have`} been removed.`,
    listH: "Removed reviews",
    billH: "Your invoice",
    billLine: (n, per, total) => `${n} removed review${n === 1 ? "" : "s"} × ${per} = ${total}`,
    billOnly: "Only removed reviews are billed — submitted reviews that are still online cost nothing.",
    due: "Due today — payment is due on the day of removal.",
    cta: "Pay securely now",
    close: "Thanks for your trust! Questions about the invoice? Just reply to this email.",
    signoff: "Warm regards,",
  },
  es: {
    subject: (n) => `Hecho: ${n} reseña${n === 1 ? "" : "s"} eliminada${n === 1 ? "" : "s"} — tu factura`,
    preview: "Las reseñas ya no están. Aquí tienes la confirmación y la factura.",
    title: "Reseñas eliminadas ✓",
    greeting: (n) => (n ? `Hola ${n},` : "Hola,"),
    p1: (n, of) => of > n
      ? `buenas noticias: hemos eliminado ${n} de las ${of} reseñas que enviaste. Como prometimos, solo pagas por lo que realmente ha desaparecido.`
      : `buenas noticias: ${n === 1 ? "la reseña que enviaste ha sido eliminada" : `las ${n} reseñas que enviaste han sido eliminadas`}.`,
    listH: "Reseñas eliminadas",
    billH: "Tu factura",
    billLine: (n, per, total) => `${n} reseña${n === 1 ? "" : "s"} eliminada${n === 1 ? "" : "s"} × ${per} = ${total}`,
    billOnly: "Solo se facturan las reseñas eliminadas: las que sigan en línea no cuestan nada.",
    due: "Vence hoy: el pago se debe el día de la eliminación.",
    cta: "Pagar ahora de forma segura",
    close: "¡Gracias por tu confianza! ¿Dudas sobre la factura? Responde a este correo.",
    signoff: "Un saludo,",
  },
  fr: {
    subject: (n) => `C'est fait : ${n} avis supprimé${n === 1 ? "" : "s"} — ta facture`,
    preview: "Les avis ont disparu. Voici ta confirmation et ta facture.",
    title: "Avis supprimés ✓",
    greeting: (n) => (n ? `Salut ${n},` : "Bonjour,"),
    p1: (n, of) => of > n
      ? `bonne nouvelle — nous avons supprimé ${n} des ${of} avis que tu as transmis. Comme promis, tu ne paies que ce qui a réellement disparu.`
      : `bonne nouvelle — ${n === 1 ? "l'avis que tu as transmis a été supprimé" : `les ${n} avis que tu as transmis ont été supprimés`}.`,
    listH: "Avis supprimés",
    billH: "Ta facture",
    billLine: (n, per, total) => `${n} avis supprimé${n === 1 ? "" : "s"} × ${per} = ${total}`,
    billOnly: "Seuls les avis supprimés sont facturés — ceux encore en ligne ne coûtent rien.",
    due: "À régler aujourd'hui — le paiement est dû le jour de la suppression.",
    cta: "Payer en toute sécurité",
    close: "Merci pour ta confiance ! Une question sur la facture ? Réponds à cet e-mail.",
    signoff: "Bien à toi,",
  },
  it: {
    subject: (n) => `Fatto: ${n} recension${n === 1 ? "e rimossa" : "i rimosse"} — la tua fattura`,
    preview: "Le recensioni sono sparite. Ecco conferma e fattura.",
    title: "Recensioni rimosse ✓",
    greeting: (n) => (n ? `Ciao ${n},` : "Ciao,"),
    p1: (n, of) => of > n
      ? `buone notizie — abbiamo rimosso ${n} delle ${of} recensioni che hai inviato. Come promesso, paghi solo ciò che è davvero sparito.`
      : `buone notizie — ${n === 1 ? "la recensione che hai inviato è stata rimossa" : `tutte le ${n} recensioni che hai inviato sono state rimosse`}.`,
    listH: "Recensioni rimosse",
    billH: "La tua fattura",
    billLine: (n, per, total) => `${n} recension${n === 1 ? "e rimossa" : "i rimosse"} × ${per} = ${total}`,
    billOnly: "Si fatturano solo le recensioni rimosse — quelle ancora online non costano nulla.",
    due: "Da saldare oggi — il pagamento è dovuto il giorno della rimozione.",
    cta: "Paga ora in sicurezza",
    close: "Grazie per la fiducia! Domande sulla fattura? Rispondi a questa e-mail.",
    signoff: "Un caro saluto,",
  },
  nl: {
    subject: (n) => `Klaar: ${n} review${n === 1 ? "" : "s"} verwijderd — je factuur`,
    preview: "De reviews zijn weg. Hier zijn je bevestiging en factuur.",
    title: "Reviews verwijderd ✓",
    greeting: (n) => (n ? `Hallo ${n},` : "Hallo,"),
    p1: (n, of) => of > n
      ? `goed nieuws — we hebben ${n} van de ${of} ingediende reviews verwijderd. Zoals beloofd betaal je alleen voor wat echt weg is.`
      : `goed nieuws — ${n === 1 ? "de ingediende review is verwijderd" : `alle ${n} ingediende reviews zijn verwijderd`}.`,
    listH: "Verwijderde reviews",
    billH: "Je factuur",
    billLine: (n, per, total) => `${n} verwijderde review${n === 1 ? "" : "s"} × ${per} = ${total}`,
    billOnly: "Alleen verwijderde reviews worden gefactureerd — reviews die nog online staan kosten niets.",
    due: "Vandaag te voldoen — betaling is verschuldigd op de dag van verwijdering.",
    cta: "Nu veilig betalen",
    close: "Bedankt voor je vertrouwen! Vragen over de factuur? Beantwoord gewoon deze e-mail.",
    signoff: "Hartelijke groet,",
  },
  pt: {
    subject: (n) => `Feito: ${n} avaliaç${n === 1 ? "ão removida" : "ões removidas"} — a tua fatura`,
    preview: "As avaliações desapareceram. Eis a confirmação e a fatura.",
    title: "Avaliações removidas ✓",
    greeting: (n) => (n ? `Olá ${n},` : "Olá,"),
    p1: (n, of) => of > n
      ? `boas notícias — removemos ${n} das ${of} avaliações que enviaste. Como prometido, só pagas o que desapareceu de facto.`
      : `boas notícias — ${n === 1 ? "a avaliação que enviaste foi removida" : `as ${n} avaliações que enviaste foram removidas`}.`,
    listH: "Avaliações removidas",
    billH: "A tua fatura",
    billLine: (n, per, total) => `${n} avaliaç${n === 1 ? "ão removida" : "ões removidas"} × ${per} = ${total}`,
    billOnly: "Só se faturam as avaliações removidas — as que continuam online não custam nada.",
    due: "Vence hoje — o pagamento é devido no dia da remoção.",
    cta: "Pagar agora em segurança",
    close: "Obrigado pela confiança! Dúvidas sobre a fatura? Responde a este e-mail.",
    signoff: "Um abraço,",
  },
  ja: {
    subject: (n) => `完了：口コミ${n}件を削除しました — ご請求のご案内`,
    preview: "口コミの削除が完了しました。削除確認と請求書をお送りします。",
    title: "口コミを削除しました ✓",
    greeting: (n) => (n ? `${n}さん、こんにちは。` : "こんにちは。"),
    p1: (n, of) => of > n
      ? `お送りいただいた${of}件のうち、${n}件の削除が完了しました。お約束どおり、実際に削除できた分のみのご請求です。`
      : `お送りいただいた口コミ${n}件の削除がすべて完了しました。`,
    listH: "削除済みの口コミ",
    billH: "ご請求内容",
    billLine: (n, per, total) => `削除済み${n}件 × ${per} = ${total}`,
    billOnly: "ご請求は削除済みの口コミのみです。まだ表示されている口コミには費用はかかりません。",
    due: "お支払い期日は本日です — 削除当日が期日となります。",
    cta: "今すぐ安全に支払う",
    close: "ご利用ありがとうございます。ご請求についてのご質問は、このメールにご返信ください。",
    signoff: "どうぞよろしくお願いいたします。",
  },
  sv: {
    subject: (n) => `Klart: ${n} omdöme${n === 1 ? "" : "n"} borttagna — din faktura`,
    preview: "Omdömena är borta. Här är din bekräftelse och faktura.",
    title: "Omdömen borttagna ✓",
    greeting: (n) => (n ? `Hej ${n},` : "Hej,"),
    p1: (n, of) => of > n
      ? `goda nyheter — vi har tagit bort ${n} av de ${of} omdömen du skickade in. Som utlovat betalar du bara för det som faktiskt är borta.`
      : `goda nyheter — ${n === 1 ? "omdömet du skickade in har tagits bort" : `alla ${n} omdömen du skickade in har tagits bort`}.`,
    listH: "Borttagna omdömen",
    billH: "Din faktura",
    billLine: (n, per, total) => `${n} borttagna omdömen × ${per} = ${total}`,
    billOnly: "Endast borttagna omdömen faktureras — omdömen som fortfarande är kvar kostar ingenting.",
    due: "Förfaller idag — betalningen ska ske samma dag som borttagningen.",
    cta: "Betala säkert nu",
    close: "Tack för ditt förtroende! Frågor om fakturan? Svara bara på det här mejlet.",
    signoff: "Vänliga hälsningar,",
  },
  da: {
    subject: (n) => `Færdig: ${n} anmeldelse${n === 1 ? "" : "r"} fjernet — din faktura`,
    preview: "Anmeldelserne er væk. Her er din bekræftelse og faktura.",
    title: "Anmeldelser fjernet ✓",
    greeting: (n) => (n ? `Hej ${n},` : "Hej,"),
    p1: (n, of) => of > n
      ? `gode nyheder — vi har fjernet ${n} af de ${of} anmeldelser, du indsendte. Som lovet betaler du kun for det, der faktisk er væk.`
      : `gode nyheder — ${n === 1 ? "anmeldelsen, du indsendte, er fjernet" : `alle ${n} anmeldelser, du indsendte, er fjernet`}.`,
    listH: "Fjernede anmeldelser",
    billH: "Din faktura",
    billLine: (n, per, total) => `${n} fjernede anmeldelser × ${per} = ${total}`,
    billOnly: "Kun fjernede anmeldelser faktureres — anmeldelser, der stadig er online, koster ingenting.",
    due: "Forfalder i dag — betalingen forfalder på fjernelsesdagen.",
    cta: "Betal sikkert nu",
    close: "Tak for din tillid! Spørgsmål til fakturaen? Svar blot på denne mail.",
    signoff: "Venlig hilsen,",
  },
  no: {
    subject: (n) => `Ferdig: ${n} omtale${n === 1 ? "" : "r"} fjernet — fakturaen din`,
    preview: "Omtalene er borte. Her er bekreftelsen og fakturaen din.",
    title: "Omtaler fjernet ✓",
    greeting: (n) => (n ? `Hei ${n},` : "Hei,"),
    p1: (n, of) => of > n
      ? `gode nyheter — vi har fjernet ${n} av de ${of} omtalene du sendte inn. Som lovet betaler du bare for det som faktisk er borte.`
      : `gode nyheter — ${n === 1 ? "omtalen du sendte inn er fjernet" : `alle ${n} omtalene du sendte inn er fjernet`}.`,
    listH: "Fjernede omtaler",
    billH: "Fakturaen din",
    billLine: (n, per, total) => `${n} fjernede omtaler × ${per} = ${total}`,
    billOnly: "Kun fjernede omtaler faktureres — omtaler som fortsatt ligger ute, koster ingenting.",
    due: "Forfaller i dag — betalingen forfaller samme dag som fjerningen.",
    cta: "Betal trygt nå",
    close: "Takk for tilliten! Spørsmål om fakturaen? Bare svar på denne e-posten.",
    signoff: "Vennlig hilsen,",
  },
};

/** Texte für die PayPal-/Wise-Variante ({m} = Zahlweg, {t} = rabattierter Betrag). */
interface ViaEntry { ppCur?: string; disc: string; pp1: string; pp2: string; wise1: string; ref: string; ppNow?: string; ppBtn?: string; conf?: string }
/** Prozent je Sprache: 12,5 (Komma) bzw. 12.5 (en/ja). */
export const fmtPct = (lang: string, pct?: number) => { const v = Number(pct) > 0 ? Number(pct) : 10; const t = String(v); return ["en", "ja"].includes(lang) ? t : t.replace(".", ","); };
export const VIA: Record<string, ViaEntry> = {
  de: { ppCur: "Bitte vor dem Senden die Währung prüfen: {a} {c}. PayPal stellt manchmal automatisch auf Ihre Landeswährung um – dann bitte auf {c} ändern.", ppNow: "Senden Sie den Betrag jetzt mit einem Klick per PayPal:", ppBtn: "Jetzt mit PayPal senden", conf: "Ihre Zahlungsbestätigung erhalten Sie, sobald die Zahlung bei uns eingegangen ist.", disc: "Mit Ihrem {m}-Rabatt von {p} % zahlen Sie: {t}", pp1: "Ihren PayPal-Zahlungslink erhalten Sie in Kürze in einer separaten E-Mail.", pp2: "Wichtig: Bitte wählen Sie bei der Zahlung unbedingt „Freunde und Familie“ (nicht „Waren oder Dienstleistungen“).", wise1: "Bitte überweisen Sie {t} per Wise auf folgendes Konto:", ref: "Verwendungszweck" },
  en: { ppCur: "Please check the currency before sending: {a} {c}. PayPal sometimes switches to your local currency automatically – if so, please change it to {c}.", ppNow: "Send the amount now with one click via PayPal:", ppBtn: "Send with PayPal now", conf: "You'll receive your payment confirmation as soon as your payment has arrived.", disc: "With your {p} % {m} discount you pay: {t}", pp1: "Your PayPal payment link will follow in a separate email shortly.", pp2: "Important: when paying, please be sure to select “Friends and Family” (not “Goods and Services”).", wise1: "Please transfer {t} via Wise to the following account:", ref: "Payment reference" },
  es: { ppCur: "Antes de enviar, comprueba la moneda: {a} {c}. A veces PayPal cambia automáticamente a tu moneda local; en ese caso, cámbiala a {c}.", ppNow: "Envía ahora el importe con un clic por PayPal:", ppBtn: "Enviar ahora con PayPal", conf: "Recibirás la confirmación de pago en cuanto recibamos tu pago.", disc: "Con tu {p} % de descuento por {m} pagas: {t}", pp1: "En breve te enviaremos el enlace de pago de PayPal en un correo aparte.", pp2: "Importante: al pagar, selecciona sin falta «Amigos y familiares» (no «Bienes y servicios»).", wise1: "Transfiere {t} por Wise a la siguiente cuenta:", ref: "Concepto" },
  fr: { ppCur: "Avant d'envoyer, vérifie la devise : {a} {c}. PayPal passe parfois automatiquement à ta devise locale – dans ce cas, remets {c}.", ppNow: "Envoie maintenant le montant en un clic via PayPal :", ppBtn: "Envoyer avec PayPal", conf: "Tu recevras ta confirmation de paiement dès que ton paiement nous sera parvenu.", disc: "Avec ta remise de {p} % {m}, tu paies : {t}", pp1: "Le lien de paiement PayPal t'arrive très bientôt dans un e-mail séparé.", pp2: "Important : lors du paiement, choisis impérativement « Amis et famille » (et non « Biens et services »).", wise1: "Merci de virer {t} via Wise sur le compte suivant :", ref: "Référence" },
  it: { ppCur: "Prima di inviare controlla la valuta: {a} {c}. A volte PayPal passa automaticamente alla tua valuta locale: in quel caso cambiala in {c}.", ppNow: "Invia ora l’importo con un clic tramite PayPal:", ppBtn: "Invia ora con PayPal", conf: "Riceverai la conferma di pagamento non appena il pagamento sarà arrivato.", disc: "Con il tuo sconto del {p} % {m} paghi: {t}", pp1: "Il link di pagamento PayPal ti arriverà a breve in un'e-mail separata.", pp2: "Importante: al momento del pagamento seleziona assolutamente «Amici e familiari» (non «Beni e servizi»).", wise1: "Trasferisci {t} tramite Wise sul seguente conto:", ref: "Causale" },
  nl: { ppCur: "Controleer vóór het versturen de valuta: {a} {c}. PayPal schakelt soms automatisch over naar uw lokale valuta – wijzig die dan in {c}.", ppNow: "Stuur het bedrag nu met één klik via PayPal:", ppBtn: "Nu sturen met PayPal", conf: "U ontvangt uw betalingsbevestiging zodra uw betaling binnen is.", disc: "Met je {p} % {m}-korting betaal je: {t}", pp1: "De PayPal-betaallink volgt binnenkort in een aparte e-mail.", pp2: "Belangrijk: kies bij het betalen beslist ‘Vrienden en familie’ (niet ‘Goederen en diensten’).", wise1: "Maak {t} via Wise over naar de volgende rekening:", ref: "Betalingskenmerk" },
  pt: { ppCur: "Antes de enviar, verifica a moeda: {a} {c}. Por vezes o PayPal muda automaticamente para a tua moeda local – nesse caso, altera para {c}.", ppNow: "Envia agora o valor com um clique pelo PayPal:", ppBtn: "Enviar agora com PayPal", conf: "Recebes a confirmação de pagamento assim que o pagamento chegar.", disc: "Com o teu desconto de {p} % {m} pagas: {t}", pp1: "O link de pagamento PayPal segue em breve num e-mail separado.", pp2: "Importante: ao pagar, escolhe obrigatoriamente “Amigos e familiares” (e não “Bens e serviços”).", wise1: "Transfere {t} via Wise para a seguinte conta:", ref: "Referência" },
  ja: { ppCur: "送金前に通貨をご確認ください：{a} {c}。PayPalが自動的に現地通貨に切り替えることがあります。その場合は{c}に変更してください。", ppNow: "PayPalでワンクリックでお送りいただけます：", ppBtn: "今すぐPayPalで送る", conf: "ご入金を確認次第、お支払い確認メールをお送りします。", disc: "{m}の{p}%割引適用後のお支払額：{t}", pp1: "PayPalのお支払いリンクは、まもなく別のメールでお送りします。", pp2: "重要：お支払いの際は必ず「友達や家族」を選択してください（「商品やサービス」ではありません）。", wise1: "{t}をWiseで以下の口座へお振込みください：", ref: "振込参照番号" },
  sv: { ppCur: "Kontrollera valutan innan du skickar: {a} {c}. PayPal byter ibland automatiskt till din lokala valuta – ändra i så fall till {c}.", ppNow: "Skicka beloppet nu med ett klick via PayPal:", ppBtn: "Skicka med PayPal nu", conf: "Du får din betalningsbekräftelse så snart betalningen har kommit in.", disc: "Med din rabatt på {p} % via {m} betalar du: {t}", pp1: "PayPal-betalningslänken kommer inom kort i ett separat mejl.", pp2: "Viktigt: välj absolut ”Vänner och familj” när du betalar (inte ”Varor och tjänster”).", wise1: "För över {t} via Wise till följande konto:", ref: "Betalningsreferens" },
  da: { ppCur: "Tjek valutaen, før du sender: {a} {c}. PayPal skifter nogle gange automatisk til din lokale valuta – skift i så fald til {c}.", ppNow: "Send beløbet nu med ét klik via PayPal:", ppBtn: "Send med PayPal nu", conf: "Du får din betalingsbekræftelse, så snart betalingen er modtaget.", disc: "Med din rabat på {p} % via {m} betaler du: {t}", pp1: "PayPal-betalingslinket kommer om lidt i en separat mail.", pp2: "Vigtigt: Vælg endelig “Venner og familie”, når du betaler (ikke “Varer og tjenester”).", wise1: "Overfør {t} via Wise til følgende konto:", ref: "Betalingsreference" },
  no: { ppCur: "Sjekk valutaen før du sender: {a} {c}. PayPal bytter noen ganger automatisk til din lokale valuta – endre i så fall til {c}.", ppNow: "Send beløpet nå med ett klikk via PayPal:", ppBtn: "Send med PayPal nå", conf: "Du får betalingsbekreftelsen så snart betalingen er mottatt.", disc: "Med rabatten din på {p} % via {m} betaler du: {t}", pp1: "PayPal-betalingslenken kommer snart i en egen e-post.", pp2: "Viktig: Velg for all del «Venner og familie» når du betaler (ikke «Varer og tjenester»).", wise1: "Overfør {t} via Wise til følgende konto:", ref: "Betalingsreferanse" },
};

/** Währungs-Hinweis unter dem PayPal-Button (13.12.2026, RR-738850 / Holdin 03.12.: paypal.me-Link mit „732.13USD" →
 *  Kunde zahlte 732,13 AUD, weil PayPal auf die Landeswährung umstellte). Betrag + Währung aus dem paypal.me-Link. */
export function ppCurLine(lang: string | undefined, ppUrl: string | undefined): string | null {
  const m = String(ppUrl || "").match(/\/(\d+(?:\.\d+)?)([A-Z]{3})\/?$/);
  if (!m) return null;
  const v = VIA[lang || "en"] || VIA.en;
  return (v.ppCur || VIA.en.ppCur || "").replace("{a}", m[1]).split("{c}").join(m[2]);
}

export function subject(p: LoeschbestaetigungReviewsProps): string {
  const t = T[p.lang || "en"] || T.en;
  return t.subject((p.removedItems || []).length || (p.removedUrls || []).length || 1);
}

export default function LoeschbestaetigungReviews({ lang = "en", name = "", removedItems = [], removedUrls = [], submittedCount = 0, per = "", total = "", payUrl = "", method, payTotal = "", pct, bankLines = [], ppUrl = "", orderId = "", dashUrl, _overrides }: LoeschbestaetigungReviewsProps = {}) {
  const t = { ...(T[lang] || T.en), ...(_overrides || {}) } as Entry;
  const v = VIA[lang] || VIA.en;
  const via = (s: string) => s.replace("{m}", method === "wise" ? "Wise" : "PayPal").replace("{p}", fmtPct(lang, pct)).replace("{t}", payTotal || total);
  const list: RemovedRef[] = removedItems.length ? removedItems : removedUrls.map((u) => ({ url: u }));
  const n = list.length || 1;
  const of = Math.max(submittedCount, n);
  return (
    <EmailShell preview={t.preview} title={t.title} lang={lang}>
      <P><strong>{t.greeting((name || "").trim())}</strong></P>
      <P>{t.p1(n, of)}{orderId ? <span style={{ color: brand.muted }}> · #{orderId}</span> : null}</P>

      {/* Name des Bewerters + Direktlink je gelöschter Bewertung (08.11.2026) */}
      <BilledReviewList lang={lang} items={list} heading={list.length ? t.listH : undefined} />

      <NoteBox>
        <span style={{ color: brand.tintText, fontWeight: 700 }}>{t.billH}</span><br />
        <strong>{t.billLine(n, per, total)}</strong><br />
        {method ? <React.Fragment><strong style={{ color: brand.tintText }}>{via(v.disc)}</strong><br /></React.Fragment> : null}
        {t.billOnly}<br />
        {method === "paypal" ? null : <strong>{t.due}</strong>}
      </NoteBox>

      {method === "paypal" ? (
        ppUrl ? (
          <>
            <P>{v.ppNow}</P>
            <CtaButton variant="pay" href={ppUrl} full>{v.ppBtn}</CtaButton>
            {ppCurLine(lang, ppUrl) ? <P><strong style={{ color: "#b45309" }}>{ppCurLine(lang, ppUrl)}</strong></P> : null}
            <P><strong>{v.pp2}</strong></P>
            <P muted>{v.conf}</P>
          </>
        ) : <P>{v.pp1}<br /><strong>{v.pp2}</strong></P>
      ) : method === "wise" ? (
        <>
          <NoteBox>
            <strong>{via(v.wise1)}</strong><br />
            {bankLines.map((l, i) => <React.Fragment key={i}>{l}<br /></React.Fragment>)}
          </NoteBox>
          <P muted>{v.conf}</P>
        </>
      ) : payUrl ? <CtaButton variant="pay" href={payUrl} full>{t.cta}</CtaButton> : null}

      <DashButton lang={lang} url={dashUrl} />
      <P>{t.close}</P>
      <P>{t.signoff}<br />RapidRemove</P>
    </EmailShell>
  );
}
