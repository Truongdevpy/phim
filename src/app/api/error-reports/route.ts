import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { ErrorReportSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`report:${ip}`, 5, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Bạn gửi báo lỗi quá nhanh. Vui lòng thử lại sau." },
      { status: 429 }
    );
  }

  const raw = await request.json().catch(() => null);
  const parsed = ErrorReportSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dữ liệu báo lỗi không hợp lệ" },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Hệ thống tiếp nhận báo lỗi tạm thời gián đoạn, vui lòng thử lại sau." },
      { status: 503 }
    );
  }

  const user = await getSessionUser();
  const { movieSlug, movieTitle, episodeLabel, serverName, reason } = parsed.data;

  const { error } = await supabase.from("error_reports").insert({
    movie_slug: movieSlug,
    movie_title: movieTitle,
    episode_label: episodeLabel,
    server_name: serverName,
    reason,
    reporter_name: user?.name ?? "Khách",
    status: "open",
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
