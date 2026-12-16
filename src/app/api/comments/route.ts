import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { detectSpamContent } from "@/lib/turnstile";
import { CommentPostSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = (searchParams.get("slug") ?? "").trim();

  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ comments: [] });

  let query = supabase
    .from("comments")
    .select("id, movie_slug, movie_title, user_name, rating, text, created_at")
    .order("id", { ascending: false })
    .limit(50);

  if (slug) {
    query = query.eq("movie_slug", slug);
  }

  const { data } = await query;
  return NextResponse.json(
    { comments: data ?? [] },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập để bình luận" }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rl = await checkRateLimit(`comment:${user.id}:${ip}`, 5, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Bạn bình luận quá nhanh. Vui lòng đợi 1 phút." },
      { status: 429 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Tính năng bình luận tạm thời bảo trì, vui lòng thử lại sau." },
      { status: 503 }
    );
  }

  const raw = await request.json().catch(() => null);
  const parsed = CommentPostSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dữ liệu bình luận không hợp lệ" },
      { status: 400 }
    );
  }

  const { movieSlug, movieTitle, rating, text } = parsed.data;
  const spamReason = detectSpamContent(text);
  if (spamReason) {
    return NextResponse.json({ error: spamReason }, { status: 400 });
  }

  const { error } = await supabase.from("comments").insert({
    movie_slug: movieSlug,
    movie_title: movieTitle,
    user_id: user.id,
    user_name: user.name,
    rating,
    text,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  void supabase
    .from("profiles")
    .update({ exp: (user.exp ?? 0) + 5 })
    .eq("id", user.id);

  return NextResponse.json({ ok: true }, { status: 201 });
}
