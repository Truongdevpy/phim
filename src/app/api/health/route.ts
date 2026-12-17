import { NextResponse } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/server";

async function pingEndpoint(name: string, url: string) {
  const start = Date.now();
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    });
    return {
      name,
      ok: res.ok,
      status: res.status,
      latencyMs: Date.now() - start,
    };
  } catch (err) {
    return {
      name,
      ok: false,
      status: 0,
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : "timeout",
    };
  }
}

export async function GET() {
  const supabase = createSupabasePublicClient();
  let supabaseStatus: { ok: boolean; configured: boolean; latencyMs: number; error?: string } = {
    ok: false,
    configured: Boolean(supabase),
    latencyMs: 0,
  };

  if (supabase) {
    const t0 = Date.now();
    const { error } = await supabase.from("site_settings").select("key").limit(1);
    supabaseStatus = {
      ok: !error,
      configured: true,
      latencyMs: Date.now() - t0,
    };
  }

  const sources = await Promise.all([
    pingEndpoint("KKPhim", "https://phimapi.com/danh-sach/phim-moi-cap-nhat?page=1"),
    pingEndpoint("OPhim", "https://ophim1.com/v1/api/home"),
    pingEndpoint("NguonC", "https://phim.nguonc.com/api/films/phim-moi-cap-nhat?page=1"),
    pingEndpoint("VSMov", "https://vsmov.com/api/danh-sach/phim-moi-cap-nhat?page=1"),
    pingEndpoint("LZI-AI", "https://cj.lziapi.com/api.php/provide/vod/?ac=list&t=52"),
    pingEndpoint("Maotai-AI", "https://caiji.maotaizy.cc/api.php/provide/vod/?ac=list&t=54"),
    pingEndpoint("BFZY-AI", "https://bfzyapi.com/api.php/provide/vod/?ac=list&t=68"),
    pingEndpoint("FFZY", "https://api.ffzyapi.com/api.php/provide/vod/?ac=list&t=36"),
  ]);

  const healthySources = sources.filter((s) => s.ok).length;

  return NextResponse.json(
    {
      ok: healthySources > 0,
      timestamp: new Date().toISOString(),
      supabase: supabaseStatus,
      sources,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
