import { NextResponse } from "next/server";
import { z } from "zod";
import { loadAdsConfig, makeAdId, saveAdsConfig, type AdItem } from "@/lib/ads";
import { getSessionUser } from "@/lib/auth";

const AdInputSchema = z.object({
  id: z.string().trim().max(64).optional(),
  title: z.string().trim().min(1, "Thiếu tiêu đề quảng cáo").max(160),
  placement: z.enum(["home-banner", "player-preroll", "player-below"]),
  enabled: z.boolean().default(true),
  mediaUrl: z.string().trim().max(500).default(""),
  clickUrl: z.string().trim().url("Link đích quảng cáo không hợp lệ").max(500),
  badgeText: z.string().trim().max(40).default("Quảng cáo"),
  skipAfterSec: z.coerce.number().int().min(0).max(60).default(5),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const placement = searchParams.get("placement");
  const all = searchParams.get("all") === "1";

  const config = await loadAdsConfig();

  if (all) {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    if (user.role !== "admin") {
      return NextResponse.json({ error: "Chỉ Admin mới có quyền" }, { status: 403 });
    }
    return NextResponse.json(
      {
        ads: config.items,
        prerollEnabled: config.prerollEnabled,
        bannerEnabled: config.bannerEnabled,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const active = config.items.filter((a) => {
    if (!a.enabled) return false;
    if (a.placement === "player-preroll" && !config.prerollEnabled) return false;
    if (a.placement !== "player-preroll" && !config.bannerEnabled) return false;
    return !placement || a.placement === placement;
  });

  return NextResponse.json({ ads: active }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    action?: "save" | "delete" | "toggle" | "toggleGlobal" | "trackClick";
    ad?: unknown;
    id?: string;
    field?: "prerollEnabled" | "bannerEnabled";
  } | null;

  if (!body?.action) {
    return NextResponse.json({ error: "Thiếu action" }, { status: 400 });
  }

  if (body.action === "trackClick") {
    const id = (body.id ?? "").trim();
    if (!id) return NextResponse.json({ ok: false }, { status: 400 });
    const config = await loadAdsConfig();
    const nextConfig = {
      ...config,
      items: config.items.map((a) =>
        a.id === id ? { ...a, clicks: (a.clicks ?? 0) + 1 } : a
      ),
    };
    await saveAdsConfig(nextConfig);
    return NextResponse.json({ ok: true });
  }

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Chỉ Admin mới có quyền" }, { status: 403 });
  }

  const config = await loadAdsConfig();

  if (body.action === "toggleGlobal" && body.field) {
    const nextConfig = {
      ...config,
      [body.field]: !config[body.field],
    };
    await saveAdsConfig(nextConfig);
    return NextResponse.json({
      ok: true,
      ads: nextConfig.items,
      prerollEnabled: nextConfig.prerollEnabled,
      bannerEnabled: nextConfig.bannerEnabled,
    });
  }

  if (body.action === "save") {
    const parsed = AdInputSchema.safeParse(body.ad);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu quảng cáo không hợp lệ" },
        { status: 400 }
      );
    }
    const input = parsed.data;
    const id = input.id?.trim() || makeAdId();
    const record: AdItem = { id, ...input };
    const exists = config.items.some((a) => a.id === id);
    const nextItems = exists
      ? config.items.map((a) => (a.id === id ? record : a))
      : [record, ...config.items];
    const nextConfig = { ...config, items: nextItems };
    await saveAdsConfig(nextConfig);
    return NextResponse.json({
      ok: true,
      ads: nextConfig.items,
      prerollEnabled: nextConfig.prerollEnabled,
      bannerEnabled: nextConfig.bannerEnabled,
    });
  }

  if (body.action === "delete") {
    const id = (body.id ?? "").trim();
    const nextConfig = {
      ...config,
      items: config.items.filter((a) => a.id !== id),
    };
    await saveAdsConfig(nextConfig);
    return NextResponse.json({
      ok: true,
      ads: nextConfig.items,
      prerollEnabled: nextConfig.prerollEnabled,
      bannerEnabled: nextConfig.bannerEnabled,
    });
  }

  if (body.action === "toggle") {
    const id = (body.id ?? "").trim();
    const nextConfig = {
      ...config,
      items: config.items.map((a) =>
        a.id === id ? { ...a, enabled: !a.enabled } : a
      ),
    };
    await saveAdsConfig(nextConfig);
    return NextResponse.json({
      ok: true,
      ads: nextConfig.items,
      prerollEnabled: nextConfig.prerollEnabled,
      bannerEnabled: nextConfig.bannerEnabled,
    });
  }

  return NextResponse.json({ error: "Action không hợp lệ" }, { status: 400 });
}
