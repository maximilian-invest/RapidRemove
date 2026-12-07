/* Texte der Kunden-App (/my-reviews). Englisch = Quelle; weitere Sprachen in dash-i18n-langs.js.
   Platzhalter: {n}, {name}, {amount}, {price}, {date}, {r}, {id}. Mengenabhängige Texte als
   { one, other } (Auswahl über Intl.PluralRules der Sprache, fehlende Form → other). */
import LANGS from "./dash-i18n-langs";
import APP from "./dash-i18n-app";
import CHAT from "./dash-i18n-chat";
import PROFILE from "./dash-i18n-profile";
import START from "./dash-i18n-start";
import RIGHTS from "./dash-i18n-rights";
import PROFFLOW from "./dash-i18n-profflow";
import BULK from "./dash-i18n-bulk";
import GBP from "./dash-i18n-gbp";

export const EN = {
  // Zeit
  now: "Now", minAgo: "{n} min ago", hAgo: "{n} h ago", yesterday: "Yesterday", today: "Today",
  durM: "{n} min", durH: "{n} h", durD: "{n} d",
  // Status (intern → Kunde) + Erklärung
  st_new: "Being checked", st_working: "In progress", st_removed: "Removed", st_notpossible: "Not removable",
  st_software: "Needs your decision", st_sw_accepted: "Specialist removal running", st_sw_declined: "Declined", st_cancelled: "Cancelled",
  st_swpay: "Confirmed – add a payment method", why_swpay: "Software removal works for this review. Add a payment method and we start right away – it's only charged once the review is removed.", fPre: "Good news: software removal works for your review. As agreed when you ordered, we start as soon as a payment method is saved – it's only charged once the review is really removed.",
  swOkK: "Software removal confirmed", swOkH: "Add a payment method within 5 hours to secure your spot", swOkP: "Our partner has confirmed that software removal works for your review. Your spot is reserved – add a payment method and we start right away. You're only charged once the review is removed.", swLeft: "Time left", swOver: "Time's up – your spot can be given away at any time. Right now it's still free: the sooner you add a payment method, the better.",
  apT: "Pay automatically", apS: "Save a payment method once – after each removal we charge it automatically. No invoices, no pauses.", apBtn: "Save payment method", apOnT: "Paying automatically", apOnS: "{pm} · charged after each removal", apRm: "Remove", apRmQ: "Tap again to remove", apChange: "Change", apSaved: "Payment method saved – you now pay automatically", apSavedPaid: "Payment method saved – {amount} charged", apGone: "Payment method removed", apFail: "The last automatic charge failed – please pay manually or save another method.", apCancel: "No payment method saved", apNoFunds: "Your payment method doesn't currently cover the order value of {amount} – nothing was charged. Please save a different card or PayPal.", apPrepaid: "We can't accept prepaid cards – please save a regular credit or debit card, or PayPal.", apTest: "Test mode", apAuto: "automatic", apInv: "Invoice",
  st_paygate: "Waiting for payment method", why_paygate: "We start as soon as you've added a payment method – you're only charged when a review is removed.", pgK: "Last step", pgH: "Add a payment method – then we start", pgP: "You're only charged when a review has actually been removed. Until then you pay nothing.", pgF1: "{zero} now – no prepayment", pgF2: "Charged only per removed review", pgPprof: "You're only charged once the profile has actually been removed. Until then you pay nothing.", pgF2prof: "Charged only once the profile is removed", suH: "Setting up your dashboard", su1: "Taking over your order…", su2: "Linking your reviews…", su3: "Almost ready…", bRcHint: "Reverse charge (no VAT on the invoice) only with a valid VAT ID. Without one, the price includes 20 % Austrian VAT.", bRcOk: "Reverse charge – your invoices are issued without VAT", arBtn: "Remove another review", arH: "Which review should we remove too?", arP: "Pick reviews from your Google profile. You only pay if one is actually removed.", arDone: "Added – we're on it", arIn: "Already in your order", arNone: "No other 1–3-star reviews found on your profile.", arAdd1: "Add 1 review", arAddN: "Add {n} reviews", arMax: "max. {amount} · only if removed", arErr: "Couldn't load your reviews – please try again later.", pgHadd: "Add a payment method – then we start your new review", pgF2p: "Charged only per removed review: {price}", pgF3: "Invoice sent automatically – change or remove anytime", pgSafe: "Secured by Stripe – we never see your card details.", covFailT: "Your card {card} was declined during the check for {amount} – nothing was charged.", covFailR: "Reason: {reason}", covFailDo: "Please add a different card or PayPal – or ask your bank to allow the payment and try the same card again.", pgHold: "To verify your card, we briefly reserve the order amount and release it right away. Your bank may show it as “pending” for a short time – nothing is charged.", pgAlert: "Add a payment method", pgAlertS: "Only charged when a review is removed – then we start right away.", pgLater: "Later", pgLaterH: "We only start once this is done", pgLaterP: "Until a payment method is added, we don't work on your reviews. And you have zero risk: you're only charged when a review has actually been removed – before that you pay nothing.", pgLaterPprof: "Until a payment method is added, we don't work on your order. And you have zero risk: you're only charged once the profile has actually been removed – before that you pay nothing.", pgLaterGo: "Add payment method now", pgLaterOk: "Later anyway", apStarted: "Payment method saved – your order starts now",
  dfK: "Approve", dfH: "Start now – pay only on success", dfP: "We start right away. {pm} is only charged when the review is really removed – if it doesn't work, you pay nothing.", dfTot: "Charged on success", dfBtn: "Approve & start", dfDoneH: "Approved – our specialist is on it", dfDoneP: "{amount} will only be charged once the review is removed.", swPmK: "Software removal confirmed", swPmH: "Add a payment method – then we start", swPmP: "Software removal works for your review. Save a payment method once and we start right away. It's only charged when the review is really removed – if it doesn't work, you pay nothing.", swPmBtn: "Add payment method & start", contApprove: "Approve",
  apLocked: "You can remove it once your orders are completed – changing works anytime.", apFailT: "Payment failed", apFailS: "Update your payment method – we continue right after.",
  billT: "Payment & billing", billSub: "Payment method, invoice details", pmH: "Payment method", pmNone: "No payment method saved", invH: "Invoice details", invSub: "Shown on all future invoices.", fCompany: "Company", fName: "Name", fStreet: "Street & number", fZip: "Postcode", fCity: "City", fCountry: "Country", fVat: "VAT ID (optional)", bSave: "Save", bSaved: "Saved", bNeedName: "Please enter a company or name", ceCardT: "Payment method saved", ceCardS: "Your order starts now – you're only charged on success.", ceCardS2: "From now on you pay automatically – only on success.", ceGo: "Let's go",
  apSoon: "Charged automatically to {pm} in a few minutes", apAutoChip: "Auto",
  bErrIncomplete: "Please enter street, postcode and city", bErrZip: "The postcode doesn't match the selected country", bErrCountry: "This address isn't in the selected country", bErrAddr: "We couldn't find this address – please check street, postcode and city", bErrVat: "This VAT ID isn't valid – please check it", bErrVatCountry: "The VAT ID doesn't match the country (country code)", bErrVatFormat: "The VAT ID format is wrong", bVatOk: "VAT ID verified ✓", bVatUnchecked: "VAT ID saved – the registry check isn't available right now", bAddrOk: "Address verified ✓", bChecking: "Checking…", apProg: "Payment in progress",
  orderLogin: "Thanks for your order! You already have an account. Tap the login link in the email we just sent you – or log in here with your password (it’s in your first order confirmation; otherwise use “Forgot password?”).",
  holdT: "Interim payment needed", holdS: "We've paused your remaining {n} reviews – they continue as soon as the open amount is paid.",
  pgThenV: "Step 1 of 2 – then we start right away. Reviews with 4–5 stars need a quick proof afterwards.", pgK2: "Step 1 of 2", vK2: "Step 2 of 2", vAlertP: {"one": "Only for 1 review with 4–5 stars – the others are already running.", "other": "Only for {n} reviews with 4–5 stars – the others are already running."}, vFor: {"one": "Needed only for this review:", "other": "Needed only for these {n} reviews:"}, vRun: {"one": "Your other review is already running – nothing needed for it.", "other": "Your other {n} reviews are already running – nothing needed for them."}, 
  vK: "Owner verification", vH: "Please confirm that {biz} is your business", vP: "You ordered the removal of reviews with 4 or 5 stars. So that nobody can have a competitor’s good reviews removed, we need a short proof once. As soon as it’s confirmed, your order starts.", vDocs: "For example:", vD1: "Trade licence or business register extract", vD2: "Tax/VAT document, or an invoice or letter addressed to the business", vD3: "Screenshot from Google Business Profile Manager (owner view)", vSafe: "Only used for this check and treated confidentially.", vUp: "Upload proof", vChk: "Checking …", vChkP: "This usually takes 10–30 seconds.", vOkH: "Confirmed – your order starts now", vOkP: "Thanks! We’re starting the removal right away.", vNoH: "That didn’t match, unfortunately", vNoP: "Please upload another document that shows the business name.", vAgain: "Upload a different proof", vManH: "Thanks – we’ll check it ourselves", vManP: "We’ll get back to you shortly. Your order starts as soon as the proof is confirmed.", vAlert: "Owner verification needed", vAlertS: "Please confirm the business is yours – then we start.", vBig: "File too large (max. 10 MB)", vType: "Please choose a photo or PDF", vMany: "Too many attempts – please contact us.", st_verify: "Waiting for verification", why_verify: "We start once you’ve confirmed that the business is yours.",
  why_new: "We’re checking whether this review can be removed.",
  why_working: "We’re working on the removal right now.",
  why_removed: "This review is gone from Google.",
  why_notpossible: "This review can’t be removed. You won’t be charged.",
  why_software: "This one needs our specialist partner.",
  why_sw_accepted: "Commissioned – our specialist partner is on it.",
  why_sw_declined: "You declined. Nothing to pay.",
  why_cancelled: "This review was cancelled.",
  paidSuffix: "Paid", toPaySuffix: "{amount} to pay",
  // Login
  loginTitle: "Your reviews", loginSub: "Log in with the email and password from your order confirmation.",
  newPwTitle: "New password", newPwSub: "Enter your email and we’ll send you a new password.",
  email: "Email", password: "Password", login: "Log in", sendNewPw: "Send new password", backToLogin: "Back to log in", forgot: "Forgot password?",
  magicExpired: "This login link has expired – please log in, or tap “Forgot password?”.",
  resetSent: "If there’s an account for this email, we’ve just sent you a link to set a new password.", firstTime: "First time here? Tap “Forgot password?” – we’ll email you a link to set your password.", setPwTitle: "Set a new password", setPwSub: "Choose a new password with at least 8 characters.", newPassword: "New password", savePw: "Save password", pwTooShort: "Please use at least 8 characters.", resetInvalid: "This link is invalid or has expired. Please request a new one.", pwSaved: "Password saved – you’re logged in", changePw: "Change password", changePwSub: "We’ll email you a secure link", linkSent: "Link sent – please check your inbox", statusChanged: "Status changed", statusChangedSub: { one: "{n} review has a new status", other: "{n} reviews have a new status" }, gotIt: "Got it", showPw: "Show password", hidePw: "Hide password",
  tooMany: "Too many attempts – please wait a few minutes.", genericErr: "Something went wrong – please try again.", wrongLogin: "Email or password is wrong.",
  // Meldungen
  tPaymentSw: "Confirmed – our specialist is on it", tPaid: "Paid – thank you",
  loadErr: "Couldn’t load your reviews. Please try again in a moment.", tryAgain: "Try again",
  payUnavailable: "Payment isn’t available right now – please contact us.", nothingToPay: "Nothing to pay here anymore.", checkoutOpened: "Checkout opened in a new tab",
  // Home
  hi: "Hi {name}", hiNoName: "Hi",
  removedSoFar: { one: "{r} of {n} review removed so far", other: "{r} of {n} reviews removed so far" },
  problemOrders: { one: "Problem with {n} order", other: "Problem with {n} orders" },
  needDecision: { one: "{n} review needs your decision", other: "{n} reviews need your decision" },
  yourOrders: "Your orders", seeAll: "See all", actionNeeded: "Action needed", inProgressN: "{n} in progress", noOrders: "No orders yet.",
  activity: "Activity", activityEmpty: "Updates show up here.",
  act_decision: "Decision needed", act_working: "Working on it", act_specialist: "Specialist on it", act_removed: "Review removed",
  googleReview: "Google review", orderN: "Order {id}",
  // To-pay-Karte
  toPay: "To pay",
  removedEach: { one: "{n} review removed · {price} each", other: "{n} reviews removed · {price} each" },
  removedCount: { one: "{n} review removed", other: "{n} reviews removed" },
  remaining: { one: "Remaining {n} review", other: "Remaining {n} reviews" },
  pay: "Pay", payNow: "Pay now", allPaid: "All paid", due: "{amount} due",
  remainingInProgress: { one: "Remaining {n} review in progress", other: "Remaining {n} reviews in progress" },
  nothingOpen: "Nothing open right now",
  prepayTitle: { one: "Software removal · {n} review without text", other: "Software removal · {n} reviews without text" },
  prepaySub: "Charged only once removed · if it doesn't work, you pay nothing", payAmount: "Pay {amount}",
  // Orders
  orders: "Orders", f_all: "All", f_open: "Active", f_done: "Completed", noOrdersHere: "No orders here.", allDone: "No active orders – everything's done.", doneN: "Completed orders ({n})",
  // Payments
  payments: "Payments", history: "History", h_software: "Specialist removal", h_deposit: "Software removal", h_invoice: "Removal",
  hReviews: { one: "{n} review", other: "{n} reviews" }, noPayments: "No payments yet.",
  // Account
  account: "Account", pkLogin: "{name} login", pkOn: "On for this device", pkOff: "Log in without a password",
  pkIsOn: "{name} login is on", pkAlready: "{name} login is already on",
  help: "Help & contact", helpSub: "We usually reply within a few hours", invoices: "Invoices", invoicesSub: "Sent by email after each payment",
  privacy: "Privacy", logout: "Log out",
  // Auftrag
  ordered: "Ordered {date}", removedOf: "{r} of {n} removed", stillInProgress: "{n} still in progress", cancelled: "Cancelled", completed: "Completed",
  needYou: { one: "{n} review needs you", other: "{n} reviews need you" }, tapToSee: "Tap to see what’s going on",
  reviews: "Reviews", noText: "No review text", close: "Close", showProblem: "Show problem", openGoogle: "Open on Google",
  // Spezialisten-Flow
  f0k: "What happened",
  f0h: { one: "Google is protecting {n} of your reviews", other: "Google is protecting {n} of your reviews" },
  f0p1: "Google usually doesn’t remove older reviews from the USA or star-only ratings without text by hand. For older reviews from other countries we first file legal notices, which removes over 90 % of them. The ones that remain, like these, can only be removed with special software.",
  f0p2: "There’s still a way – and you decide if you want it.",
  f1k: "Your options",
  f1h: { one: "A specialist can still remove it", other: "A specialist can still remove them" },
  f1p: "For cases like this we work with a vetted external partner who specialises in hard-to-remove reviews and uses dedicated tools we don’t run ourselves.",
  feat1t: "Vetted specialist", feat1s: "A partner we’ve worked with on many cases – we stay your contact throughout.",
  feat2t: "Transparent price", feat2s: "The price mainly covers the specialist's work. It's only charged once the review is actually removed.",
  feat3t: "Very high success rate", feat3s: "And if a review can't be removed, you pay nothing.",
  feat4t: "Usually within 1–3 days", feat4s: "Our fastest removal method.",
  optSw: "Specialist removal", optSwSub: "per review · only if removed · invoice included",
  optNo: "No thanks", optNoSub: "The review stays online – no cost, no obligation",
  f2k: "Choose", f2h: "Which ones should we remove?", f2p: "You decide per review. Tap to deselect any you’d rather leave.",
  total: "Total", cont: "Continue", contPay: "Continue", declineAll: "Decline all · {amount}",
  f3k: "Payment method", f3h: "Add a payment method – {amount} is only charged on success",
  f3p: { one: "{n} specialist removal", other: "{n} specialist removals" }, declinedN: "{n} declined",
  card: "Card", totalToday: "Charged on success",
  secure: "Secure payment · Charged only on success · Invoice by email", payBtn: "Pay {amount}",
  f4hDeclined: "Done – nothing to pay", f4hPaid: "You’re all set", f4hWait: "Almost done",
  f4pDeclined: "The reviews stay online and you won’t be charged.",
  f4pPaid: { one: "Our specialist is now working on {n} review. It's only charged once it's removed – you'll see every update in Activity.", other: "Our specialist is now working on {n} reviews. Each one is only charged once it's removed – you'll see every update in Activity." },
  f4pWait: "Finish adding your payment method in the new tab. This page updates by itself once it's saved.",
  openAgain: "Open payment again", done: "Done",
  // Tabs
  tabHome: "Home", tabOrders: "Orders", tabPay: "Payments", tabAcc: "Account",
  // Face ID / Passkey (Name des Geräts wird als {name} eingesetzt: „Face ID", „Touch ID" oder nameFingerprint/namePasskey)
  nameFingerprint: "fingerprint", namePasskey: "passkey",
  pkTitle: "Log in faster with {name}", pkText: "Next time just tap “Log in with {name}” – no password needed. You can still use your password anytime.",
  pkTurnOn: "Turn on {name}", notNow: "Not now", pkLoginBtn: "Log in with {name}",
  pkErrUnknown: "This passkey isn’t linked to an account anymore – please log in with your password.",
  pkErr: "That didn’t work – please log in with your password.",
};

export const DASH_LANGS = ["en", ...Object.keys(LANGS)];
const LOCALE = { en: "en-US", de: "de-AT", es: "es-ES", fr: "fr-FR", it: "it-IT", nl: "nl-NL", pt: "pt-PT", ja: "ja-JP", sv: "sv-SE", da: "da-DK", no: "nb-NO" };
export const localeOf = (lang) => LOCALE[lang] || "en-US";

/** Sprache wählen: Bestellung → gemerkte → Browser → Englisch. */
export function pickLang(...cands) {
  for (const c of cands) {
    const l = String(c || "").toLowerCase().slice(0, 2).replace("nb", "no").replace("nn", "no");
    if (l === "en" || LANGS[l]) return l;
  }
  return "en";
}

/** t(key, vars) für eine Sprache. */
export function makeT(lang) {
  const D = { ...EN, ...APP.en, ...CHAT.en, ...PROFILE.en, ...START.en, ...RIGHTS.en, ...PROFFLOW.en, ...BULK.en, ...GBP.en, ...(LANGS[lang] || {}), ...(APP[lang] || {}), ...(CHAT[lang] || {}), ...(PROFILE[lang] || {}), ...(START[lang] || {}), ...(RIGHTS[lang] || {}), ...(PROFFLOW[lang] || {}), ...(BULK[lang] || {}), ...(GBP[lang] || {}) };
  const pr = new Intl.PluralRules(localeOf(lang));
  return (key, vars = {}) => {
    let v = D[key] ?? EN[key] ?? APP.en[key] ?? CHAT.en[key] ?? PROFILE.en[key] ?? START.en[key] ?? RIGHTS.en[key] ?? PROFFLOW.en[key] ?? BULK.en[key] ?? GBP.en[key] ?? key;
    if (v && typeof v === "object") v = v[pr.select(Number(vars.n ?? 0))] ?? v.other ?? v.one;
    return String(v).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m));
  };
}
