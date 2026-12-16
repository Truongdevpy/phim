import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  approvePairingSession,
  createPairingSession,
  pollPairingSession,
} from "@/lib/device-pairing";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const body = (await request.json().catch(() => null)) as {
    action?: "create" | "approve" | "poll";
    code?: string;
    deviceSecret?: string;
  } | null;

  if (!body?.action) {
    return NextResponse.json({ error: "Thiếu action" }, { status: 400 });
  }

  if (body.action === "create") {
    const rl = await checkRateLimit(`pair:create:${ip}`, 15, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Tạo mã QR quá nhanh, vui lòng thử lại sau." },
        { status: 429 }
      );
    }
    const session = await createPairingSession();
    return NextResponse.json(session);
  }

  if (body.action === "approve") {
    const rl = await checkRateLimit(`pair:approve:${ip}`, 12, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Thao tác quá nhanh, vui lòng thử lại sau." },
        { status: 429 }
      );
    }

    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập trên thiết bị này trước khi xác nhận mã." },
        { status: 401 }
      );
    }

    const supabase = await createSupabaseServerClient();
    let accessToken: string | undefined;
    let refreshToken: string | undefined;
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      accessToken = data.session?.access_token;
      refreshToken = data.session?.refresh_token;
    }

    const result = await approvePairingSession({
      rawCode: body.code ?? "",
      userId: user.id,
      userEmail: user.email,
      userName: user.name,
      accessToken,
      refreshToken,
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true, code: result.code });
  }

  if (body.action === "poll") {
    const rl = await checkRateLimit(`pair:poll:${ip}`, 60, 60);
    if (!rl.allowed) {
      return NextResponse.json({ status: "pending" }, { status: 429 });
    }
    const polled = await pollPairingSession(body.code ?? "", body.deviceSecret ?? "");
    if (polled.status === "approved" && polled.accessToken && polled.refreshToken) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        await supabase.auth.setSession({
          access_token: polled.accessToken,
          refresh_token: polled.refreshToken,
        });
      }
      const user = await getSessionUser();
      return NextResponse.json({
        status: "approved",
        user: user ?? {
          id: "paired",
          email: polled.userEmail ?? "",
          name: polled.userName ?? "Thành viên PhimMoi",
          role: "member",
        },
      });
    }
    return NextResponse.json({ status: polled.status });
  }

  return NextResponse.json({ error: "Action không hợp lệ" }, { status: 400 });
}
