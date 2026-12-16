import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { RegisterSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`auth:reg:${ip}`, 5, 300);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Đăng ký quá nhiều lần từ IP này. Vui lòng thử lại sau ít phút." },
      { status: 429 }
    );
  }

  const raw = (await request.json().catch(() => null)) as
    | (Record<string, unknown> & { turnstileToken?: string; website?: string })
    | null;

  if (typeof raw?.website === "string" && raw.website.trim().length > 0) {
    return NextResponse.json({ error: "Yêu cầu bị từ chối." }, { status: 400 });
  }

  const turnstile = await verifyTurnstileToken(
    typeof raw?.turnstileToken === "string" ? raw.turnstileToken : undefined,
    ip
  );
  if (!turnstile.ok) {
    return NextResponse.json({ error: turnstile.error }, { status: 400 });
  }

  const parsed = RegisterSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dữ liệu đăng ký không hợp lệ" },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Hệ thống đăng ký tạm thời gián đoạn, vui lòng thử lại sau." },
      { status: 503 }
    );
  }

  const { name, email, password } = parsed.data;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: name } },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const user = await getSessionUser();
  return NextResponse.json(
    {
      user,
      needsEmailConfirmation: !data.session,
    },
    { status: 201 }
  );
}
