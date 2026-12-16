import type { MetadataRoute } from "next";
import { COUNTRY_MENU, GENRE_MENU } from "@/components/sites/auraflix/data";
import {
  dedupeMovies,
  fetchKkV1List,
  fetchLatestMoviesBatch,
} from "@/lib/movie-api";
import { getSiteUrl } from "@/lib/seo";

export const revalidate = 1800;

const LIST_SLUGS = ["phim-le", "phim-bo", "tv-shows", "hoat-hinh"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "hourly", priority: 1.0 },
    { url: `${siteUrl}/duyet-tim`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${siteUrl}/xem-chung`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${siteUrl}/gioi-thieu`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/bao-mat`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/dieu-khoan`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/lien-he`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    ...LIST_SLUGS.map((slug) => ({
      url: `${siteUrl}/danh-sach/${slug}`,
      lastModified: now,
      changeFrequency: "hourly" as const,
      priority: 0.85,
    })),
    ...GENRE_MENU.map((g) => ({
      url: `${siteUrl}/the-loai/${g.slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.75,
    })),
    ...COUNTRY_MENU.map((c) => ({
      url: `${siteUrl}/quoc-gia/${c.slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.75,
    })),
  ];

  let movieRoutes: MetadataRoute.Sitemap = [];
  try {
    const [latest, series, singles] = await Promise.all([
      fetchLatestMoviesBatch(1),
      fetchKkV1List("danh-sach/phim-bo", 24, 1),
      fetchKkV1List("danh-sach/phim-le", 24, 1),
    ]);
    movieRoutes = dedupeMovies([...latest, ...series, ...singles])
      .filter((m) => Boolean(m.slug))
      .slice(0, 120)
      .map((m) => ({
        url: `${siteUrl}/phim/${m.slug}`,
        lastModified: now,
        changeFrequency: "daily" as const,
        priority: 0.8,
      }));
  } catch {
    movieRoutes = [];
  }

  return [...staticRoutes, ...movieRoutes];
}
