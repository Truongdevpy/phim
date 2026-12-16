"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Film,
  Loader2,
  Lock,
  MessageCircle,
  Pin,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { IconLogIn } from "@/components/icons/AuraFlixIcons";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "member";
  exp: number;
  muted: boolean;
}

interface RealChatMessage {
  id: string;
  user: string;
  role: string;
  time: string;
  type: "text" | "watching";
  text?: string;
  movieTitle?: string;
  movieSlug?: string;
  episodeLabel?: string;
}

export function LiveChatWidget({
  open,
  onClose,
  user,
  onOpenLogin,
  roomId = "global",
  onlineTotal = 1,
  onlineMembers = 0,
  onlineGuests = 1,
}: {
  open: boolean;
  onClose: () => void;
  user: AuthUser | null;
  onOpenLogin: () => void;
  roomId?: string;
  onlineTotal?: number;
  onlineMembers?: number;
  onlineGuests?: number;
}) {
  const [messages, setMessages] = useState<RealChatMessage[]>([]);
  const [pinnedNotice, setPinnedNotice] = useState("");
  const [chatEnabled, setChatEnabled] = useState(true);
  const [muted, setMuted] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const loadChat = async () => {
      try {
        const res = await fetch(
          `/api/chat?roomId=${encodeURIComponent(roomId)}`,
          { cache: "no-store" }
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          pinnedNotice: string;
          chatEnabled?: boolean;
          messages: RealChatMessage[];
        };
        if (!active) return;
        setPinnedNotice(data.pinnedNotice);
        if (typeof data.chatEnabled === "boolean") setChatEnabled(data.chatEnabled);
        setMessages(data.messages);
      } catch {
        // ignore
      }
    };

    const supabase = createSupabaseBrowserClient();
    const chatCh = supabase
      ? supabase
          .channel(`dux-chat-${roomId}-${Math.random().toString(36).slice(2, 7)}`)
          .on(
            "postgres_changes",
            {
              event: "INSERT",
              schema: "public",
              table: "chat_messages",
              filter: `room_id=eq.${roomId}`,
            },
            () => void loadChat()
          )
          .subscribe()
      : null;

    const initId = window.setTimeout(() => void loadChat(), 0);
    const id = chatCh ? null : window.setInterval(() => void loadChat(), 3000);
    return () => {
      active = false;
      window.clearTimeout(initId);
      if (id) window.clearInterval(id);
      if (chatCh && supabase) void supabase.removeChannel(chatCh);
    };
  }, [open, roomId]);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, open]);

  if (!open) return null;

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !input.trim() || sending) return;
    setSending(true);
    setErrMsg(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId, type: "text", text: input.trim() }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        setErrMsg(d.error ?? "Không gửi được tin nhắn");
        return;
      }
      setInput("");
      const refreshed = await fetch(`/api/chat?roomId=${encodeURIComponent(roomId)}`, {
        cache: "no-store",
      });
      if (refreshed.ok) {
        const data = (await refreshed.json()) as { messages: RealChatMessage[] };
        setMessages(data.messages);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Kênh Chat Tổng"
      className="animate-aura-pop-in fixed bottom-20 right-3 z-[130] flex h-[540px] w-[380px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151823]/95 shadow-[0_24px_64px_rgba(0,0,0,0.75)] backdrop-blur-2xl md:bottom-22 md:right-6"
    >
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#1a1e2e]/90 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#23283b] text-[#7b93fe]">
            <MessageCircle className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-sm font-extrabold text-white">
              Kênh Chat Tổng
            </h3>
            <p className="flex items-center gap-1.5 text-[11px] text-gray-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="font-bold text-emerald-400">{onlineTotal} online</span>
              <span>· {onlineMembers} thành viên · {onlineGuests} khách</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={muted ? "Bật âm thanh" : "Tắt âm thanh"}
            onClick={() => setMuted((v) => !v)}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-white/10 hover:text-white"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            aria-label="Đóng Kênh Chat Tổng"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {pinnedNotice ? (
        <div className="border-b border-white/[0.06] bg-[#141722] px-3 py-2">
          <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#1d2232] px-3 py-2 text-xs">
            <Pin className="h-3.5 w-3.5 shrink-0 text-[#f9b538]" />
            <p className="truncate text-gray-200">
              <span className="font-bold text-[#f9b538]">Ghim:</span> {pinnedNotice}
            </p>
          </div>
        </div>
      ) : null}

      <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto p-3.5">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center text-xs text-gray-500">
            <p>Chưa có tin nhắn nào trong phòng.</p>
            <p className="mt-1">Hãy đăng nhập và gửi lời chào đầu tiên!</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className="flex items-start gap-2.5">
              <div className="relative mt-4 flex h-9 w-9 shrink-0 items-center justify-center">
                <span className="pointer-events-none absolute -inset-0.5 rounded-full border border-sky-400/50" />
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#4f68eb] text-[11px] font-black text-white">
                  {msg.user.slice(0, 2).toUpperCase()}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="mb-1 flex items-center gap-2">
                  <span className="truncate text-xs font-extrabold text-white">
                    {msg.user}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                      msg.role === "Admin"
                        ? "border-amber-400/50 bg-amber-400/15 text-amber-300"
                        : "border-white/15 bg-white/[0.06] text-gray-300"
                    }`}
                  >
                    {msg.role}
                  </span>
                  <span className="text-[10px] text-gray-500">{msg.time}</span>
                </div>

                {msg.type === "watching" && msg.movieSlug ? (
                  <Link
                    href={`/xem-phim/${msg.movieSlug}`}
                    onClick={onClose}
                    className="block rounded-2xl border border-white/[0.08] bg-[#1e2334] p-2.5 transition hover:border-[#7b93fe]/60"
                  >
                    <div className="flex items-center gap-3 rounded-xl bg-[#151926] p-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#222940] text-[#7b93fe]">
                        <Film className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-[#7b93fe]">
                          Đang xem phim
                        </p>
                        <p className="truncate text-xs font-extrabold text-white">
                          {msg.movieTitle}
                        </p>
                        <p className="text-[11px] text-gray-400">{msg.episodeLabel}</p>
                      </div>
                    </div>
                  </Link>
                ) : (
                  <div className="inline-block max-w-full break-words rounded-2xl border border-white/[0.06] bg-[#222738] px-3.5 py-2 text-[13px] text-gray-100">
                    {msg.text}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-white/[0.08] bg-[#161925] p-3">
        {errMsg ? (
          <p className="mb-2 text-[11px] text-rose-300">{errMsg}</p>
        ) : null}
        {!chatEnabled && user?.role !== "admin" ? (
          <div className="flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>Kênh chat đang tạm khóa bởi Quản trị viên.</span>
          </div>
        ) : !user ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1d2232] px-3 py-2">
            <div className="flex min-w-0 items-center gap-2 text-xs text-gray-400">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Khách chỉ xem tin nhắn · Đăng nhập để chat...</span>
            </div>
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#7b93fe] px-3 text-xs font-bold text-[#0d0f1a] transition hover:bg-[#c2d1fe]"
            >
              <IconLogIn className="h-3.5 w-3.5" />
              Đăng nhập
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void sendMessage(e)} className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Chat với tư cách ${user.name}...`}
              className="h-9 flex-1 rounded-full border border-white/10 bg-[#1f2433] px-3.5 text-xs text-white placeholder:text-gray-400 focus:border-[#7b93fe] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Gửi tin nhắn chat"
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                sending
                  ? "cursor-wait bg-[#7b93fe]/50 text-[#0d0f1a]"
                  : !input.trim()
                    ? "cursor-not-allowed bg-white/10 text-gray-500"
                    : "bg-[#7b93fe] text-[#0d0f1a] hover:bg-[#c2d1fe]"
              }`}
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
