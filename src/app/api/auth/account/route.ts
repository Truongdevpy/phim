import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SafeTextSchema } from "@/lib/validation";

const UpdateProfileSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("updateName"),
    name: SafeTextSchema(2, 60),
  }),
  z.object({
    action: z.literal("changePassword"),
    newPassword: z.string().min(6, "Mật khẩu mới tối thiểu 6 ký tự").max(128),
  }),
]);

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Vui lòng đăng nhập" }, { status: 401 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = UpdateProfileSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Hệ thống tài khoản tạm thời gián đoạn." },
      { status: 503 }
    );
  }

  if (parsed.data.action === "updateName") {
    const nextName = parsed.data.name;
    const { error: profErr } = await supabase
      .from("profiles")
      .update({ name: nextName })
      .eq("id", user.id);
    if (profErr) {
      return NextResponse.json({ error: profErr.message }, { status: 400 });
    }
    await supabase.auth.updateUser({ data: { full_name: nextName } });
    return NextResponse.json({ ok: true, name: nextName });
  }

  const { error: pwdErr } = await supabase.auth.updateUser({
    password: parsed.data.newPassword,
  });
  if (pwdErr) {
    return NextResponse.json({ error: pwdErr.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
