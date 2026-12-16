"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mic, Send, Sparkles, X } from "lucide-react";

interface AiRecommendation {
  slug: string;
  title: string;
  originalTitle: string;
  image: string;
  year: string;
  badges: string[];
  rating: string;
}

interface AiMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  recommendations?: AiRecommendation[];
}

const QUICK_CHIPS = [
  { emoji: "🔥", label: "Phim mới 2026", prompt: "phim mới 2026" },
  { emoji: "🇰🇷", label: "Kinh dị Hàn Quốc", prompt: "kinh dị Hàn Quốc" },
  { emoji: "🐉", label: "Cổ trang Trung Quốc", prompt: "cổ trang Trung Quốc" },
  { emoji: "🎌", label: "Anime Conan", prompt: "Conan" },
  { emoji: "🇻🇳", label: "Phim Việt Nam", prompt: "Việt Nam" },
];

export function AiAssistantWidget({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const [messages, setMessages] = useState<AiMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Xin chào! Mình là Trợ lý PhimMoi ✨ Hỏi mình bất kỳ phim nào (ví dụ: 'tìm phim kinh dị Hàn Quốc' hoặc 'Conan'), mình sẽ tìm trực tiếp từ kho phim thật để bạn bấm xem ngay!",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(1);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

  if (!open) return null;

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${seqRef.current++}`, role: "user", text: trimmed },
    ]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed, currentPath: pathname }),
      });
      const data = (await res.json()) as {
        reply?: string;
        recommendations?: AiRecommendation[];
      };

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${seqRef.current++}`,
          role: "assistant",
          text: data.reply ?? "Đây là các phim thật vừa tìm thấy trên PhimMoi:",
          recommendations: data.recommendations,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${seqRef.current++}`,
          role: "assistant",
          text: "Kết nối tạm gián đoạn, bạn thử hỏi lại giúp mình nhé!",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Trợ lý PhimMoi"
      className="animate-aura-pop-in fixed bottom-20 right-3 z-[130] flex h-[540px] w-[380px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151823]/95 shadow-[0_24px_64px_rgba(0,0,0,0.75)] backdrop-blur-2xl md:bottom-22 md:right-6"
    >
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#1a1e2e]/90 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-[#ec4899] via-[#7b93fe] to-[#22d3ee] p-[2px]">
            <div className="flex h-full w-full items-center justify-center rounded-full bg-[#151823]">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
          </div>
          <div>
            <h3 className="font-display text-sm font-extrabold text-white">
              Trợ lý PhimMoi
            </h3>
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Trợ lý AI + Tìm phim trực tiếp
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Đóng Trợ lý AI"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="no-scrollbar flex-1 space-y-3.5 overflow-y-auto bg-gradient-to-b from-[#151823] via-[#131722] to-[#11141d] p-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-2.5 ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {msg.role === "assistant" ? (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#1e2336]">
                <Sparkles className="h-4 w-4 text-[#f9b538]" />
              </div>
            ) : null}

            <div className="max-w-[82%] space-y-2.5">
              <div
                className={`rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                  msg.role === "user"
                    ? "bg-[#2563eb] text-white"
                    : "border border-white/[0.06] bg-[#222738] text-gray-100"
                }`}
              >
                {msg.text}
              </div>

              {msg.recommendations && msg.recommendations.length > 0 ? (
                <div className="space-y-2">
                  {msg.recommendations.map((rec) => (
                    <Link
                      key={rec.slug}
                      href={`/xem-phim/${rec.slug}`}
                      onClick={onClose}
                      className="group flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#1c2131] p-2 transition hover:border-[#7b93fe]/60 hover:bg-[#23293d]"
                    >
                      {rec.image ? (
                        <img
                          src={rec.image}
                          alt={rec.title}
                          className="h-12 w-20 shrink-0 rounded-lg object-cover"
                        />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-white group-hover:text-[#7b93fe]">
                          {rec.title}
                        </p>
                        <p className="truncate text-[10px] text-gray-400">
                          {rec.year} • {rec.badges.join(" · ")}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        ))}

        {loading ? (
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#1e2336]">
              <Sparkles className="h-4 w-4 animate-spin text-[#f9b538]" />
            </div>
            <div className="rounded-2xl border border-white/[0.06] bg-[#222738] px-3.5 py-2 text-xs text-gray-400">
              Đang tìm phim thật trên KKPhim &amp; NguonC...
            </div>
          </div>
        ) : null}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-white/[0.08] bg-[#161925] p-3">
        <div className="no-scrollbar mb-2.5 flex gap-2 overflow-x-auto pb-0.5">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => void sendPrompt(chip.prompt)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-[#212637] px-3 py-1.5 text-xs font-semibold text-gray-100 transition hover:border-[#7b93fe]/60 hover:bg-[#2a3147]"
            >
              <span>{chip.emoji}</span>
              {chip.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendPrompt(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Hỏi phim theo thể loại, tên phim, quốc gia..."
            className="h-10 flex-1 rounded-full border border-white/10 bg-[#1f2433] px-4 text-xs text-white placeholder:text-gray-400 focus:border-[#7b93fe] focus:outline-none"
          />
          <button
            type="button"
            aria-label="Gợi ý nhanh"
            onClick={() => setInput("Tìm phim kinh dị Hàn Quốc hay")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#1f2433] text-gray-300 transition hover:bg-white/10 hover:text-white"
          >
            <Mic className="h-4 w-4" />
          </button>
          <button
            type="submit"
            aria-label="Gửi tin nhắn"
            disabled={loading}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-white shadow-lg transition hover:bg-[#3b82f6] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
