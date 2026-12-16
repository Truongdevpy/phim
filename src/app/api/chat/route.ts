import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { detectSpamContent } from "@/lib/turnstile";
import { ChatPostSchema } from "@/lib/validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const roomId = (searchParams.get("roomId") ?? "global").slice(0, 64);

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({
      pinnedNotice: "",
      chatEnabled: true,
      messages: [],
    });
  }

  const [{ data: settingsRows }, { data: msgRows }] = await Promise.all([
    supabase.from("site_settings").select("key, value"),
    supabase
      .from("chat_messages")
      .select("id, room_id, user_name, role, type, text, movie_title, movie_slug, episode_label, created_at")
      .eq("room_id", roomId)
      .order("id", { ascending: false })
      .limit(60),
  ]);

  const settings: Record<string, string> = {};
  for (const r of settingsRows ?? []) settings[r.key] = r.value;

  const messages = (msgRows ?? []).reverse().map((r) => ({
    id: String(r.id),
    user: r.user_name,
    role: r.role === "admin" ? "Admin" : "Thành viên",
    time: String(r.created_at ?? "").slice(11, 16) || "Vừa xong",
    type: r.type === "watching" ? "watching" : "text",
    text: r.text ?? undefined,
    movieTitle: r.movie_title ?? undefined,
    movieSlug: r.movie_slug ?? undefined,
    episodeLabel: r.episode_label ?? undefined,
  }));

  return NextResponse.json(
    {
      pinnedNotice: settings.pinned_notice ?? "",
      chatEnabled: settings.chat_enabled !== "0",
      messages,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Bạn cần đăng nhập để gửi tin nhắn" }, { status: 401 });
  }
  if (user.muted) {
    return NextResponse.json({ error: "Tài khoản đang bị tạm khóa chat" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const rl = await checkRateLimit(`chat:${user.id}:${ip}`, 12, 30);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Bạn gửi tin nhắn quá nhanh, vui lòng chậm lại." },
      { status: 429 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Kênh chat tạm thời bảo trì, vui lòng thử lại sau." },
      { status: 503 }
    );
  }

  const { data: chatFlag } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "chat_enabled")
    .maybeSingle();
  if (chatFlag?.value === "0" && user.role !== "admin") {
    return NextResponse.json(
      { error: "Kênh chat hiện đang tạm khóa bởi Quản trị viên." },
      { status: 403 }
    );
  }

  const raw = await request.json().catch(() => null);
  const parsed = ChatPostSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Tin nhắn không hợp lệ" },
      { status: 400 }
    );
  }

  const { roomId, type, text, movieTitle, movieSlug, episodeLabel } = parsed.data;

  if (type === "text" && !text) {
    return NextResponse.json({ error: "Tin nhắn không được để trống" }, { status: 400 });
  }
  if (type === "text" && text) {
    const spamReason = detectSpamContent(text);
    if (spamReason) {
      return NextResponse.json({ error: spamReason }, { status: 400 });
    }
  }

  const { error } = await supabase.from("chat_messages").insert({
    room_id: roomId,
    user_id: user.id,
    user_name: user.name,
    role: user.role,
    type,
    text: type === "text" ? text : null,
    movie_title: type === "watching" ? (movieTitle ?? "") : null,
    movie_slug: type === "watching" ? (movieSlug ?? "") : null,
    episode_label: type === "watching" ? (episodeLabel ?? "Full") : null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  void supabase
    .from("profiles")
    .update({ exp: (user.exp ?? 0) + 2 })
    .eq("id", user.id);

  return NextResponse.json({ ok: true }, { status: 201 });
}
