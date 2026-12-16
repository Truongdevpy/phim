import { NextResponse } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return NextResponse.json(
      {
        chatEnabled: true,
        aiEnabled: true,
        maintenanceMode: false,
        pinnedNotice: "",
        adBannerText: "",
        adBannerHref: "",
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data } = await supabase.from("site_settings").select("key, value");
  const settings: Record<string, string> = {};
  for (const r of data ?? []) settings[r.key] = r.value;

  return NextResponse.json(
    {
      chatEnabled: settings.chat_enabled !== "0",
      aiEnabled: settings.ai_enabled !== "0",
      maintenanceMode: settings.maintenance_mode === "1",
      pinnedNotice: settings.pinned_notice ?? "",
      adBannerText: settings.ad_banner_text ?? "",
      adBannerHref: settings.ad_banner_href ?? "",
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
