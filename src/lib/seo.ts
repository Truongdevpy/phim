import type { Metadata } from "next";
import type { MovieItem } from "@/components/sites/auraflix/data";

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://phimmoi.vn");
  return raw.replace(/\/+$/, "");
}

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function pickMovieImage(movie: MovieItem | null, siteUrl: string): string {
  const candidate = movie?.poster || movie?.image || "";
  if (candidate.startsWith("http://") || candidate.startsWith("https://")) {
    return candidate;
  }
  if (candidate.startsWith("/")) {
    return `${siteUrl}${candidate}`;
  }
  return `${siteUrl}/icons/icon-512x512.png`;
}

export function buildMovieMetadata(
  movie: MovieItem | null,
  opts: { mode: "detail" | "watch"; ep?: string; slug: string }
): Metadata {
  const siteUrl = getSiteUrl();
  if (!movie) {
    return {
      title: "Không tìm thấy phim | PhimMoi",
      description: "Phim bạn tìm kiếm hiện không khả dụng trên PhimMoi.",
    };
  }

  const epSuffix = opts.mode === "watch" && opts.ep ? ` - Tập ${opts.ep}` : "";
  const titlePrefix = opts.mode === "watch" ? "Xem phim " : "";
  const title = `${titlePrefix}${movie.title}${epSuffix}${movie.year ? ` (${movie.year})` : ""} | PhimMoi`;
  const description =
    movie.synopsis?.trim() ||
    `Xem phim ${movie.title} (${movie.originalTitle || movie.title}) ${movie.quality ?? "Full HD"} ${movie.audio ?? "Vietsub"} trực tuyến mượt mà trên PhimMoi.`;
  const image = pickMovieImage(movie, siteUrl);
  const path = opts.mode === "watch" ? `/xem-phim/${opts.slug}` : `/phim/${opts.slug}`;

  return {
    title,
    description: description.slice(0, 160),
    alternates: { canonical: `${siteUrl}${path}` },
    openGraph: {
      title,
      description: description.slice(0, 200),
      url: `${siteUrl}${path}`,
      siteName: "PhimMoi",
      type: opts.mode === "watch" ? "video.episode" : "video.movie",
      locale: "vi_VN",
      images: [{ url: image, width: 1200, height: 630, alt: movie.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: description.slice(0, 200),
      images: [image],
    },
  };
}

export function buildCatalogMetadata(opts: {
  title: string;
  description: string;
  path: string;
  image?: string;
}): Metadata {
  const siteUrl = getSiteUrl();
  const fullTitle = `${opts.title} | PhimMoi`;
  const ogImage =
    opts.image && (opts.image.startsWith("http://") || opts.image.startsWith("https://"))
      ? opts.image
      : `${siteUrl}/icons/icon-512x512.png`;

  return {
    title: fullTitle,
    description: opts.description.slice(0, 160),
    alternates: { canonical: `${siteUrl}${opts.path}` },
    openGraph: {
      title: fullTitle,
      description: opts.description.slice(0, 200),
      url: `${siteUrl}${opts.path}`,
      siteName: "PhimMoi",
      type: "website",
      locale: "vi_VN",
      images: [{ url: ogImage, width: 1200, height: 630, alt: opts.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: opts.description.slice(0, 200),
      images: [ogImage],
    },
  };
}

export function buildMovieJsonLd(movie: MovieItem) {
  const siteUrl = getSiteUrl();
  const isSeries =
    (movie.episodesCount ?? 0) > 1 ||
    (movie.episode ? /tập/i.test(movie.episode) && !/full/i.test(movie.episode) : false);
  const image = pickMovieImage(movie, siteUrl);

  return {
    "@context": "https://schema.org",
    "@type": isSeries ? "TVSeries" : "Movie",
    name: movie.title,
    alternateName: movie.originalTitle || undefined,
    description: movie.synopsis || `${movie.title} Vietsub HD trên PhimMoi.`,
    image,
    url: `${siteUrl}/phim/${movie.slug}`,
    datePublished: movie.year || undefined,
    genre: movie.genres && movie.genres.length > 0 ? movie.genres : undefined,
    countryOfOrigin: movie.country
      ? { "@type": "Country", name: movie.country }
      : undefined,
    ...(isSeries && movie.episodesCount
      ? { numberOfEpisodes: movie.episodesCount }
      : {}),
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}
