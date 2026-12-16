import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ rooms: [] });
  }

  if (id) {
    const { data: room } = await supabase
      .from("watch_rooms")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (!room) {
      return NextResponse.json({ error: "Không tìm thấy phòng" }, { status: 404 });
    }
    return NextResponse.json({ room }, { headers: { "Cache-Control": "no-store" } });
  }

  const { data: rooms } = await supabase
    .from("watch_rooms")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(20);

  return NextResponse.json(
    { rooms: rooms ?? [] },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Đăng nhập để tạo hoặc điều khiển phòng Xem Chung" },
      { status: 401 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Phòng Xem Chung tạm thời bảo trì, vui lòng thử lại sau." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => null)) as
    | {
        action: "create";
        title?: string;
        movieSlug: string;
        movieTitle: string;
        moviePoster?: string;
      }
    | {
        action: "sync";
        roomId: string;
        episodeIdx?: number;
        isPlaying?: boolean;
        playbackTime?: number;
      }
    | null;

  if (!body) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (body.action === "create") {
    const slug = (body.movieSlug ?? "").trim();
    const movieTitle = (body.movieTitle ?? slug).trim();
    if (!slug) {
      return NextResponse.json({ error: "Vui lòng chọn phim" }, { status: 400 });
    }
    const roomId = crypto.randomBytes(4).toString("hex");
    const roomTitle = (body.title ?? `Xem chung: ${movieTitle}`).trim().slice(0, 80);

    const { data: room, error } = await supabase
      .from("watch_rooms")
      .insert({
        id: roomId,
        title: roomTitle,
        host_id: user.id,
        host_name: user.name,
        movie_slug: slug,
        movie_title: movieTitle,
        movie_poster: body.moviePoster ?? "",
        episode_idx: 0,
        is_playing: true,
        playback_time: 0,
        updated_at: new Date().toISOString(),
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ room }, { status: 201 });
  }

  if (body.action === "sync") {
    const patch: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (typeof body.episodeIdx === "number") patch.episode_idx = body.episodeIdx;
    if (typeof body.isPlaying === "boolean") patch.is_playing = body.isPlaying;
    if (typeof body.playbackTime === "number") patch.playback_time = body.playbackTime;

    const { data: room } = await supabase
      .from("watch_rooms")
      .update(patch)
      .eq("id", body.roomId)
      .select("*")
      .maybeSingle();

    return NextResponse.json({ room });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
