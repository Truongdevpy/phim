import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { AdminPostSchema } from "@/lib/validation";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Chỉ Admin mới có quyền truy cập" }, { status: 403 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase chưa được cấu hình" }, { status: 503 });
  }

  const cutoffIso = new Date(Date.now() - 25_000).toISOString();
  await supabase.from("presence").delete().lt("last_seen", cutoffIso);

  const sevenDaysAgo = new Date(Date.now() - 6 * 86_400_000).toISOString();

  const [
    { count: onlineCount },
    { count: viewsCount },
    { count: commentsCount },
    { count: usersCount },
    { data: settingsRows },
    { data: messages },
    { data: comments },
    { data: members },
    { data: reports },
    { data: auditLogs },
    { data: recentViews },
    { count: visitorsCount, data: visitors },
  ] = await Promise.all([
    supabase.from("presence").select("*", { count: "exact", head: true }),
    supabase.from("page_views").select("*", { count: "exact", head: true }),
    supabase.from("comments").select("*", { count: "exact", head: true }),
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("site_settings").select("key, value"),
    supabase.from("chat_messages").select("*").order("id", { ascending: false }).limit(50),
    supabase.from("comments").select("*").order("id", { ascending: false }).limit(50),
    supabase.from("profiles").select("id, name, email, role, exp, muted, created_at").order("created_at", { ascending: true }),
    supabase.from("error_reports").select("*").order("id", { ascending: false }).limit(50),
    supabase.from("admin_audit_logs").select("*").order("id", { ascending: false }).limit(50),
    supabase.from("page_views").select("path, created_at").gte("created_at", sevenDaysAgo).limit(2000),
    supabase.from("visitor_logs").select("*", { count: "exact" }).order("last_seen", { ascending: false }).limit(200),
  ]);

  // Aggregate 7-day chart & top viewed movie slugs
  const dayCounts = new Map<string, number>();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    dayCounts.set(d, 0);
  }
  const movieCounts = new Map<string, number>();
  for (const row of recentViews ?? []) {
    const day = String(row.created_at ?? "").slice(0, 10);
    if (dayCounts.has(day)) {
      dayCounts.set(day, (dayCounts.get(day) ?? 0) + 1);
    }
    const p = String(row.path ?? "");
    const match = /^\/(?:phim|xem-phim)\/([^/?#]+)/.exec(p);
    if (match?.[1]) {
      movieCounts.set(match[1], (movieCounts.get(match[1]) ?? 0) + 1);
    }
  }

  const dailyViews = Array.from(dayCounts.entries()).map(([date, count]) => ({
    date: date.slice(5),
    count,
  }));
  const topMovies = Array.from(movieCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([slug, count]) => ({ slug, count }));

  const settings: Record<string, string> = {};
  for (const r of settingsRows ?? []) settings[r.key] = r.value;

  return NextResponse.json(
    {
      stats: {
        online: onlineCount ?? 0,
        views: viewsCount ?? 0,
        visitors: visitorsCount ?? 0,
        comments: commentsCount ?? 0,
        users: usersCount ?? 0,
      },
      dailyViews,
      topMovies,
      settings,
      messages: messages ?? [],
      comments: comments ?? [],
      members: members ?? [],
      reports: reports ?? [],
      auditLogs: auditLogs ?? [],
      visitors: visitors ?? [],
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Chỉ Admin mới có quyền thực hiện" }, { status: 403 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase chưa được cấu hình" }, { status: 503 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = AdminPostSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid admin action" },
      { status: 400 }
    );
  }

  const body = parsed.data;
  const writeAudit = async (action: string, target: string, details?: string) => {
    await supabase.from("admin_audit_logs").insert({
      admin_id: user.id,
      admin_name: user.name,
      action,
      target,
      details: details ?? null,
    });
  };

  if (body.action === "updateSetting") {
    await supabase
      .from("site_settings")
      .upsert({ key: body.key, value: body.value }, { onConflict: "key" });
    await writeAudit("update_setting", body.key, body.value.slice(0, 120));
    return NextResponse.json({ ok: true });
  }

  if (body.action === "deleteMessage") {
    await supabase.from("chat_messages").delete().eq("id", body.id);
    await writeAudit("delete_chat_message", `msg#${body.id}`);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "deleteComment") {
    await supabase.from("comments").delete().eq("id", body.id);
    await writeAudit("delete_comment", `comment#${body.id}`);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "toggleMute") {
    const { data: target } = await supabase
      .from("profiles")
      .select("muted, email")
      .eq("id", body.userId)
      .maybeSingle();
    if (target) {
      await supabase
        .from("profiles")
        .update({ muted: !target.muted })
        .eq("id", body.userId);
      await writeAudit(
        target.muted ? "unmute_user" : "mute_user",
        target.email ?? body.userId
      );
    }
    return NextResponse.json({ ok: true });
  }

  if (body.action === "setRole") {
    await supabase
      .from("profiles")
      .update({ role: body.role })
      .eq("id", body.userId);
    await writeAudit("set_role", body.userId, body.role);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "resolveReport") {
    await supabase
      .from("error_reports")
      .update({ status: "resolved" })
      .eq("id", body.id);
    await writeAudit("resolve_error_report", `report#${body.id}`);
    return NextResponse.json({ ok: true });
  }

  if (body.action === "deleteReport") {
    await supabase.from("error_reports").delete().eq("id", body.id);
    await writeAudit("delete_error_report", `report#${body.id}`);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
