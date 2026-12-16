import { AuraFlixShell } from "@/components/sites/auraflix/AuraFlixShell";
import { fetchHomeCatalog } from "@/lib/movie-api";
import { getSiteUrl, safeJsonLd } from "@/lib/seo";

export const revalidate = 300;

export default async function HomePage() {
  const catalog = await fetchHomeCatalog();
  const siteUrl = getSiteUrl();

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "PhimMoi",
    alternateName: "PhimMoi",
    url: siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/duyet-tim?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "PhimMoi",
    url: siteUrl,
    logo: `${siteUrl}/icons/icon-512x512.png`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(websiteJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(orgJsonLd) }}
      />
      <AuraFlixShell catalog={catalog} />
    </>
  );
}
