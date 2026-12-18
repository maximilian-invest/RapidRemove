/* RapidRemove — gemeinsamer Root-Rahmen (<html>/<body>, globale Styles, Metadaten,
   JSON-LD, Consent). Wird von den Root-Layouts je Sprache verwendet:
   app/(de)/layout.jsx (lang="de"), app/[lang]/layout.jsx und app/<lang>/layout.jsx.
   So trägt jede Seite das richtige <html lang> (vorher überall „de" → Ahrefs:
   „Hreflang and HTML lang mismatch" auf allen Fremdsprachen-Seiten). */
import { Suspense } from "react";
import Consent from "@/components/Consent";
import Attribution from "@/components/Attribution";
import MetaPixel from "@/components/MetaPixel";
import OpenAIPixel from "@/components/OpenAIPixel";
import "@/styles/colors_and_type.css";
import "@/styles/app.css";
import "@/styles/wizard.css";
// Seiten-spezifische Stylesheets (blog/article/about/kontakt) werden NICHT mehr global
// geladen, sondern in ihren Komponenten (Blog/Article/MagArticle/About/Kontakt) importiert,
// damit sie nicht das Rendern der Startseite blockieren (kleinerer FCP/LCP auf Mobil).
// Verifiziert: keiner dieser Selektoren matcht die Startseite. services.css/seo.css bleiben
// global, weil die Startseite sie nutzt (Nav-Dropdown, Services-Trio, .svc-trio.quad).
import "@/styles/demo.css";
import "@/styles/services.css";
import "@/styles/seo.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Hanken+Grotesk:wght@400;500;600;700;800&display=swap";

export const rootMetadata = {
  metadataBase: new URL("https://www.rapid-remove.com"),
  title: "RapidRemove — Google-Unternehmensprofil löschen lassen",
  description:
    "Google lässt Sie Ihr Profil nicht selbst löschen – wir schon: dauerhaft, inkl. aller Bewertungen, meist in 24 h. Bezahlung erst nach der Löschung.",
  applicationName: "RapidRemove",
  verification: { google: "jDn8mNDtMGNL9qXRdvYXZJE_6Ar7c2Q-Fp-D4B5aSFM" },
  icons: { icon: `${BASE}/assets/rapidremove-icon.png`, apple: `${BASE}/assets/rapidremove-icon.png` },
  openGraph: {
    title: "RapidRemove — Google-Unternehmensprofil löschen lassen",
    description:
      "Dauerhaft, legal, in 24 Stunden. Bezahlung erst nach erfolgreicher Löschung.",
    type: "website",
    url: "/",
    siteName: "RapidRemove",
    locale: "de_DE",
    images: [{ url: "https://assets.simplesolution.at/rapid-remove-product-image.jpg" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "RapidRemove — Google-Unternehmensprofil löschen lassen",
    description: "Dauerhaft, legal, in 24 Stunden. Bezahlung erst nach erfolgreicher Löschung.",
    images: ["https://assets.simplesolution.at/rapid-remove-product-image.jpg"],
  },
};

export const rootViewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Pinch-zoom is intentionally left enabled (accessibility) — no maximumScale.
};

export default function RootShell({ lang = "de", children }) {
  return (
    <html lang={lang}>
      <body>
        {/* Pre-Paint: „Weitermachen"-Zustand (gespeicherter Wizard-Stand in localStorage)
           noch vor dem ersten Rendern erkennen und html.rr-resume setzen. So blendet das
           CSS auf Mobil die WhatsApp/Telefon-Schaltfläche sofort aus, statt sie kurz
           aufblitzen zu lassen, bevor React den Zustand nach dem Mount liest.
           Gültigkeit (30 Tage) deckungsgleich mit resume.js (MAX_AGE). */}
        <script dangerouslySetInnerHTML={{ __html: "try{var o=JSON.parse(localStorage.getItem('rr_resume')||'null');if(o&&o.placeId&&(!o.ts||Date.now()-o.ts<2592000000))document.documentElement.classList.add('rr-resume');}catch(e){}" }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Schriften NICHT render-blockierend laden: per Inline-Skript als media="print"
           einhängen und nach dem Laden auf "all" schalten. So rendert die Seite sofort
           (Fallback-Font, display=swap), der Web-Font tauscht nach — deutlich bessere
           mobile LCP, da kein blockierender CSS-Round-Trip zu Google. <noscript>-Fallback. */}
        <link rel="preload" as="style" href={FONT_HREF} />
        <script dangerouslySetInnerHTML={{ __html: "(function(){var l=document.createElement('link');l.rel='stylesheet';l.href=" + JSON.stringify(FONT_HREF) + ";l.media='print';l.onload=function(){this.media='all'};document.head.appendChild(l);})();" }} />
        <noscript><link rel="stylesheet" href={FONT_HREF} /></noscript>
        <link rel="preconnect" href="https://assets.simplesolution.at" />
        <link rel="dns-prefetch" href="https://code.tidio.co" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        {/* Tracking (GTM, FirstPromoter, Attribution) lädt consent-gated über <Consent /> am Ende des Body. */}

        {/* Structured data (site-wide): Organization + Service + Rich-Snippets
           (AggregateRating/Review/Product). Bewertungen stammen von Trustpilot
           (Drittquelle, deshalb als Review mit author=Trustpilot ausgewiesen).
           Hinweis: Google zeigt self-serving Rating-Markup ggf. nicht an. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: `{"@context":"https://schema.org","@type":"Organization","url":"https://www.rapid-remove.com","logo":"https://assets.simplesolution.at/logo-rapid-remove.png","name":"RapidRemove","description":"RapidRemove is an Austrian company specializing in the removal of Google Business Profiles and of individual fake or policy-violating Google reviews (pay only on success), plus online reputation management. Based in Hallein, Salzburg.","email":"helpdesk@rapid-remove.com","telephone":"+4362459305300","address":{"@type":"PostalAddress","streetAddress":"Salzgasse 2","addressLocality":"Hallein","addressRegion":"Salzburg","postalCode":"5400","addressCountry":"AT"},"vatID":"ATU72401536","image":"https://assets.simplesolution.at/rapid-remove-product-image.jpg","sameAs":["https://www.trustpilot.com/review/rapid-remove.com"]}` }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: `{"@context":"https://schema.org/","@type":"Service","name":"Google Business Profile Removal Service","description":"Complete and permanent removal of a Google Business Profile, including all reviews. Specialized online reputation management via Google's official channels.","provider":{"@type":"Organization","name":"RapidRemove","logo":"https://assets.simplesolution.at/rapid-remove-logo.jpg","url":"https://www.rapid-remove.com","contactPoint":{"@type":"ContactPoint","contactType":"Customer Service","email":"helpdesk@rapid-remove.com","telephone":"+4362459305300","hoursAvailable":[{"@type":"OpeningHoursSpecification","dayOfWeek":["Monday","Tuesday","Wednesday","Thursday","Friday"],"opens":"08:00","closes":"17:00"}]}},"areaServed":{"@type":"Place","name":"Worldwide"},"serviceType":"Online Reputation Management","offers":{"@type":"AggregateOffer","url":"https://www.rapid-remove.com/profil-pruefen","priceCurrency":"EUR","lowPrice":"450","highPrice":"559","priceSpecification":{"@type":"PriceSpecification","minPrice":"450","maxPrice":"559","priceCurrency":"EUR","valueAddedTaxIncluded":false},"itemCondition":"https://schema.org/NewCondition","availability":"https://schema.org/InStock"}}` }} />

        {/* Rich snippet: Organisation-Rating (Quelle: Trustpilot) */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: `{"@context":"https://schema.org/","@type":"AggregateRating","ratingValue":"4.9","reviewCount":"266","itemReviewed":{"@type":"Organization","name":"RapidRemove","url":"https://www.rapid-remove.com"}}` }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: `{"@context":"https://schema.org/","@type":"Review","author":{"@type":"Organization","name":"Trustpilot"},"reviewRating":{"@type":"Rating","ratingValue":"4.9"},"reviewBody":"Ratings are sourced from Trustpilot.","itemReviewed":{"@type":"Organization","name":"RapidRemove","url":"https://www.rapid-remove.com"},"url":"https://www.trustpilot.com/review/rapid-remove.com"}` }} />
        {/* Rich snippet: Produkt-Bewertungen */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: `{"@context":"https://schema.org/","@type":"Product","name":"RapidRemove","image":"https://assets.simplesolution.at/logo-rapid-remove.png","aggregateRating":{"@type":"AggregateRating","ratingValue":"4.9","reviewCount":266,"bestRating":5}}` }} />

        {children}
        <Attribution />
        <Consent />
        {/* Meta-Pixel (Datensatz 1985417835506997) — lädt consent-gated, zählt
            Client-Navigationen mit. <Suspense> hält die Komponente auch dann
            aus dem statischen Prerender heraus, wenn sie später wieder an
            useSearchParams hängt (das erzwingt die Grenze sonst zur Build-Zeit). */}
        <Suspense fallback={null}>
          <MetaPixel />
        </Suspense>
        {/* OpenAI-Pixel (ChatGPT Ads) — gleiche Regeln wie das Meta-Pixel (consent-gated). */}
        <Suspense fallback={null}>
          <OpenAIPixel />
        </Suspense>
      </body>
    </html>
  );
}
