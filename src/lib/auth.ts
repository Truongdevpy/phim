import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "member";
  exp: number;
  muted: boolean;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, email, role, exp, muted")
    .eq("id", user.id)
    .maybeSingle();

  // Never trust user_metadata for role authorization; only profiles.role or app_metadata.role
  const appRole = user.app_metadata?.role === "admin" ? "admin" : "member";
  const dbRole = profile?.role === "admin" ? "admin" : appRole;

  return {
    id: user.id,
    name:
      profile?.name ??
      user.email?.split("@")[0] ??
      "Thành viên PhimMoi",
    email: profile?.email ?? user.email ?? "",
    role: dbRole,
    exp: profile?.exp ?? 100,
    muted: Boolean(profile?.muted),
  };
}
