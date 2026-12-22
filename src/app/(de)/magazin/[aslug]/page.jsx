/* Route: /magazin/<article-slug> — ALLE deutschen Artikel unter dem Magazin-Slug:
   der Hub (bespoke Article.jsx) sowie die Cluster + firma (datengetrieben MagArticle).
   Der Magazin-Index liegt unter /magazin (eigene page.jsx). */
import Article from "@/components/Article";
import MagArticle from "@/components/MagArticle";
import { ARTICLE_META, FAQ, SITE_URL } from "@/lib/article-google-profil";
import { uiFor } from "@/lib/articles/registry";
import { DE_ARTICLES, resolveRelated, buildArticleJsonLd, hreflangForArticle, langUrlsForArticle, articleUrl, dateFor } from "@/lib/articles/catalog";
import { hubHreflang } from "@/lib/articles/hubs";
import { OG_IMAGE } from "@/lib/locales-meta";
import { authorFor, authorPersonLd, roleFor, authorPath } from "@/lib/authors";
import { requireKnownParams } from "@/lib/route-guard";

// Unbekannte Parameter → notFound() in der Seite (gebrandete 404 des Bereichs).
export const dynamicParams = true;
const HUB = "google-unternehmensprofil-loeschen";

export function generateStaticParams() {
  return [{ aslug: HUB }, ...Object.keys(DE_ARTICLES).map((aslug) => ({ aslug }))];
}

export function generateMetadata({ params }) {
  if (params.aslug === HUB) {
    return {
      title: ARTICLE_META.title,
      description: ARTICLE_META.description,
      alternates: { canonical: ARTICLE_META.url, languages: hubHreflang() },
      openGraph: { type: "article", title: ARTICLE_META.title, description: ARTICLE_META.description, url: ARTICLE_META.url, siteName: "RapidRemove", locale: "de_DE", images: [OG_IMAGE], publishedTime: ARTICLE_META.datePublished, modifiedTime: ARTICLE_META.dateModified, authors: [ARTICLE_META.author] },
      twitter: { card: "summary_large_image", title: ARTICLE_META.title, description: ARTICLE_META.description },
    };
  }
  const data = DE_ARTICLES[params.aslug];
  if (!data) return {};
  const url = articleUrl("de", params.aslug);
  const date = dateFor(params.aslug);
  return {
    title: data.meta.title,
    description: data.meta.description,
    alternates: { canonical: url, languages: hreflangForArticle(params.aslug) },
    openGraph: { type: "article", title: data.meta.title, description: data.meta.description, url, siteName: "RapidRemove", locale: "de_DE", images: [OG_IMAGE], publishedTime: date, modifiedTime: date, authors: [authorFor(params.aslug).name] },
  };
}

function hubJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: ARTICLE_META.h1,
        description: ARTICLE_META.description,
        image: "https://assets.simplesolution.at/rapid-remove-product-image.jpg",
        datePublished: ARTICLE_META.datePublished,
        dateModified: ARTICLE_META.dateModified,
        inLanguage: "de",
        author: authorPersonLd(authorFor("google-unternehmensprofil-loeschen")),
        publisher: { "@type": "Organization", name: "RapidRemove", logo: { "@type": "ImageObject", url: `${SITE_URL}/assets/rapidremove-logo-full.png` } },
        mainEntityOfPage: { "@type": "WebPage", "@id": ARTICLE_META.url },
        keywords: ARTICLE_META.keywords.join(", "),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Start", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Magazin", item: `${SITE_URL}/magazin` },
          { "@type": "ListItem", position: 3, name: "Google-Unternehmensprofil löschen", item: ARTICLE_META.url },
        ],
      },
      {
        "@type": "VideoObject",
        name: "Google-Unternehmensprofil löschen lassen – so funktioniert RapidRemove",
        description: "Warum Google ein Unternehmensprofil nicht löscht („Unternehmensprofil entfernen“ und „Dauerhaft geschlossen“ lassen Eintrag und Bewertungen online) und wie RapidRemove das Profil samt aller Bewertungen entfernt.",
        thumbnailUrl: `${SITE_URL}/video/google-unternehmensprofil-loeschen-lassen-poster.webp`,
        contentUrl: `${SITE_URL}/video/google-unternehmensprofil-loeschen-lassen.mp4`,
        embedUrl: "https://www.youtube.com/embed/vOhV88ruqp4",
        uploadDate: "2026-12-04",
        duration: "PT1M18S",
        inLanguage: "de",
      },
      {
        "@type": "VideoObject",
        name: "Google Unternehmensprofil löschen 2026 – alle 4 Wege (und warum der Eintrag bleibt)",
        description: "Schritt-für-Schritt-Anleitung: Profil aus dem Konto entfernen, als dauerhaft geschlossen markieren, Entfernung bei Google vorschlagen oder vollständig entfernen lassen – mit Googles Hinweis, dass das Unternehmen weiterhin in Suche und Maps erscheint.",
        thumbnailUrl: ["https://i.ytimg.com/vi/BHukw7pHU80/hqdefault.jpg", "https://i.ytimg.com/vi/BHukw7pHU80/maxresdefault.jpg"],
        embedUrl: "https://www.youtube.com/embed/BHukw7pHU80",
        url: "https://www.youtube.com/watch?v=BHukw7pHU80",
        uploadDate: "2026-12-22",
        duration: "PT3M36S",
        inLanguage: "de",
      },
      { "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };
}

export default function Page({ params }) {
  requireKnownParams(generateStaticParams(), params);
  if (params.aslug === HUB) {
    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(hubJsonLd()) }} />
        <Article />
      </>
    );
  }
  const base = DE_ARTICLES[params.aslug];
  const author = authorFor(params.aslug);
  // Byline DETERMINISTISCH aus authorFor (deckungsgleich mit der Autorenseite,
  // verlinkt auf /autor/<slug>/ statt /ueber-uns) + gestaffeltes Datum.
  const meta = { ...base.meta, date: dateFor(params.aslug), author: author.name, authorRole: roleFor(author, "de"), authorHref: authorPath(author) };
  const data = { ...base, meta };
  const ui = uiFor("de");
  const url = articleUrl("de", params.aslug);
  const related = resolveRelated("de", base.related);
  const jsonLd = buildArticleJsonLd(meta, base.faq, "de", ui, url, params.aslug);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <MagArticle data={data} lang="de" ui={ui} langUrls={langUrlsForArticle(params.aslug)} related={related} />
    </>
  );
}
