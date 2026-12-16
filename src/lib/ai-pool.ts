import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AiProviderType = "openai-compatible" | "gemini";

export interface AiProviderConfig {
  id: string;
  name: string;
  type: AiProviderType;
  baseUrl: string;
  apiKey: string;
  model: string;
  enabled: boolean;
  priority: number;
  lastStatus?: "ok" | "error" | "untested";
  lastLatencyMs?: number;
  lastError?: string;
}

const POOL_SETTING_KEY = "ai_providers_pool";
const LOCAL_POOL_FILE = path.join(process.cwd(), ".dux-ai-pool.json");

function buildDefaultPool(): AiProviderConfig[] {
  const defaults: AiProviderConfig[] = [
    {
      id: "bansos-gemini",
      name: "Bansos.Gratis (Gemini 4 Carbon)",
      type: "openai-compatible",
      baseUrl: "https://bansos.gratis/v1",
      apiKey: "sk-RqLmizZDgdIPk7SU9AsHwOknJlQSjCfPEHcDQPNCUTmy20Oc",
      model: "gemini-4-carbon",
      enabled: true,
      priority: 1,
      lastStatus: "untested",
    },
    {
      id: "bansos-deepseek",
      name: "Bansos.Gratis (DeepSeek Flash)",
      type: "openai-compatible",
      baseUrl: "https://bansos.gratis/v1",
      apiKey: "sk-RqLmizZDgdIPk7SU9AsHwOknJlQSjCfPEHcDQPNCUTmy20Oc",
      model: "deepseek-v4.1-flash-1017",
      enabled: true,
      priority: 2,
      lastStatus: "untested",
    },
  ];

  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    defaults.push({
      id: "groq-default",
      name: "Groq (Llama 3.3 70B)",
      type: "openai-compatible",
      baseUrl: "https://api.groq.com/openai/v1",
      apiKey: groqKey,
      model: "llama-3.3-70b-versatile",
      enabled: true,
      priority: 3,
      lastStatus: "untested",
    });
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    defaults.push({
      id: "gemini-default",
      name: "Google Gemini 2.5 Flash",
      type: "gemini",
      baseUrl: "https://generativelanguage.googleapis.com/v1beta",
      apiKey: geminiKey,
      model: "gemini-2.5-flash",
      enabled: true,
      priority: 4,
      lastStatus: "untested",
    });
  }

  return defaults;
}

export function maskApiKey(key: string): string {
  const clean = key.trim();
  if (clean.length <= 10) return "••••••••";
  return `${clean.slice(0, 6)}••••••${clean.slice(-4)}`;
}

export async function loadAiPool(): Promise<AiProviderConfig[]> {
  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", POOL_SETTING_KEY)
        .maybeSingle();
      if (data?.value) {
        const parsed = JSON.parse(data.value) as unknown;
        if (Array.isArray(parsed) && parsed.length > 0) {
          return (parsed as AiProviderConfig[]).sort((a, b) => a.priority - b.priority);
        }
      }
    }
  } catch {
    // Fall back to local file or default seed
  }

  try {
    const raw = await fs.readFile(LOCAL_POOL_FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return (parsed as AiProviderConfig[]).sort((a, b) => a.priority - b.priority);
    }
  } catch {
    // File not created yet
  }

  return buildDefaultPool();
}

export async function saveAiPool(pool: AiProviderConfig[]): Promise<void> {
  const sorted = [...pool].sort((a, b) => a.priority - b.priority);
  const serialized = JSON.stringify(sorted, null, 2);

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.from("site_settings").upsert({
      key: POOL_SETTING_KEY,
      value: serialized,
    });
    return;
  }

  await fs.writeFile(LOCAL_POOL_FILE, serialized, "utf8");
}

export function makeProviderId(): string {
  return `ai-${crypto.randomBytes(4).toString("hex")}`;
}

export async function callAiProvider(
  provider: Pick<AiProviderConfig, "type" | "baseUrl" | "apiKey" | "model">,
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 320,
  timeoutMs = 7500
): Promise<{ ok: boolean; text?: string; latencyMs: number; error?: string }> {
  const started = Date.now();
  const baseUrl = provider.baseUrl.trim().replace(/\/+$/, "");
  const apiKey = provider.apiKey.trim();
  const model = provider.model.trim();

  if (!apiKey || !model || !baseUrl) {
    return {
      ok: false,
      latencyMs: Date.now() - started,
      error: "Thiếu Base URL, API Key hoặc Model.",
    };
  }

  try {
    if (provider.type === "gemini") {
      const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: maxTokens,
          },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });

      const latencyMs = Date.now() - started;
      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        return {
          ok: false,
          latencyMs,
          error: `HTTP ${res.status}: ${errText.slice(0, 140)}`,
        };
      }
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!text) {
        return { ok: false, latencyMs, error: "Phản hồi rỗng từ Gemini." };
      }
      return { ok: true, text, latencyMs };
    }

    // OpenAI-compatible (Bansos.Gratis, Groq, OpenRouter, OpenAI, etc.)
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.7,
        max_tokens: maxTokens,
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    const latencyMs = Date.now() - started;
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return {
        ok: false,
        latencyMs,
        error: `HTTP ${res.status}: ${errText.slice(0, 140)}`,
      };
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) {
      return { ok: false, latencyMs, error: "Phản hồi rỗng từ API." };
    }
    return { ok: true, text, latencyMs };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message : "Lỗi kết nối mạng",
    };
  }
}

export async function generateWithAiPool(
  systemPrompt: string,
  userPrompt: string
): Promise<{
  text: string;
  providerName: string;
  model: string;
  latencyMs: number;
} | null> {
  const pool = await loadAiPool();
  const active = pool.filter((p) => p.enabled && p.apiKey.trim().length > 0);
  if (active.length === 0) return null;

  // Race top 2 priority providers in parallel for fast response
  const topBatch = active.slice(0, 2);
  try {
    return await Promise.any(
      topBatch.map(async (provider) => {
        const res = await callAiProvider(provider, systemPrompt, userPrompt, 260, 7500);
        if (!res.ok || !res.text) throw new Error(res.error ?? "failed");
        return {
          text: res.text,
          providerName: provider.name,
          model: provider.model,
          latencyMs: res.latencyMs,
        };
      })
    );
  } catch {
    // Fall back sequentially through any remaining providers
  }

  for (const provider of active.slice(2)) {
    const res = await callAiProvider(provider, systemPrompt, userPrompt, 260, 7500);
    if (res.ok && res.text) {
      return {
        text: res.text,
        providerName: provider.name,
        model: provider.model,
        latencyMs: res.latencyMs,
      };
    }
  }
  return null;
}
