import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WatchPlayerView } from "@/components/sites/auraflix/WatchPlayerView";
import { fetchLatestMovies, fetchMovieSourcesBySlug } from "@/lib/movie-api";
import { buildMovieMetadata } from "@/lib/seo";

export const revalidate = 600;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ep?: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { ep } = await searchParams;
  const { movie } = await fetchMovieSourcesBySlug(slug);
  return buildMovieMetadata(movie, { mode: "watch", ep, slug });
}

export default async function WatchMoviePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ep?: string; t?: string }>;
}) {
  const { slug } = await params;
  const { ep, t } = await searchParams;
  const [{ movie, servers }, latest] = await Promise.all([
    fetchMovieSourcesBySlug(slug),
    fetchLatestMovies(1),
  ]);
  if (!movie) notFound();
  const initialEpisode = Math.max(1, Number.parseInt(ep ?? "1", 10) || 1);
  const initialSeconds = Math.max(0, Number.parseInt(t ?? "0", 10) || 0);
  const related = latest.filter((m) => m.slug !== slug).slice(0, 6);

  return (
    <WatchPlayerView
      movie={movie}
      initialEpisode={initialEpisode}
      initialSeconds={initialSeconds}
      servers={servers}
      related={related}
    />
  );
}
