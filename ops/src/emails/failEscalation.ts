/* Abbuchung fehlgeschlagen – laufende Mails während der automatischen Versuche (27.12.2026, Maximilian:
   „die Mail muss immer auf den Grund personalisiert sein … für alle Sprachen", Anlass Centro Medico Forma Sana RR-400435,
   transaction_not_allowed). Ergänzt ZahlungFehlgeschlagenReviews.tsx:
   - FIX: was der Kunde bei genau diesem Ablehnungsgrund tun soll (Aufladen hilft z. B. bei „notallowed" nicht).
   - ESC: Texte je Stufe (Versuch 2–3 freundlich, 4–5 mit Hinweis auf Wiederherstellung, 6+ „Wichtig“ – Ton immer freundlich-professionell, Nachdruck über Klarheit, nicht über Drohung). */
import type { ReasonKey } from "./declineReasons";

const FIX: Record<string, Record<ReasonKey, string>> = {
  en: {
    funds: "Please top up the card or make sure there is enough credit available – or switch to another card or PayPal.",
    limit: "Please raise the card limit in your banking app – or switch to another card or PayPal.",
    expired: "Please add your new card or PayPal.",
    wrongdata: "You have probably received a new card – please add the current card or PayPal.",
    blocked: "This card can no longer be charged – please add another card or PayPal.",
    notallowed: "Your bank doesn't allow this kind of payment with this card, so topping it up won't help. Please enable online and international payments in your banking app – or add another card or PayPal.",
    security: "Please confirm the payment with your bank (app or hotline) – or add another card or PayPal.",
    bank: "Please give your bank a quick call – or add another card or PayPal.",
  },
  de: {
    funds: "Bitte laden Sie die Karte auf bzw. sorgen Sie für ausreichend Deckung – oder hinterlegen Sie eine andere Karte oder PayPal.",
    limit: "Bitte erhöhen Sie das Kartenlimit in Ihrer Banking-App – oder hinterlegen Sie eine andere Karte oder PayPal.",
    expired: "Bitte hinterlegen Sie Ihre neue Karte oder PayPal.",
    wrongdata: "Wahrscheinlich haben Sie eine neue Karte bekommen – bitte hinterlegen Sie die aktuelle Karte oder PayPal.",
    blocked: "Diese Karte kann nicht mehr belastet werden – bitte hinterlegen Sie eine andere Karte oder PayPal.",
    notallowed: "Ihre Bank lässt diese Art von Zahlung mit dieser Karte nicht zu – Aufladen hilft hier also nicht. Bitte geben Sie Online- und Auslandszahlungen in Ihrer Banking-App frei – oder hinterlegen Sie eine andere Karte oder PayPal.",
    security: "Bitte bestätigen Sie die Zahlung bei Ihrer Bank (App oder Hotline) – oder hinterlegen Sie eine andere Karte oder PayPal.",
    bank: "Bitte rufen Sie kurz bei Ihrer Bank an – oder hinterlegen Sie eine andere Karte oder PayPal.",
  },
  es: {
    funds: "Recarga la tarjeta o asegúrate de tener saldo suficiente, o usa otra tarjeta o PayPal.",
    limit: "Aumenta el límite de la tarjeta en tu app del banco, o usa otra tarjeta o PayPal.",
    expired: "Añade tu nueva tarjeta o PayPal.",
    wrongdata: "Probablemente has recibido una tarjeta nueva: añade la tarjeta actual o PayPal.",
    blocked: "Esta tarjeta ya no se puede cargar: añade otra tarjeta o PayPal.",
    notallowed: "Tu banco no permite este tipo de pago con esta tarjeta, así que recargarla no servirá. Activa los pagos online e internacionales en tu app del banco, o añade otra tarjeta o PayPal.",
    security: "Confirma el pago con tu banco (app o teléfono), o añade otra tarjeta o PayPal.",
    bank: "Llama un momento a tu banco, o añade otra tarjeta o PayPal.",
  },
  fr: {
    funds: "Recharge la carte ou assure-toi que le solde est suffisant – ou utilise une autre carte ou PayPal.",
    limit: "Augmente le plafond de la carte dans ton appli bancaire – ou utilise une autre carte ou PayPal.",
    expired: "Ajoute ta nouvelle carte ou PayPal.",
    wrongdata: "Tu as sans doute reçu une nouvelle carte – ajoute la carte actuelle ou PayPal.",
    blocked: "Cette carte ne peut plus être débitée – ajoute une autre carte ou PayPal.",
    notallowed: "Ta banque n'autorise pas ce type de paiement avec cette carte, la recharger n'y changera donc rien. Active les paiements en ligne et internationaux dans ton appli bancaire – ou ajoute une autre carte ou PayPal.",
    security: "Confirme le paiement auprès de ta banque (appli ou téléphone) – ou ajoute une autre carte ou PayPal.",
    bank: "Appelle rapidement ta banque – ou ajoute une autre carte ou PayPal.",
  },
  it: {
    funds: "Ricarica la carta o assicurati che ci sia credito sufficiente, oppure usa un'altra carta o PayPal.",
    limit: "Aumenta il limite della carta nell'app della tua banca, oppure usa un'altra carta o PayPal.",
    expired: "Aggiungi la tua nuova carta o PayPal.",
    wrongdata: "Probabilmente hai ricevuto una nuova carta: aggiungi la carta attuale o PayPal.",
    blocked: "Questa carta non può più essere addebitata: aggiungi un'altra carta o PayPal.",
    notallowed: "La tua banca non consente questo tipo di pagamento con questa carta, quindi ricaricarla non serve. Abilita i pagamenti online e internazionali nell'app della tua banca, oppure aggiungi un'altra carta o PayPal.",
    security: "Conferma il pagamento con la tua banca (app o numero verde), oppure aggiungi un'altra carta o PayPal.",
    bank: "Fai una breve telefonata alla tua banca, oppure aggiungi un'altra carta o PayPal.",
  },
  nl: {
    funds: "Waardeer de kaart op of zorg voor voldoende saldo – of kies een andere kaart of PayPal.",
    limit: "Verhoog de kaartlimiet in uw bank-app – of kies een andere kaart of PayPal.",
    expired: "Voeg uw nieuwe kaart of PayPal toe.",
    wrongdata: "U hebt waarschijnlijk een nieuwe kaart gekregen – voeg de huidige kaart of PayPal toe.",
    blocked: "Deze kaart kan niet meer worden belast – voeg een andere kaart of PayPal toe.",
    notallowed: "Uw bank staat dit soort betaling met deze kaart niet toe, dus opwaarderen helpt niet. Zet online en internationale betalingen aan in uw bank-app – of voeg een andere kaart of PayPal toe.",
    security: "Bevestig de betaling bij uw bank (app of telefoon) – of voeg een andere kaart of PayPal toe.",
    bank: "Bel even met uw bank – of voeg een andere kaart of PayPal toe.",
  },
  pt: {
    funds: "Carrega o cartão ou garante que há saldo suficiente – ou usa outro cartão ou PayPal.",
    limit: "Aumenta o limite do cartão na app do teu banco – ou usa outro cartão ou PayPal.",
    expired: "Adiciona o teu novo cartão ou PayPal.",
    wrongdata: "Provavelmente recebeste um cartão novo – adiciona o cartão atual ou PayPal.",
    blocked: "Este cartão já não pode ser cobrado – adiciona outro cartão ou PayPal.",
    notallowed: "O teu banco não permite este tipo de pagamento com este cartão, por isso carregá-lo não resolve. Ativa os pagamentos online e internacionais na app do teu banco – ou adiciona outro cartão ou PayPal.",
    security: "Confirma o pagamento junto do teu banco (app ou linha de apoio) – ou adiciona outro cartão ou PayPal.",
    bank: "Liga rapidamente para o teu banco – ou adiciona outro cartão ou PayPal.",
  },
  ja: {
    funds: "カードへの入金・利用可能枠の確保をお願いいたします。または別のカードやPayPalをご登録ください。",
    limit: "銀行アプリでカードの利用限度額を引き上げてください。または別のカードやPayPalをご登録ください。",
    expired: "新しいカードまたはPayPalをご登録ください。",
    wrongdata: "カードが再発行された可能性があります。現在のカードまたはPayPalをご登録ください。",
    blocked: "このカードはご利用いただけません。別のカードまたはPayPalをご登録ください。",
    notallowed: "このカードではこの種類の決済が銀行により許可されていないため、入金しても解決しません。銀行アプリでオンライン決済・海外決済を有効にするか、別のカードまたはPayPalをご登録ください。",
    security: "銀行（アプリまたは電話）でお支払いを承認してください。または別のカードやPayPalをご登録ください。",
    bank: "お手数ですがカード会社にご確認いただくか、別のカードまたはPayPalをご登録ください。",
  },
  sv: {
    funds: "Fyll på kortet eller se till att det finns tillräckligt med täckning – eller lägg till ett annat kort eller PayPal.",
    limit: "Höj kortgränsen i din bankapp – eller lägg till ett annat kort eller PayPal.",
    expired: "Lägg till ditt nya kort eller PayPal.",
    wrongdata: "Du har troligen fått ett nytt kort – lägg till det aktuella kortet eller PayPal.",
    blocked: "Det här kortet kan inte längre debiteras – lägg till ett annat kort eller PayPal.",
    notallowed: "Din bank tillåter inte den här typen av betalning med kortet, så det hjälper inte att fylla på det. Aktivera online- och utlandsbetalningar i din bankapp – eller lägg till ett annat kort eller PayPal.",
    security: "Godkänn betalningen hos din bank (app eller telefon) – eller lägg till ett annat kort eller PayPal.",
    bank: "Ring din bank en snabb sväng – eller lägg till ett annat kort eller PayPal.",
  },
  da: {
    funds: "Indsæt penge på kortet eller sørg for nok dækning – eller tilføj et andet kort eller PayPal.",
    limit: "Hæv kortets grænse i din bankapp – eller tilføj et andet kort eller PayPal.",
    expired: "Tilføj dit nye kort eller PayPal.",
    wrongdata: "Du har sandsynligvis fået et nyt kort – tilføj det aktuelle kort eller PayPal.",
    blocked: "Dette kort kan ikke længere trækkes på – tilføj et andet kort eller PayPal.",
    notallowed: "Din bank tillader ikke denne type betaling med kortet, så det hjælper ikke at indsætte penge. Slå online- og udlandsbetalinger til i din bankapp – eller tilføj et andet kort eller PayPal.",
    security: "Godkend betalingen hos din bank (app eller telefon) – eller tilføj et andet kort eller PayPal.",
    bank: "Ring kort til din bank – eller tilføj et andet kort eller PayPal.",
  },
  no: {
    funds: "Fyll på kortet eller sørg for nok dekning – eller legg til et annet kort eller PayPal.",
    limit: "Øk kortgrensen i bankappen din – eller legg til et annet kort eller PayPal.",
    expired: "Legg til det nye kortet ditt eller PayPal.",
    wrongdata: "Du har sannsynligvis fått nytt kort – legg til det gjeldende kortet eller PayPal.",
    blocked: "Dette kortet kan ikke lenger belastes – legg til et annet kort eller PayPal.",
    notallowed: "Banken din tillater ikke denne typen betaling med kortet, så det hjelper ikke å fylle på. Slå på nett- og utenlandsbetalinger i bankappen – eller legg til et annet kort eller PayPal.",
    security: "Godkjenn betalingen hos banken din (app eller telefon) – eller legg til et annet kort eller PayPal.",
    bank: "Ring banken din en kort tur – eller legg til et annet kort eller PayPal.",
  },
};

export const fixText = (lang: string | undefined | null, key: ReasonKey) => (FIX[String(lang || "en").slice(0, 2)] || FIX.en)[key] || FIX.en.bank;

export type EscStage = "retry" | "warn" | "final";
export const escStageOf = (step: number): EscStage | null => (step <= 1 ? null : step <= 3 ? "retry" : step <= 5 ? "warn" : "final");

interface E {
  subj: Record<EscStage, string>; title: Record<EscStage, string>;
  again: (n: number) => string;      // nach einem echten neuen Versuch
  still: string;                     // harte Ablehnung: nur Erinnerung, kein neuer Versuch
  fixH: string;                      // Überschrift „So lösen Sie das"
  next: (d: string) => string; last: (d: string) => string; none: string;
  warnR: string; warnP: string;      // Wiederherstellung (Bewertungen / Profil)
}

const ESC: Record<string, E> = {
  en: {
    subj: { retry: "Your payment didn't go through again – a quick update is needed", warn: "Reminder: your payment is still open", final: "Important: your payment is still open" },
    title: { retry: "Payment not successful", warn: "Payment still open", final: "Important: payment still open" },
    again: (n) => `Unfortunately, our attempt today (attempt ${n}) didn't go through either.`,
    still: "The payment is still open – unfortunately it can't go through with this card.",
    fixH: "How to sort it out:", next: (d) => `We'll try again automatically on ${d}.`, last: (d) => `Our last automatic attempt will be on ${d}.`, none: "We won't try this card again automatically.",
    warnR: "Please note: if the payment isn't made, the removed reviews may be restored.", warnP: "Please note: if the payment isn't made, your Google Business Profile may be restored and appear on Google again.",
  },
  de: {
    subj: { retry: "Ihre Zahlung ist leider erneut nicht durchgegangen – kurze Aktualisierung nötig", warn: "Erinnerung: Ihre Zahlung ist noch offen", final: "Wichtig: Ihre Zahlung ist noch offen" },
    title: { retry: "Zahlung nicht durchgegangen", warn: "Zahlung noch offen", final: "Wichtig: Zahlung noch offen" },
    again: (n) => `Leider hat auch unser heutiger Versuch (${n}. Versuch) nicht geklappt.`,
    still: "Die Zahlung ist weiterhin offen – mit dieser Karte kann sie leider nicht durchgehen.",
    fixH: "So lässt sich das lösen:", next: (d) => `Wir versuchen es am ${d} automatisch erneut.`, last: (d) => `Unser letzter automatischer Versuch ist am ${d}.`, none: "Mit dieser Karte versuchen wir es nicht mehr automatisch.",
    warnR: "Bitte beachten Sie: Bleibt die Zahlung aus, können die gelöschten Bewertungen wiederhergestellt werden.", warnP: "Bitte beachten Sie: Bleibt die Zahlung aus, kann Ihr Google-Unternehmensprofil wiederhergestellt werden und wieder bei Google erscheinen.",
  },
  es: {
    subj: { retry: "Tu pago no se ha podido realizar de nuevo – solo hace falta una actualización", warn: "Recordatorio: tu pago sigue pendiente", final: "Importante: tu pago sigue pendiente" },
    title: { retry: "Pago no realizado", warn: "Pago pendiente", final: "Importante: pago pendiente" },
    again: (n) => `Por desgracia, nuestro intento de hoy (intento ${n}) tampoco ha funcionado.`,
    still: "El pago sigue pendiente: por desgracia, con esta tarjeta no se puede realizar.",
    fixH: "Cómo solucionarlo:", next: (d) => `Lo volveremos a intentar automáticamente el ${d}.`, last: (d) => `Nuestro último intento automático será el ${d}.`, none: "No volveremos a intentarlo automáticamente con esta tarjeta.",
    warnR: "Ten en cuenta que, si no se realiza el pago, las reseñas eliminadas pueden restaurarse.", warnP: "Ten en cuenta que, si no se realiza el pago, tu perfil de Google Business puede restaurarse y volver a aparecer en Google.",
  },
  fr: {
    subj: { retry: "Ton paiement n'est à nouveau pas passé – une petite mise à jour suffit", warn: "Rappel : ton paiement est toujours en attente", final: "Important : ton paiement est toujours en attente" },
    title: { retry: "Paiement non abouti", warn: "Paiement en attente", final: "Important : paiement en attente" },
    again: (n) => `Malheureusement, notre tentative d'aujourd'hui (tentative ${n}) n'a pas fonctionné non plus.`,
    still: "Le paiement est toujours en attente – avec cette carte, il ne peut malheureusement pas passer.",
    fixH: "Comment régler ça :", next: (d) => `Nous réessaierons automatiquement le ${d}.`, last: (d) => `Notre dernière tentative automatique aura lieu le ${d}.`, none: "Nous ne réessaierons plus automatiquement avec cette carte.",
    warnR: "À noter : sans paiement, les avis supprimés peuvent être rétablis.", warnP: "À noter : sans paiement, ton profil Google Business peut être rétabli et réapparaître sur Google.",
  },
  it: {
    subj: { retry: "Il pagamento non è andato a buon fine di nuovo – basta un rapido aggiornamento", warn: "Promemoria: il tuo pagamento è ancora in sospeso", final: "Importante: il tuo pagamento è ancora in sospeso" },
    title: { retry: "Pagamento non riuscito", warn: "Pagamento in sospeso", final: "Importante: pagamento in sospeso" },
    again: (n) => `Purtroppo anche il tentativo di oggi (tentativo ${n}) non è andato a buon fine.`,
    still: "Il pagamento è ancora in sospeso: purtroppo con questa carta non può andare a buon fine.",
    fixH: "Come risolvere:", next: (d) => `Riproveremo automaticamente il ${d}.`, last: (d) => `Il nostro ultimo tentativo automatico sarà il ${d}.`, none: "Non riproveremo più automaticamente con questa carta.",
    warnR: "Tieni presente che, se il pagamento non viene effettuato, le recensioni rimosse potrebbero essere ripristinate.", warnP: "Tieni presente che, se il pagamento non viene effettuato, il tuo profilo Google Business potrebbe essere ripristinato e ricomparire su Google.",
  },
  nl: {
    subj: { retry: "Uw betaling is opnieuw niet gelukt – een korte update is nodig", warn: "Herinnering: uw betaling staat nog open", final: "Belangrijk: uw betaling staat nog open" },
    title: { retry: "Betaling niet gelukt", warn: "Betaling staat open", final: "Belangrijk: betaling staat open" },
    again: (n) => `Helaas is ook onze poging van vandaag (poging ${n}) niet gelukt.`,
    still: "De betaling staat nog open – met deze kaart kan ze helaas niet worden voltooid.",
    fixH: "Zo lost u het op:", next: (d) => `We proberen het op ${d} automatisch opnieuw.`, last: (d) => `Onze laatste automatische poging is op ${d}.`, none: "Met deze kaart proberen we het niet meer automatisch.",
    warnR: "Let op: blijft de betaling uit, dan kunnen de verwijderde reviews worden hersteld.", warnP: "Let op: blijft de betaling uit, dan kan uw Google Bedrijfsprofiel worden hersteld en weer op Google verschijnen.",
  },
  pt: {
    subj: { retry: "O teu pagamento voltou a não passar – basta uma atualização rápida", warn: "Lembrete: o teu pagamento continua pendente", final: "Importante: o teu pagamento continua pendente" },
    title: { retry: "Pagamento não concluído", warn: "Pagamento pendente", final: "Importante: pagamento pendente" },
    again: (n) => `Infelizmente, a nossa tentativa de hoje (tentativa ${n}) também não resultou.`,
    still: "O pagamento continua pendente – com este cartão, infelizmente, não pode ser concluído.",
    fixH: "Como resolver:", next: (d) => `Vamos tentar de novo automaticamente a ${d}.`, last: (d) => `A nossa última tentativa automática será a ${d}.`, none: "Não voltaremos a tentar automaticamente com este cartão.",
    warnR: "Nota: se o pagamento não for feito, as avaliações removidas podem ser repostas.", warnP: "Nota: se o pagamento não for feito, o teu Perfil da Empresa no Google pode ser reposto e voltar a aparecer no Google.",
  },
  ja: {
    subj: { retry: "お支払いが再度完了しませんでした – お支払い方法の更新をお願いいたします", warn: "リマインド：お支払いが未完了です", final: "重要：お支払いが未完了です" },
    title: { retry: "お支払いが完了しませんでした", warn: "お支払いが未完了です", final: "重要：お支払いが未完了です" },
    again: (n) => `恐れ入りますが、本日の請求（${n}回目）も完了しませんでした。`,
    still: "お支払いは未完了のままです。恐れ入りますが、このカードではお支払いが完了しません。",
    fixH: "解決方法：", next: (d) => `${d}に自動で再請求いたします。`, last: (d) => `最後の自動請求は${d}です。`, none: "このカードへの自動再請求は行いません。",
    warnR: "ご注意：お支払いがない場合、削除された口コミが復元される可能性があります。", warnP: "ご注意：お支払いがない場合、Googleビジネスプロフィールが復元され、再びGoogleに表示される可能性があります。",
  },
  sv: {
    subj: { retry: "Din betalning gick tyvärr inte igenom igen – en snabb uppdatering behövs", warn: "Påminnelse: din betalning är fortfarande öppen", final: "Viktigt: din betalning är fortfarande öppen" },
    title: { retry: "Betalningen gick inte igenom", warn: "Betalningen är öppen", final: "Viktigt: betalningen är öppen" },
    again: (n) => `Tyvärr gick inte heller dagens försök (försök ${n}) igenom.`,
    still: "Betalningen är fortfarande öppen – med det här kortet kan den tyvärr inte gå igenom.",
    fixH: "Så löser du det:", next: (d) => `Vi försöker automatiskt igen den ${d}.`, last: (d) => `Vårt sista automatiska försök sker den ${d}.`, none: "Vi försöker inte längre automatiskt med det här kortet.",
    warnR: "Observera: om betalningen uteblir kan de borttagna omdömena återställas.", warnP: "Observera: om betalningen uteblir kan din Google-företagsprofil återställas och synas på Google igen.",
  },
  da: {
    subj: { retry: "Din betaling gik desværre ikke igennem igen – en hurtig opdatering er nødvendig", warn: "Påmindelse: din betaling er stadig åben", final: "Vigtigt: din betaling er stadig åben" },
    title: { retry: "Betalingen gik ikke igennem", warn: "Betalingen er åben", final: "Vigtigt: betalingen er åben" },
    again: (n) => `Desværre gik heller ikke dagens forsøg (forsøg ${n}) igennem.`,
    still: "Betalingen er stadig åben – med dette kort kan den desværre ikke gå igennem.",
    fixH: "Sådan løser du det:", next: (d) => `Vi prøver automatisk igen den ${d}.`, last: (d) => `Vores sidste automatiske forsøg er den ${d}.`, none: "Vi prøver ikke længere automatisk med dette kort.",
    warnR: "Bemærk: hvis betalingen udebliver, kan de fjernede anmeldelser blive gendannet.", warnP: "Bemærk: hvis betalingen udebliver, kan din Google Virksomhedsprofil blive gendannet og vises på Google igen.",
  },
  no: {
    subj: { retry: "Betalingen din gikk dessverre ikke gjennom igjen – en rask oppdatering trengs", warn: "Påminnelse: betalingen din er fortsatt åpen", final: "Viktig: betalingen din er fortsatt åpen" },
    title: { retry: "Betalingen gikk ikke gjennom", warn: "Betalingen er åpen", final: "Viktig: betalingen er åpen" },
    again: (n) => `Dessverre gikk heller ikke dagens forsøk (forsøk ${n}) gjennom.`,
    still: "Betalingen er fortsatt åpen – med dette kortet kan den dessverre ikke gå gjennom.",
    fixH: "Slik løser du det:", next: (d) => `Vi prøver automatisk igjen ${d}.`, last: (d) => `Vårt siste automatiske forsøk er ${d}.`, none: "Vi prøver ikke lenger automatisk med dette kortet.",
    warnR: "Merk: uteblir betalingen, kan de fjernede omtalene bli gjenopprettet.", warnP: "Merk: uteblir betalingen, kan Google-bedriftsprofilen din bli gjenopprettet og vises på Google igjen.",
  },
};

export const escOf = (lang: string | undefined | null): E => ESC[String(lang || "en").slice(0, 2)] || ESC.en;

const LOC: Record<string, string> = { en: "en-GB", de: "de-AT", es: "es-ES", fr: "fr-FR", it: "it-IT", nl: "nl-NL", pt: "pt-PT", ja: "ja-JP", sv: "sv-SE", da: "da-DK", no: "nb-NO" };
/** Datum für den nächsten Versuch – nur Tag + Monat (Uhrzeit wäre je nach Zeitzone des Kunden irreführend). */
export const fmtDay = (lang: string | undefined | null, d: Date) => { const l = String(lang || "en").slice(0, 2); try { return d.toLocaleDateString(LOC[l] || "en-GB", { day: "numeric", month: "long" }); } catch { return d.toISOString().slice(0, 10); } };
