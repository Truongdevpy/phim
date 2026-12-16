import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AdPlacement = "home-banner" | "player-preroll" | "player-below";

export interface AdItem {
  id: string;
  title: string;
  placement: AdPlacement;
  enabled: boolean;
  mediaUrl: string;
  clickUrl: string;
  badgeText: string;
  skipAfterSec: number;
  clicks?: number;
}

export interface AdsConfig {
  prerollEnabled: boolean;
  bannerEnabled: boolean;
  items: AdItem[];
}

const ADS_SETTING_KEY = "dux_ads_config";
const LOCAL_ADS_FILE = path.join(process.cwd(), ".dux-ads-config.json");

function normalizeConfig(parsed: unknown): AdsConfig {
  if (Array.isArray(parsed)) {
    return {
      prerollEnabled: true,
      bannerEnabled: true,
      items: parsed as AdItem[],
    };
  }
  if (parsed && typeof parsed === "object") {
    const obj = parsed as Partial<AdsConfig>;
    return {
      prerollEnabled: obj.prerollEnabled !== false,
      bannerEnabled: obj.bannerEnabled !== false,
      items: Array.isArray(obj.items) ? obj.items : [],
    };
  }
  return { prerollEnabled: true, bannerEnabled: true, items: [] };
}

export async function loadAdsConfig(): Promise<AdsConfig> {
  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", ADS_SETTING_KEY)
        .maybeSingle();
      if (data?.value) {
        return normalizeConfig(JSON.parse(data.value));
      }
    }
  } catch {
    // Fallback to local file
  }

  try {
    const raw = await fs.readFile(LOCAL_ADS_FILE, "utf8");
    return normalizeConfig(JSON.parse(raw));
  } catch {
    // Not created yet
  }

  return { prerollEnabled: true, bannerEnabled: true, items: [] };
}

export async function saveAdsConfig(config: AdsConfig): Promise<void> {
  const serialized = JSON.stringify(config, null, 2);
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.from("site_settings").upsert({
      key: ADS_SETTING_KEY,
      value: serialized,
    });
    return;
  }
  await fs.writeFile(LOCAL_ADS_FILE, serialized, "utf8");
}

export function makeAdId(): string {
  return `ad-${crypto.randomBytes(4).toString("hex")}`;
}
