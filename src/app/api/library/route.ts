import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ favorites: [], history: [] });

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ favorites: [], history: [] });

  const { data } = await supabase
    .from("library_items")
    .select("movie_slug, movie_title, poster, kind, episode_idx, progress_sec, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  const rows = data ?? [];
  return NextResponse.json({
    favorites: rows.filter((r) => r.kind === "favorite"),
    history: rows.filter((r) => r.kind === "history"),
  });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Cần đăng nhập" }, { status: 401 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Đồng bộ thư viện tạm thời gián đoạn, dữ liệu vẫn được lưu trên máy." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    action?: "toggleFavorite" | "saveProgress";
    movieSlug?: string;
    movieTitle?: string;
    poster?: string;
    episodeIdx?: number;
    progressSec?: number;
  } | null;

  const slug = (body?.movieSlug ?? "").trim();
  if (!slug) {
    return NextResponse.json({ error: "Missing movieSlug" }, { status: 400 });
  }

  if (body?.action === "toggleFavorite") {
    const { data: existing } = await supabase
      .from("library_items")
      .select("id")
      .eq("user_id", user.id)
      .eq("movie_slug", slug)
      .eq("kind", "favorite")
      .maybeSingle();

    if (existing) {
      await supabase.from("library_items").delete().eq("id", existing.id);
      return NextResponse.json({ favorited: false });
    }

    await supabase.from("library_items").insert({
      user_id: user.id,
      movie_slug: slug,
      movie_title: body.movieTitle ?? slug,
      poster: body.poster ?? "",
      kind: "favorite",
    });
    return NextResponse.json({ favorited: true });
  }

  await supabase.from("library_items").upsert(
    {
      user_id: user.id,
      movie_slug: slug,
      movie_title: body?.movieTitle ?? slug,
      poster: body?.poster ?? "",
      kind: "history",
      episode_idx: Number(body?.episodeIdx ?? 0),
      progress_sec: Number(body?.progressSec ?? 0),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,movie_slug,kind" }
  );

  return NextResponse.json({ ok: true });
}
