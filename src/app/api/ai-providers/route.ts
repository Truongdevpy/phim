import { NextResponse } from "next/server";
import { z } from "zod";
import {
  callAiProvider,
  loadAiPool,
  makeProviderId,
  maskApiKey,
  saveAiPool,
  type AiProviderConfig,
} from "@/lib/ai-pool";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const ProviderInputSchema = z.object({
  id: z.string().trim().max(64).optional(),
  name: z.string().trim().min(1).max(80),
  type: z.enum(["openai-compatible", "gemini"]),
  baseUrl: z.string().trim().url("Base URL không hợp lệ").max(260),
  apiKey: z.string().trim().min(4, "API Key quá ngắn").max(300),
  model: z.string().trim().min(1).max(120),
  enabled: z.boolean().default(true),
  priority: z.coerce.number().int().min(1).max(99).default(1),
});

async function authorizeAdmin(): Promise<NextResponse | null> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
  }
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Chỉ Admin mới có quyền" }, { status: 403 });
  }
  return null;
}

function serializeForClient(pool: AiProviderConfig[]) {
  return pool.map((p) => ({
    ...p,
    maskedKey: maskApiKey(p.apiKey),
  }));
}

export async function GET() {
  const deny = await authorizeAdmin();
  if (deny) return deny;

  const pool = await loadAiPool();
  return NextResponse.json(
    { providers: serializeForClient(pool) },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const deny = await authorizeAdmin();
  if (deny) return deny;

  const body = (await request.json().catch(() => null)) as {
    action?: "save" | "delete" | "toggle" | "test";
    provider?: unknown;
    id?: string;
  } | null;

  if (!body?.action) {
    return NextResponse.json({ error: "Thiếu action" }, { status: 400 });
  }

  const pool = await loadAiPool();

  if (body.action === "save") {
    const parsed = ProviderInputSchema.safeParse(body.provider);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu nguồn AI không hợp lệ" },
        { status: 400 }
      );
    }
    const input = parsed.data;
    const id = input.id?.trim() || makeProviderId();
    const existingIdx = pool.findIndex((p) => p.id === id);

    const record: AiProviderConfig = {
      id,
      name: input.name,
      type: input.type,
      baseUrl: input.baseUrl.replace(/\/+$/, ""),
      apiKey: input.apiKey,
      model: input.model,
      enabled: input.enabled,
      priority: input.priority,
      lastStatus: existingIdx >= 0 ? pool[existingIdx].lastStatus : "untested",
      lastLatencyMs: existingIdx >= 0 ? pool[existingIdx].lastLatencyMs : undefined,
      lastError: existingIdx >= 0 ? pool[existingIdx].lastError : undefined,
    };

    const nextPool =
      existingIdx >= 0
        ? pool.map((p, idx) => (idx === existingIdx ? record : p))
        : [...pool, record];

    await saveAiPool(nextPool);
    return NextResponse.json({ ok: true, providers: serializeForClient(nextPool) });
  }

  if (body.action === "delete") {
    const id = (body.id ?? "").trim();
    const nextPool = pool.filter((p) => p.id !== id);
    await saveAiPool(nextPool);
    return NextResponse.json({ ok: true, providers: serializeForClient(nextPool) });
  }

  if (body.action === "toggle") {
    const id = (body.id ?? "").trim();
    const nextPool = pool.map((p) =>
      p.id === id ? { ...p, enabled: !p.enabled } : p
    );
    await saveAiPool(nextPool);
    return NextResponse.json({ ok: true, providers: serializeForClient(nextPool) });
  }

  if (body.action === "test") {
    const ip = getClientIp(request);
    const rl = await checkRateLimit(`ai-test:${ip}`, 20, 60);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Test key quá nhanh, vui lòng đợi chút." },
        { status: 429 }
      );
    }

    const id = (body.id ?? "").trim();
    let target = id ? pool.find((p) => p.id === id) : undefined;

    if (!target && body.provider) {
      const parsed = ProviderInputSchema.safeParse(body.provider);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Dữ liệu test không hợp lệ" },
          { status: 400 }
        );
      }
      target = {
        id: "adhoc",
        ...parsed.data,
      };
    }

    if (!target) {
      return NextResponse.json({ error: "Không tìm thấy nguồn AI để test" }, { status: 404 });
    }

    const res = await callAiProvider(
      target,
      "Reply concisely.",
      "Say OK",
      24
    );

    if (id && pool.some((p) => p.id === id)) {
      const updatedPool = pool.map((p) =>
        p.id === id
          ? {
              ...p,
              lastStatus: res.ok ? ("ok" as const) : ("error" as const),
              lastLatencyMs: res.latencyMs,
              lastError: res.error,
            }
          : p
      );
      await saveAiPool(updatedPool);
      return NextResponse.json({
        ok: res.ok,
        latencyMs: res.latencyMs,
        reply: res.text,
        error: res.error,
        providers: serializeForClient(updatedPool),
      });
    }

    return NextResponse.json({
      ok: res.ok,
      latencyMs: res.latencyMs,
      reply: res.text,
      error: res.error,
    });
  }

  return NextResponse.json({ error: "Action không hợp lệ" }, { status: 400 });
}
