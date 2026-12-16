"use client";

import { useEffect, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Edit3,
  FlaskConical,
  Loader2,
  Plus,
  Power,
  Trash2,
  XCircle,
} from "lucide-react";

interface AiPoolRow {
  id: string;
  name: string;
  type: "openai-compatible" | "gemini";
  baseUrl: string;
  apiKey: string;
  maskedKey: string;
  model: string;
  enabled: boolean;
  priority: number;
  lastStatus?: "ok" | "error" | "untested";
  lastLatencyMs?: number;
  lastError?: string;
}

const PRESETS = [
  {
    label: "Bansos.Gratis",
    name: "Bansos.Gratis",
    type: "openai-compatible" as const,
    baseUrl: "https://bansos.gratis/v1",
    model: "deepseek-v4.1-flash-1017",
  },
  {
    label: "Groq",
    name: "Groq Cloud",
    type: "openai-compatible" as const,
    baseUrl: "https://api.groq.com/openai/v1",
    model: "llama-3.3-70b-versatile",
  },
  {
    label: "Google Gemini",
    name: "Google Gemini",
    type: "gemini" as const,
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    model: "gemini-2.5-flash",
  },
  {
    label: "OpenRouter",
    name: "OpenRouter",
    type: "openai-compatible" as const,
    baseUrl: "https://openrouter.ai/api/v1",
    model: "google/gemini-2.0-flash-001",
  },
];

const QUICK_MODELS = [
  "deepseek-v4.1-flash-1017",
  "gemini-4-carbon",
  "claude-fable-5.2",
  "gpt-6.2-astra",
  "qwen4-max",
  "llama-3.3-70b-versatile",
  "gemini-2.5-flash",
];

export function AiPoolManager({ onToast }: { onToast: (msg: string) => void }) {
  const [providers, setProviders] = useState<AiPoolRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [formTestResult, setFormTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("Bansos.Gratis (Custom)");
  const [type, setType] = useState<"openai-compatible" | "gemini">("openai-compatible");
  const [baseUrl, setBaseUrl] = useState("https://bansos.gratis/v1");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("deepseek-v4.1-flash-1017");
  const [priority, setPriority] = useState(1);

  const loadPool = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ai-providers", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { providers: AiPoolRow[] };
        setProviders(data.providers ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(() => void loadPool(), 0);
    return () => window.clearTimeout(t);
  }, []);

  const resetForm = () => {
    setEditId(undefined);
    setName("Bansos.Gratis (Custom)");
    setType("openai-compatible");
    setBaseUrl("https://bansos.gratis/v1");
    setApiKey("");
    setModel("deepseek-v4.1-flash-1017");
    setPriority(providers.length + 1);
    setFormTestResult(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/ai-providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save",
        provider: {
          id: editId,
          name,
          type,
          baseUrl,
          apiKey,
          model,
          enabled: true,
          priority,
        },
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      providers?: AiPoolRow[];
      error?: string;
    };
    if (!res.ok) {
      onToast(data.error ?? "Lưu nguồn AI thất bại");
      return;
    }
    setProviders(data.providers ?? []);
    onToast(editId ? "Đã cập nhật nguồn AI trong bể" : "Đã thêm nguồn AI mới vào bể");
    resetForm();
  };

  const handleTestForm = async () => {
    setTestingId("form");
    setFormTestResult(null);
    try {
      const res = await fetch("/api/ai-providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test",
          provider: { name, type, baseUrl, apiKey, model, enabled: true, priority },
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        latencyMs?: number;
        reply?: string;
        error?: string;
      };
      setFormTestResult({
        ok: Boolean(data.ok),
        message: data.ok
          ? `Kết nối thành công (${data.latencyMs}ms): "${data.reply}"`
          : data.error ?? "Test key thất bại",
      });
    } finally {
      setTestingId(null);
    }
  };

  const handleTestRow = async (id: string) => {
    setTestingId(id);
    try {
      const res = await fetch("/api/ai-providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test", id }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        latencyMs?: number;
        error?: string;
        providers?: AiPoolRow[];
      };
      if (data.providers) setProviders(data.providers);
      onToast(
        data.ok
          ? `Key hoạt động tốt (${data.latencyMs}ms)`
          : `Key lỗi: ${data.error ?? "Không phản hồi"}`
      );
    } finally {
      setTestingId(null);
    }
  };

  const handleToggle = async (id: string) => {
    const res = await fetch("/api/ai-providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle", id }),
    });
    const data = (await res.json()) as { providers?: AiPoolRow[] };
    if (data.providers) setProviders(data.providers);
  };

  const handleDelete = async (id: string) => {
    const res = await fetch("/api/ai-providers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", id }),
    });
    const data = (await res.json()) as { providers?: AiPoolRow[] };
    if (data.providers) setProviders(data.providers);
    onToast("Đã xóa nguồn AI khỏi bể");
  };

  const startEdit = (row: AiPoolRow) => {
    setEditId(row.id);
    setName(row.name);
    setType(row.type);
    setBaseUrl(row.baseUrl);
    setApiKey(row.apiKey);
    setModel(row.model);
    setPriority(row.priority);
    setFormTestResult(null);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-[#1a1c26] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-white">
              <Bot className="h-5 w-5 text-[#7b93fe]" />
              {editId ? "Chỉnh sửa nguồn AI" : "Thêm nguồn AI vào bể (Failover Pool)"}
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              Hệ thống tự động gọi theo thứ tự ưu tiên và chuyển sang key/nguồn dự phòng nếu nguồn chính gặp lỗi hoặc hết quota.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setName(p.name);
                  setType(p.type);
                  setBaseUrl(p.baseUrl);
                  setModel(p.model);
                  setFormTestResult(null);
                }}
                className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-gray-200 hover:border-[#7b93fe]/50 hover:text-white"
              >
                + {p.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="mt-4 grid gap-3 md:grid-cols-2">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên hiển thị (VD: Groq Llama 3)"
            className="h-10 rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as "openai-compatible" | "gemini")}
            className="h-10 rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
          >
            <option value="openai-compatible">OpenAI-Compatible (Bansos.Gratis, Groq, OpenRouter)</option>
            <option value="gemini">Google Gemini REST API</option>
          </select>

          <input
            type="url"
            required
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="Base URL (VD: https://bansos.gratis/v1)"
            className="h-10 rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
          />
          <input
            type="text"
            required
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="API Key (sk-... hoặc AIza... / gsk_...)"
            className="h-10 rounded-xl border border-white/15 bg-[#14151c] px-3.5 font-mono text-xs text-white focus:border-[#7b93fe] focus:outline-none"
          />

          <div className="space-y-1.5">
            <input
              type="text"
              required
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Tên Model (VD: deepseek-v4.1-flash-1017)"
              className="h-10 w-full rounded-xl border border-white/15 bg-[#14151c] px-3.5 font-mono text-xs text-white focus:border-[#7b93fe] focus:outline-none"
            />
            <div className="flex flex-wrap gap-1">
              {QUICK_MODELS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModel(m)}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-mono ${
                    model === m
                      ? "bg-[#7b93fe] text-[#0d0f1a] font-bold"
                      : "bg-white/5 text-gray-400 hover:text-white"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-2">
            <input
              type="number"
              min={1}
              max={99}
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value) || 1)}
              className="h-10 w-24 rounded-xl border border-white/15 bg-[#14151c] px-3 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
              title="Độ ưu tiên (1 chạy trước)"
            />
            <button
              type="button"
              disabled={testingId === "form" || !apiKey}
              onClick={() => void handleTestForm()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
            >
              {testingId === "form" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FlaskConical className="h-3.5 w-3.5" />
              )}
              Test Key
            </button>
            <button
              type="submit"
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#7b93fe] px-4 text-xs font-extrabold text-[#0d0f1a] hover:bg-[#93a7ff]"
            >
              <Plus className="h-4 w-4" />
              {editId ? "Cập nhật bể" : "Thêm vào bể"}
            </button>
            {editId ? (
              <button
                type="button"
                onClick={resetForm}
                className="h-10 rounded-xl border border-white/15 px-3 text-xs text-gray-300 hover:bg-white/5"
              >
                Hủy
              </button>
            ) : null}
          </div>
        </form>

        {formTestResult ? (
          <div
            className={`mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
              formTestResult.ok
                ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-200"
                : "border-rose-500/30 bg-rose-500/15 text-rose-200"
            }`}
          >
            {formTestResult.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{formTestResult.message}</span>
          </div>
        ) : null}
      </div>

      {/* Pool List */}
      <div className="rounded-2xl border border-white/10 bg-[#1a1c26] p-5">
        <h3 className="font-display text-sm font-extrabold text-white">
          Danh sách nguồn AI trong bể ({providers.length})
        </h3>
        {loading ? (
          <p className="mt-4 text-xs text-gray-400">Đang tải danh sách bể AI...</p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {providers.map((row) => (
              <div
                key={row.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 md:flex-row md:items-center ${
                  row.enabled
                    ? "border-white/10 bg-[#14151c]"
                    : "border-white/5 bg-[#14151c]/50 opacity-60"
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#7b93fe]/20 px-1.5 py-0.5 text-[10px] font-extrabold text-[#9ea8ff]">
                      #{row.priority}
                    </span>
                    <span className="text-sm font-bold text-white">{row.name}</span>
                    <span className="rounded bg-white/5 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                      {row.model}
                    </span>
                    {row.lastStatus === "ok" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        OK · {row.lastLatencyMs}ms
                      </span>
                    ) : row.lastStatus === "error" ? (
                      <span
                        title={row.lastError}
                        className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-300"
                      >
                        <XCircle className="h-3 w-3" />
                        Lỗi
                      </span>
                    ) : null}
                  </div>
                  <p className="truncate font-mono text-[11px] text-gray-400">
                    {row.baseUrl} · Key: {row.maskedKey}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={testingId === row.id}
                    onClick={() => void handleTestRow(row.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/20"
                  >
                    {testingId === row.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <FlaskConical className="h-3.5 w-3.5" />
                    )}
                    Test
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggle(row.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 text-[11px] font-semibold text-gray-200 hover:bg-white/10"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {row.enabled ? "Tắt" : "Bật"}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(row)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 text-[11px] font-semibold text-gray-200 hover:bg-white/10"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(row.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
