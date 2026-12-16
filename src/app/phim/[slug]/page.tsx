import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MovieDetailView } from "@/components/sites/auraflix/MovieDetailView";
import { fetchLatestMovies, fetchMovieSourcesBySlug } from "@/lib/movie-api";
import {
  buildBreadcrumbJsonLd,
  buildMovieJsonLd,
  buildMovieMetadata,
  safeJsonLd,
} from "@/lib/seo";

export const revalidate = 600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { movie } = await fetchMovieSourcesBySlug(slug);
  return buildMovieMetadata(movie, { mode: "detail", slug });
}

export default async function MovieDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [{ movie, servers }, latest] = await Promise.all([
    fetchMovieSourcesBySlug(slug),
    fetchLatestMovies(1),
  ]);
  if (!movie) notFound();
  const related = latest.filter((m) => m.slug !== slug).slice(0, 6);
  const movieJsonLd = buildMovieJsonLd(movie);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Trang chủ", path: "/" },
    { name: movie.title, path: `/phim/${movie.slug}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(movieJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />
      <MovieDetailView movie={movie} servers={servers} related={related} />
    </>
  );
}
