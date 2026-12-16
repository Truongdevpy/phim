import { NextResponse } from "next/server";
import { fetchMovieSourcesBySlug } from "@/lib/movie-api";

export const revalidate = 600;

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const result = await fetchMovieSourcesBySlug(slug);
  return NextResponse.json(result, {
    headers: {
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200",
    },
  });
}
