"use client";

import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { Loader2, Pause, Play, Plus, Send, Users } from "lucide-react";
import { AuraFlixChrome } from "@/components/sites/auraflix/AuraFlixChrome";
import type { MovieItem } from "@/components/sites/auraflix/data";
import type { MovieSourceServer } from "@/lib/movie-api";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

interface WatchRoom {
  id: string;
  title: string;
  host_name: string;
  movie_slug: string;
  movie_title: string;
  episode_idx: number;
  is_playing: boolean | number;
  playback_time: number;
}

interface RoomMessage {
  id: string;
  user: string;
  role: string;
  time: string;
  text?: string;
}

export default function WatchTogetherPage() {
  const [rooms, setRooms] = useState<WatchRoom[]>([]);
  const [activeRoom, setActiveRoom] = useState<WatchRoom | null>(null);
  const [servers, setServers] = useState<MovieSourceServer[]>([]);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatSending, setChatSending] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchHits, setSearchHits] = useState<MovieItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [serverIdx, setServerIdx] = useState(0);
  const [useEmbedFallback, setUseEmbedFallback] = useState(false);
  const [playerNotice, setPlayerNotice] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const loadRooms = async () => {
    const res = await fetch("/api/rooms", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { rooms: WatchRoom[] };
      setRooms(data.rooms ?? []);
    }
  };

  useEffect(() => {
    const id = window.setTimeout(() => void loadRooms(), 0);
    return () => window.clearTimeout(id);
  }, []);

  // Poll active room playback state + room chat every 2.5s
  const activeRoomId = activeRoom?.id;
  const activeMovieSlug = activeRoom?.movie_slug;

  useEffect(() => {
    if (!activeRoomId || !activeMovieSlug) return;
    let active = true;

    const loadMovie = async () => {
      const res = await fetch(`/api/movies/${encodeURIComponent(activeMovieSlug)}`);
      if (res.ok && active) {
        const data = (await res.json()) as { servers: MovieSourceServer[] };
        setServers(data.servers ?? []);
      }
    };
    void loadMovie();

    const syncPoll = async () => {
      try {
        const [rRes, cRes] = await Promise.all([
          fetch(`/api/rooms?id=${encodeURIComponent(activeRoomId)}`, { cache: "no-store" }),
          fetch(`/api/chat?roomId=room-${encodeURIComponent(activeRoomId)}`, { cache: "no-store" }),
        ]);
        if (rRes.ok && active) {
          const rd = (await rRes.json()) as { room: WatchRoom };
          setActiveRoom(rd.room);
          const v = videoRef.current;
          if (v && Math.abs(v.currentTime - rd.room.playback_time) > 3) {
            v.currentTime = rd.room.playback_time;
          }
          if (v) {
            if (rd.room.is_playing && v.paused) void v.play().catch(() => {});
            if (!rd.room.is_playing && !v.paused) v.pause();
          }
        }
        if (cRes.ok && active) {
          const cd = (await cRes.json()) as { messages: RoomMessage[] };
          setMessages(cd.messages ?? []);
        }
      } catch {
        // ignore
      }
    };
    const initId = window.setTimeout(() => void syncPoll(), 0);
    const timer = window.setInterval(() => void syncPoll(), 2500);
    return () => {
      active = false;
      window.clearTimeout(initId);
      window.clearInterval(timer);
    };
  }, [activeRoomId, activeMovieSlug]);

  const activeServer = servers[serverIdx] ?? servers[0] ?? null;
  const activeEpisode = activeServer?.episodes[activeRoom?.episode_idx ?? 0] ?? activeServer?.episodes[0] ?? null;
  const m3u8Url = useEmbedFallback ? undefined : activeEpisode?.m3u8;
  const embedUrl = activeEpisode?.embed;

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !m3u8Url) return;
    const proxied = `/api/proxy-m3u8?url=${encodeURIComponent(m3u8Url)}`;
    let hls: Hls | null = null;
    if (Hls.isSupported()) {
      hls = new Hls({ enableWorker: true });
      hls.loadSource(proxied);
      hls.attachMedia(v);
      hls.on(Hls.Events.ERROR, (_ev, data) => {
        if (!data.fatal) return;
        if (serverIdx + 1 < servers.length) {
          setServerIdx((idx) => idx + 1);
          setPlayerNotice("Server hiện tại lỗi — đã tự động chuyển sang server dự phòng.");
        } else if (embedUrl) {
          setUseEmbedFallback(true);
          setPlayerNotice("Luồng HLS lỗi — đã tự động chuyển sang Embed Player.");
        }
      });
    } else if (v.canPlayType("application/vnd.apple.mpegurl")) {
      v.src = proxied;
    }
    return () => hls?.destroy();
  }, [m3u8Url, serverIdx, servers.length, embedUrl]);

  const handleSearchMovies = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    const res = await fetch(`/api/search?q=${encodeURIComponent(searchTerm.trim())}`);
    if (res.ok) {
      const data = (await res.json()) as { items: MovieItem[] };
      setSearchHits(data.items ?? []);
    }
  };

  const handleCreateRoom = async (movie: MovieItem) => {
    setErrorMsg(null);
    const res = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create",
        movieSlug: movie.slug,
        movieTitle: movie.title,
        moviePoster: movie.poster || movie.image,
      }),
    });
    const data = (await res.json()) as { room?: WatchRoom; error?: string };
    if (!res.ok || !data.room) {
      setErrorMsg(data.error ?? "Cần đăng nhập để tạo phòng Xem Chung");
      return;
    }
    setActiveRoom(data.room);
    void loadRooms();
  };

  const pushPlaybackSync = async (isPlaying: boolean) => {
    if (!activeRoom) return;
    const currentTime = videoRef.current?.currentTime ?? activeRoom.playback_time;
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      void supabase.channel(`room-${activeRoom.id}`).send({
        type: "broadcast",
        event: "playback",
        payload: { isPlaying, playbackTime: currentTime },
      });
    }
    await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "sync",
        roomId: activeRoom.id,
        isPlaying,
        playbackTime: currentTime,
      }),
    });
  };

  const sendRoomChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !chatInput.trim() || chatSending) return;
    setChatSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: `room-${activeRoom.id}`,
          type: "text",
          text: chatInput.trim(),
        }),
      });
      if (res.ok) setChatInput("");
      else setErrorMsg("Đăng nhập để chat trong phòng Xem Chung");
    } finally {
      setChatSending(false);
    }
  };

  return (
    <AuraFlixChrome>
      <div className="af-section-frame pt-24 pb-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 font-display text-2xl font-black text-white md:text-3xl">
              <Users className="h-6 w-6 text-[#7b93fe]" />
              Phòng Xem Chung (Đồng bộ Realtime)
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Tạo phòng thật từ kho phim KKPhim/NguonC, đồng bộ Play/Pause/Tua và chat nhóm lưu trực tiếp vào DB.
            </p>
          </div>
        </div>

        {errorMsg ? (
          <p className="mb-4 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2.5 text-xs text-amber-200">
            {errorMsg}
          </p>
        ) : null}

        {activeRoom ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-8">
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-black">
                {(useEmbedFallback || !m3u8Url) && embedUrl ? (
                  <iframe
                    src={embedUrl}
                    title={activeRoom.title}
                    allowFullScreen
                    className="aspect-video w-full border-0"
                  />
                ) : (
                  <video
                    ref={videoRef}
                    controls
                    playsInline
                    onPlay={() => void pushPlaybackSync(true)}
                    onPause={() => void pushPlaybackSync(false)}
                    onSeeked={() => void pushPlaybackSync(!videoRef.current?.paused)}
                    className="aspect-video w-full"
                  />
                )}
              </div>
              {playerNotice ? (
                <p className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  {playerNotice}
                </p>
              ) : null}
              {servers.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {servers.map((srv, idx) => (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => {
                        setServerIdx(idx);
                        setUseEmbedFallback(false);
                        setPlayerNotice(null);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        serverIdx === idx && !useEmbedFallback
                          ? "bg-[#7b93fe] text-[#0d0f1a]"
                          : "border border-white/15 bg-white/5 text-gray-300"
                      }`}
                    >
                      {srv.serverName}
                    </button>
                  ))}
                  {embedUrl ? (
                    <button
                      type="button"
                      onClick={() => {
                        setUseEmbedFallback(true);
                        setPlayerNotice(null);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        useEmbedFallback
                          ? "bg-[#f9b538] text-[#140e06]"
                          : "border border-white/15 bg-white/5 text-gray-300"
                      }`}
                    >
                      Embed Player
                    </button>
                  ) : null}
                </div>
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1a2030] px-4 py-3 text-xs">
                <div>
                  <p className="font-bold text-white">{activeRoom.title}</p>
                  <p className="text-gray-400">Chủ phòng: {activeRoom.host_name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void pushPlaybackSync(true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#7b93fe] px-3 py-1.5 font-bold text-[#0d0f1a]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" /> Đồng bộ Phát
                  </button>
                  <button
                    type="button"
                    onClick={() => void pushPlaybackSync(false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-bold text-white"
                  >
                    <Pause className="h-3.5 w-3.5" /> Tạm dừng
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoom(null)}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-gray-300"
                  >
                    Rời phòng
                  </button>
                </div>
              </div>
            </div>

            <div className="flex h-[460px] flex-col rounded-2xl border border-white/10 bg-[#1a2030] p-4 lg:col-span-4">
              <h2 className="border-b border-white/10 pb-2 text-sm font-extrabold text-white">
                Chat Phòng ({messages.length})
              </h2>
              <div className="no-scrollbar flex-1 space-y-2.5 overflow-y-auto py-3 text-xs">
                {messages.map((m) => (
                  <div key={m.id} className="rounded-xl bg-[#14151c] p-2.5">
                    <span className="font-bold text-[#7b93fe]">{m.user}</span>{" "}
                    <span className="text-[10px] text-gray-500">{m.time}</span>
                    <p className="mt-0.5 text-gray-200">{m.text}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={(e) => void sendRoomChat(e)} className="flex gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Nhắn với mọi người trong phòng..."
                  className="h-9 flex-1 rounded-xl border border-white/15 bg-[#14151c] px-3 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={chatSending || !chatInput.trim()}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                    chatSending
                      ? "cursor-wait bg-[#7b93fe]/50 text-[#0d0f1a]"
                      : !chatInput.trim()
                        ? "cursor-not-allowed bg-white/10 text-gray-500"
                        : "bg-[#7b93fe] text-[#0d0f1a]"
                  }`}
                >
                  {chatSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Create Room by Searching Live Movie */}
            <div className="rounded-2xl border border-white/10 bg-[#1a2030] p-5 lg:col-span-5">
              <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-white">
                <Plus className="h-4 w-4 text-[#7b93fe]" />
                Tạo phòng Xem Chung mới
              </h2>
              <form onSubmit={(e) => void handleSearchMovies(e)} className="mt-3 flex gap-2">
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm phim thật để chiếu (VD: Conan, One Piece)..."
                  className="h-10 flex-1 rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white"
                />
                <button
                  type="submit"
                  className="h-10 rounded-xl bg-[#7b93fe] px-4 text-xs font-bold text-[#0d0f1a]"
                >
                  Tìm
                </button>
              </form>
              <div className="mt-4 space-y-2">
                {searchHits.slice(0, 5).map((m) => (
                  <div
                    key={m.slug}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#14151c] p-2.5 text-xs"
                  >
                    <span className="truncate font-bold text-white">{m.title}</span>
                    <button
                      type="button"
                      onClick={() => void handleCreateRoom(m)}
                      className="shrink-0 rounded-lg bg-[#f9b538] px-3 py-1 font-extrabold text-[#140e06]"
                    >
                      Tạo phòng
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Rooms List */}
            <div className="rounded-2xl border border-white/10 bg-[#1a2030] p-5 lg:col-span-7">
              <h2 className="mb-4 font-display text-base font-extrabold text-white">
                Phòng đang mở ({rooms.length})
              </h2>
              {rooms.length === 0 ? (
                <p className="text-xs text-gray-400">
                  Chưa có phòng nào. Hãy tìm phim bên trái và tạo phòng đầu tiên!
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {rooms.map((room) => (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => setActiveRoom(room)}
                      className="rounded-xl border border-white/10 bg-[#14151c] p-4 text-left transition hover:border-[#7b93fe]"
                    >
                      <p className="font-bold text-white">{room.title}</p>
                      <p className="mt-1 text-xs text-gray-400">
                        Chủ phòng: {room.host_name}
                      </p>
                      <span className="mt-2 inline-block rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                        Vào xem ngay
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AuraFlixChrome>
  );
}
