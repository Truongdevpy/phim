import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";

const ACTIVE_WINDOW_MS = 25_000;

const regionNames = new Intl.DisplayNames(["vi"], { type: "region" });

function resolveClientMeta(request: Request) {
  const fwd = request.headers.get("x-forwarded-for") ?? "";
  const ip =
    request.headers.get("x-real-ip")?.trim() ||
    fwd.split(",")[0]?.trim() ||
    "unknown";
  const code = (
    request.headers.get("x-vercel-ip-country") ||
    request.headers.get("cf-ipcountry") ||
    ""
  )
    .trim()
    .toUpperCase();
  let country = "Unknown";
  if (code && code !== "XX" && code !== "T1") {
    try {
      const label = regionNames.of(code);
      country = label ? `${label} (${code})` : code;
    } catch {
      country = code;
    }
  }
  const cityRaw = request.headers.get("x-vercel-ip-city") ?? "";
  let city = "";
  if (cityRaw) {
    try {
      city = decodeURIComponent(cityRaw).trim().slice(0, 80);
    } catch {
      city = cityRaw.trim().slice(0, 80);
    }
  }
  const ua = (request.headers.get("user-agent") ?? "").slice(0, 200);
  return { ip: ip.slice(0, 64), country, city, ua };
}

async function getCounts() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { onlineTotal: 0, onlineMembers: 0, onlineGuests: 0 };
  }
  const cutoffIso = new Date(Date.now() - ACTIVE_WINDOW_MS).toISOString();
  await supabase.from("presence").delete().lt("last_seen", cutoffIso);

  const { data } = await supabase.from("presence").select("is_member");
  const rows = data ?? [];
  const members = rows.filter((r) => r.is_member).length;
  return {
    onlineTotal: rows.length,
    onlineMembers: members,
    onlineGuests: rows.length - members,
  };
}

export async function GET() {
  return NextResponse.json(await getCounts(), {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    clientId?: string;
    path?: string;
    leave?: boolean;
  } | null;

  const clientId = (body?.clientId ?? "").trim().slice(0, 64);
  if (!clientId) {
    return NextResponse.json({ error: "Missing clientId" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ onlineTotal: 1, onlineMembers: 0, onlineGuests: 1 });
  }

  if (body?.leave) {
    await supabase.from("presence").delete().eq("client_id", clientId);
    return NextResponse.json(await getCounts());
  }

  const user = await getSessionUser();
  const currentPath = (body?.path ?? "/").slice(0, 120);

  await supabase.from("presence").upsert(
    {
      client_id: clientId,
      user_id: user?.id ?? null,
      user_name: user?.name ?? null,
      is_member: Boolean(user),
      current_path: currentPath,
      last_seen: new Date().toISOString(),
    },
    { onConflict: "client_id" }
  );

  if (body?.path) {
    const meta = resolveClientMeta(request);
    await Promise.all([
      supabase.from("page_views").insert({ path: currentPath }),
      supabase.rpc("record_visitor", {
        p_ip: meta.ip,
        p_country: meta.country,
        p_city: meta.city,
        p_path: currentPath,
        p_ua: meta.ua,
      }),
    ]);
  }

  return NextResponse.json(await getCounts());
}
