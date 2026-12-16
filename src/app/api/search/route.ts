import { NextResponse } from "next/server";
import { searchLiveMovies } from "@/lib/movie-api";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  if (!q) {
    return NextResponse.json({ items: [] });
  }
  const items = await searchLiveMovies(q, 10);
  return NextResponse.json(
    { items },
    { headers: { "Cache-Control": "public, s-maxage=120" } }
  );
}
