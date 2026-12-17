"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  Languages,
  Lightbulb,
  Loader2,
  RefreshCw,
  SkipForward,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import type { AdItem } from "@/lib/ads";
import type { MovieSourceServer } from "@/lib/movie-api";
import { AdBannerSlot } from "./AdBannerSlot";
import { AuraFlixChrome } from "./AuraFlixChrome";
import type { MovieItem } from "./data";
import { VietsubPanel, type SubtitleCue } from "./VietsubPanel";

const HlsVideoPlayer = dynamic(() => import("./HlsVideoPlayer"), {
  ssr: false,
  loading: () => (
    <div className="flex aspect-video w-full items-center justify-center bg-[#0d0f17] text-xs text-gray-400">
      Đang tải trình phát HLS...
    </div>
  ),
});

interface DbComment {
  id: number;
  user_name: string;
  rating: number;
  text: string;
  created_at: string;
}

export function WatchPlayerView({
  movie,
  initialEpisode = 1,
  initialSeconds = 0,
  servers,
  related,
}: {
  movie: MovieItem;
  initialEpisode?: number;
  initialSeconds?: number;
  servers: MovieSourceServer[];
  related: MovieItem[];
}) {
  const [serverIdx, setServerIdx] = useState(0);
  const [currentEpIdx, setCurrentEpIdx] = useState(Math.max(0, initialEpisode - 1));
  const [epSearch, setEpSearch] = useState("");
  const [cinema3d, setCinema3d] = useState(false);
  const [lightsOff, setLightsOff] = useState(false);
  const [useEmbedFallback, setUseEmbedFallback] = useState(false);
  const [rating, setRating] = useState(5);
  const [commentText, setCommentText] = useState("");
  const [commentSending, setCommentSending] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [comments, setComments] = useState<DbComment[]>([]);
  const [failoverNotice, setFailoverNotice] = useState<string | null>(null);
  const [subOpen, setSubOpen] = useState(false);
  const [subCues, setSubCues] = useState<SubtitleCue[]>([]);
  const [liveSubText, setLiveSubText] = useState("");
  const [videoTimeSec, setVideoTimeSec] = useState(0);
  const [subSize, setSubSize] = useState<"sm" | "md" | "lg">("md");
  const [failedServers, setFailedServers] = useState<Set<number>>(new Set());
  const [reportOpen, setReportOpen] = useState(false);
  const [reportSent, setReportSent] = useState(false);
  const [prerollAd, setPrerollAd] = useState<AdItem | null>(null);
  const [prerollDone, setPrerollDone] = useState(false);
  const [prerollCountdown, setPrerollCountdown] = useState(5);
  const [autoNextCountdown, setAutoNextCountdown] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/ads?placement=player-preroll", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { ads?: AdItem[] } | null) => {
        if (!active || !d?.ads?.length) return;
        const first = d.ads[0];
        setPrerollAd(first);
        setPrerollCountdown(Math.max(0, first.skipAfterSec ?? 5));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!prerollAd || prerollDone || prerollCountdown <= 0) return;
    const t = window.setInterval(() => {
      setPrerollCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [prerollAd, prerollDone, prerollCountdown]);

  const activeServer = servers[serverIdx] ?? servers[0] ?? null;
  const activeEpisode = activeServer
    ? activeServer.episodes[currentEpIdx] ?? activeServer.episodes[0] ?? null
    : null;

  const proxiedM3u8Url = useMemo(() => {
    if (useEmbedFallback || !activeEpisode?.m3u8) return null;
    return `/api/proxy-m3u8?url=${encodeURIComponent(activeEpisode.m3u8)}`;
  }, [activeEpisode, useEmbedFallback]);

  // Load real comments from SQLite
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(
          `/api/comments?slug=${encodeURIComponent(movie.slug)}`,
          { cache: "no-store" }
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as { comments: DbComment[] };
        if (active) setComments(data.comments ?? []);
      } catch {
        // ignore
      }
    };
    const id = window.setTimeout(() => void load(), 0);
    return () => {
      active = false;
      window.clearTimeout(id);
    };
  }, [movie.slug]);

  useEffect(() => {
    if (autoNextCountdown === null) return;
    if (autoNextCountdown <= 0) {
      const t = window.setTimeout(() => {
        const nextIdx = currentEpIdx + 1;
        if (activeServer && nextIdx < activeServer.episodes.length) {
          setCurrentEpIdx(nextIdx);
          if (prerollAd) {
            setPrerollDone(false);
            setPrerollCountdown(Math.max(0, prerollAd.skipAfterSec ?? 5));
          }
        }
        setAutoNextCountdown(null);
      }, 0);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      setAutoNextCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => window.clearTimeout(t);
  }, [autoNextCountdown, currentEpIdx, activeServer, prerollAd]);

  const goToEpisode = useCallback(
    (idx: number) => {
      setAutoNextCountdown(null);
      setCurrentEpIdx(idx);
      if (prerollAd) {
        setPrerollDone(false);
        setPrerollCountdown(Math.max(0, prerollAd.skipAfterSec ?? 5));
      }
    },
    [prerollAd]
  );

  // Automatic failover: try selected server's Embed first (preserves Vietsub/Lồng Tiếng choice), then next server
  const triggerFailover = useCallback(
    (reason: string) => {
      if (activeEpisode?.embed && !useEmbedFallback) {
        setFailoverNotice(
          `${reason} — Đang phát bản Embed của ${activeServer?.serverName ?? "server này"}.`
        );
        setUseEmbedFallback(true);
        return;
      }

      const nextFailed = new Set(failedServers);
      nextFailed.add(serverIdx);
      setFailedServers(nextFailed);

      const nextIndex = servers.findIndex((_, idx) => !nextFailed.has(idx));
      if (nextIndex !== -1) {
        const target = servers[nextIndex];
        setFailoverNotice(
          `${reason} — Đang tự động chuyển sang ${target.serverName}...`
        );
        setUseEmbedFallback(false);
        setServerIdx(nextIndex);
        return;
      }

      setFailoverNotice(`${reason} — Tất cả nguồn phát hiện tạm lỗi.`);
    },
    [activeEpisode?.embed, activeServer?.serverName, failedServers, serverIdx, servers, useEmbedFallback]
  );

  const handleProgressTick = useCallback(
    (progressSec: number) => {
      void fetch("/api/library", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveProgress",
          movieSlug: movie.slug,
          movieTitle: movie.title,
          poster: movie.poster || movie.image,
          episodeIdx: currentEpIdx,
          progressSec,
        }),
      }).catch(() => {});
    },
    [currentEpIdx, movie.image, movie.poster, movie.slug, movie.title]
  );

  const episodeItems = (activeServer?.episodes ?? [])
    .map((ep, idx) => ({ idx, label: ep.name }))
    .filter((e) =>
      epSearch.trim()
        ? e.label.toLowerCase().includes(epSearch.trim().toLowerCase())
        : true
    );

  const submitErrorReport = async (reason: string) => {
    await fetch("/api/error-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        movieSlug: movie.slug,
        movieTitle: movie.title,
        episodeLabel: activeEpisode?.name ?? `Tập ${currentEpIdx + 1}`,
        serverName: activeServer?.serverName ?? "Embed/Unknown",
        reason,
      }),
    }).catch(() => {});
    setReportSent(true);
    setReportOpen(false);
    window.setTimeout(() => setReportSent(false), 3000);
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || commentSending) return;
    setCommentError(null);
    setCommentSending(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movieSlug: movie.slug,
          movieTitle: movie.title,
          rating,
          text: commentText.trim(),
        }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        setCommentError(d.error ?? "Vui lòng đăng nhập để bình luận");
        return;
      }
      setCommentText("");
      const refreshed = await fetch(
        `/api/comments?slug=${encodeURIComponent(movie.slug)}`,
        { cache: "no-store" }
      );
      if (refreshed.ok) {
        const data = (await refreshed.json()) as { comments: DbComment[] };
        setComments(data.comments ?? []);
      }
    } finally {
      setCommentSending(false);
    }
  };

  return (
    <AuraFlixChrome>
      {lightsOff ? (
        <div
          onClick={() => setLightsOff(false)}
          className="fixed inset-0 z-[55] bg-black/85 backdrop-blur-[2px]"
        />
      ) : null}

      <div className="af-section-frame pt-20 pb-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/phim/${movie.slug}`}
            className="inline-flex items-center gap-2 text-xs font-semibold text-gray-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            {movie.title}
          </Link>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#7b93fe]/20 px-3 py-1 text-[11px] font-bold text-[#c2d1fe]">
              {servers.length} server thật (KKPhim / OPhim / NguonC)
            </span>
            {activeEpisode ? (
              <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-300">
                Đang phát: {activeEpisode.name}
              </span>
            ) : null}
          </div>
        </div>

        {failoverNotice ? (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2.5 text-xs font-semibold text-amber-200">
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
              {failoverNotice}
            </span>
            <button
              type="button"
              onClick={() => setFailoverNotice(null)}
              className="text-[11px] underline"
            >
              Ẩn
            </button>
          </div>
        ) : null}

        {/* REAL VIDEO PLAYER STAGE (.m3u8 via HLS.js + /api/proxy-m3u8 OR Embed fallback) */}
        <div
          className={`relative z-[60] overflow-hidden rounded-2xl border bg-black shadow-2xl transition-all duration-500 ${
            cinema3d
              ? "border-[#7b93fe]/60 shadow-[0_0_60px_rgba(123,147,254,0.35)]"
              : "border-white/10"
          }`}
        >
          <div className="relative aspect-video w-full bg-black">
            {prerollAd && !prerollDone ? (
              <div className="relative flex h-full w-full items-center justify-center bg-[#0d0f17]">
                {/\.(mp4|webm|ogg)(\?|$)/i.test(prerollAd.mediaUrl) ? (
                  <video
                    src={prerollAd.mediaUrl}
                    autoPlay
                    muted
                    playsInline
                    onEnded={() => setPrerollDone(true)}
                    className="h-full w-full object-contain bg-black"
                  />
                ) : prerollAd.mediaUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={prerollAd.mediaUrl}
                    alt={prerollAd.title}
                    className="h-full w-full object-cover opacity-85"
                  />
                ) : null}
                <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent p-4">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-amber-400 px-2 py-0.5 text-[10px] font-black text-black">
                      {prerollAd.badgeText || "Quảng cáo"}
                    </span>
                    <span className="text-xs font-bold text-white">{prerollAd.title}</span>
                  </div>
                  <a
                    href={prerollAd.clickUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-black/60 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    Xem chi tiết
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="absolute bottom-4 right-4">
                  {prerollCountdown > 0 ? (
                    <span className="rounded-lg border border-white/20 bg-black/75 px-3.5 py-2 text-xs font-bold text-gray-200">
                      Bỏ qua quảng cáo sau {prerollCountdown}s
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPrerollDone(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#f9b538] px-4 py-2 text-xs font-extrabold text-[#140e06] shadow-lg hover:bg-[#ffbe42]"
                    >
                      Bỏ qua quảng cáo
                      <SkipForward className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ) : proxiedM3u8Url ? (
              <>
                <HlsVideoPlayer
                  src={proxiedM3u8Url}
                  poster={movie.image || movie.poster}
                  initialSeconds={initialSeconds}
                  onFatalError={triggerFailover}
                  onProgressTick={handleProgressTick}
                  onTimeUpdate={setVideoTimeSec}
                  onEnded={() => {
                    if (activeServer && currentEpIdx + 1 < activeServer.episodes.length) {
                      setAutoNextCountdown(5);
                    }
                  }}
                />
                {(() => {
                  const cueText =
                    subCues.find(
                      (c) => videoTimeSec >= c.start && videoTimeSec <= c.end
                    )?.text ?? "";
                  const displaySub = liveSubText || cueText;
                  if (!displaySub) return null;
                  const sizeCls =
                    subSize === "sm"
                      ? "text-xs sm:text-sm"
                      : subSize === "lg"
                        ? "text-base sm:text-xl"
                        : "text-sm sm:text-base";
                  return (
                    <div className="pointer-events-none absolute inset-x-4 bottom-14 z-10 flex justify-center">
                      <span
                        className={`max-w-[90%] rounded-lg bg-black/75 px-3.5 py-1.5 text-center font-bold leading-snug text-white shadow-lg [text-shadow:0_1px_3px_#000] ${sizeCls}`}
                      >
                        {displaySub}
                      </span>
                    </div>
                  );
                })()}
                {autoNextCountdown !== null &&
                activeServer &&
                currentEpIdx + 1 < activeServer.episodes.length ? (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 p-4 text-center backdrop-blur-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#9ea8ff]">
                      Tự động chuyển tập tiếp theo
                    </p>
                    <p className="mt-1 text-lg font-black text-white">
                      {activeServer.episodes[currentEpIdx + 1]?.name} trong {autoNextCountdown}s
                    </p>
                    <div className="mt-4 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => goToEpisode(currentEpIdx + 1)}
                        className="rounded-full bg-[#7b93fe] px-5 py-2 text-xs font-extrabold text-[#0d0f1a]"
                      >
                        Chuyển ngay
                      </button>
                      <button
                        type="button"
                        onClick={() => setAutoNextCountdown(null)}
                        className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                ) : null}
              </>
            ) : activeEpisode?.embed ? (
              <iframe
                src={activeEpisode.embed}
                title={movie.title}
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center text-sm text-gray-400">
                <p>Không tìm thấy luồng phát cho tập này từ KKPhim, OPhim và NguonC.</p>
                <Link
                  href="/"
                  className="mt-3 rounded-full bg-[#7b93fe] px-4 py-1.5 text-xs font-bold text-[#0d0f1a]"
                >
                  Chọn phim khác
                </Link>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#181a24] px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {servers.map((srv, idx) => (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => {
                    setServerIdx(idx);
                    setUseEmbedFallback(false);
                    setFailedServers(new Set());
                    setFailoverNotice(null);
                  }}
                  className={`rounded-lg px-3 py-1.5 font-bold transition ${
                    serverIdx === idx
                      ? "bg-[#7b93fe] text-[#0d0f1a]"
                      : srv.provider === "NguonC"
                        ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                        : "bg-white/[0.06] text-gray-300 hover:bg-white/10"
                  }`}
                >
                  {srv.serverName}
                </button>
              ))}
              {activeEpisode?.embed ? (
                <button
                  type="button"
                  onClick={() => setUseEmbedFallback((v) => !v)}
                  className={`rounded-lg px-3 py-1.5 font-bold transition ${
                    useEmbedFallback
                      ? "bg-[#f9b538] text-[#140e06]"
                      : "border border-white/15 bg-white/[0.05] text-gray-300 hover:bg-white/10"
                  }`}
                >
                  Embed Player
                </button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeServer && currentEpIdx > 0 ? (
                <button
                  type="button"
                  onClick={() => goToEpisode(currentEpIdx - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 font-semibold text-gray-200 hover:bg-white/10"
                >
                  ← Tập trước
                </button>
              ) : null}
              {activeServer && currentEpIdx + 1 < activeServer.episodes.length ? (
                <button
                  type="button"
                  onClick={() => goToEpisode(currentEpIdx + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#7b93fe]/40 bg-[#7b93fe]/15 px-3 py-1.5 font-bold text-[#c2d1fe] hover:bg-[#7b93fe]/25"
                >
                  Tập tiếp →
                </button>
              ) : null}
              {servers.length > 1 ? (
                <button
                  type="button"
                  onClick={() => triggerFailover("Đổi nguồn thủ công")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 font-semibold text-amber-200 hover:bg-amber-400/20"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Đổi server dự phòng
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setSubOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition ${
                  subOpen || subCues.length > 0 || Boolean(liveSubText)
                    ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                    : "border-white/10 bg-white/[0.05] text-gray-300 hover:bg-white/10"
                }`}
              >
                <Languages className="h-3.5 w-3.5" />
                Vietsub Free
              </button>
              <button
                type="button"
                onClick={() => setCinema3d((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold ${
                  cinema3d
                    ? "border-[#7b93fe] bg-[#7b93fe]/20 text-white"
                    : "border-white/10 bg-white/[0.05] text-gray-300"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Cinema 3D
              </button>
              <button
                type="button"
                onClick={() => setLightsOff((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 font-semibold text-gray-300"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                {lightsOff ? "Bật đèn" : "Tắt đèn"}
              </button>
              <Link
                href={`/xem-chung?movie=${encodeURIComponent(movie.slug)}&title=${encodeURIComponent(movie.title)}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 font-semibold text-gray-200 hover:bg-white/10"
              >
                <Users className="h-3.5 w-3.5" />
                Tạo phòng Xem chung
              </Link>
              <button
                type="button"
                onClick={() => setReportOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 font-semibold text-rose-200 hover:bg-rose-500/20"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {reportSent ? "Đã gửi báo lỗi!" : "Báo lỗi phát phim"}
              </button>
            </div>
          </div>

          {subOpen ? (
            <VietsubPanel
              movieTitle={movie.title}
              cues={subCues}
              onCuesChange={setSubCues}
              onLiveSubtitle={setLiveSubText}
              fontSize={subSize}
              onFontSizeChange={setSubSize}
            />
          ) : null}

          {reportOpen ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#141722] px-4 py-2.5 text-xs">
              <span className="font-semibold text-gray-300">
                Chọn lỗi gặp phải ({activeServer?.serverName ?? "Server"}):
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  "Không tải được video",
                  "Sai tập / Lỗi phụ đề",
                  "Video bị lag / giật",
                ].map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => void submitErrorReport(reason)}
                    className="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1 font-semibold text-white hover:border-rose-400/50 hover:bg-rose-500/20"
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Episodes + Comments + Related */}
        <AdBannerSlot placement="player-below" className="mt-6" />
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <div className="rounded-2xl border border-white/[0.08] bg-[#1a2030]/90 p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-extrabold text-white">
                  Chọn tập ({episodeItems.length})
                </h2>
                <input
                  type="search"
                  value={epSearch}
                  onChange={(e) => setEpSearch(e.target.value)}
                  placeholder="Tìm số tập..."
                  className="h-8 w-36 rounded-lg border border-white/15 bg-[#14151c] px-3 text-xs text-white placeholder:text-gray-500 focus:border-[#7b93fe] focus:outline-none"
                />
              </div>
              <div className="grid max-h-[240px] grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6 md:grid-cols-8">
                {episodeItems.map((ep) => (
                  <button
                    key={`${ep.idx}-${ep.label}`}
                    type="button"
                    onClick={() => {
                      setCurrentEpIdx(ep.idx);
                      if (prerollAd) {
                        setPrerollDone(false);
                        setPrerollCountdown(Math.max(0, prerollAd.skipAfterSec ?? 5));
                      }
                    }}
                    className={`h-9 rounded-lg px-2 text-xs font-bold transition ${
                      currentEpIdx === ep.idx
                        ? "bg-[#7b93fe] text-[#0d0f1a]"
                        : "border border-white/10 bg-[#14151c] text-gray-300 hover:border-[#7b93fe]/60 hover:text-white"
                    }`}
                  >
                    {ep.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#1a2030]/90 p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-base font-extrabold text-white">
                  Đánh giá &amp; Bình luận ({comments.length})
                </h2>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-label={`${s} sao`}
                      onClick={() => setRating(s)}
                      className={s <= rating ? "text-amber-400" : "text-gray-600"}
                    >
                      <Star className="h-4 w-4 fill-current" />
                    </button>
                  ))}
                  <span className="ml-1.5 text-xs font-bold text-amber-300">{rating}/5</span>
                </div>
              </div>

              {commentError ? (
                <p className="mb-3 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  {commentError}
                </p>
              ) : null}

              <form onSubmit={(e) => void handleSubmitComment(e)} className="mb-4 flex gap-2">
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Nhập bình luận thật (lưu vào DB)..."
                  className="h-10 flex-1 rounded-xl border border-white/15 bg-[#14151c] px-4 text-xs text-white placeholder:text-gray-500 focus:border-[#7b93fe] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={commentSending || !commentText.trim()}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition ${
                    commentSending
                      ? "cursor-wait bg-[#7b93fe]/50 text-[#0d0f1a]"
                      : !commentText.trim()
                        ? "cursor-not-allowed bg-white/10 text-gray-500"
                        : "bg-[#7b93fe] text-[#0d0f1a]"
                  }`}
                >
                  {commentSending ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Đang gửi...
                    </>
                  ) : (
                    "Gửi"
                  )}
                </button>
              </form>

              {comments.length === 0 ? (
                <p className="text-xs text-gray-500">Chưa có bình luận nào.</p>
              ) : (
                <div className="space-y-2.5">
                  {comments.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-white/[0.06] bg-[#14151c] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white">{c.user_name}</span>
                        <span className="text-[11px] text-gray-500">{c.created_at}</span>
                      </div>
                      <p className="mt-1 text-gray-300">{c.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#1a2030]/90 p-5 lg:col-span-4">
            <h2 className="mb-4 font-display text-base font-extrabold text-white">
              Phim mới cập nhật
            </h2>
            <div className="space-y-3">
              {related.slice(0, 6).map((item) => (
                <Link
                  key={item.slug}
                  href={`/xem-phim/${item.slug}`}
                  className="group flex items-center gap-3 rounded-xl p-1.5 transition hover:bg-white/[0.06]"
                >
                  <img
                    src={item.image || item.poster}
                    alt={item.title}
                    className="h-14 w-24 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <p className="line-clamp-1 text-xs font-bold text-white group-hover:text-[#7b93fe]">
                      {item.title}
                    </p>
                    <p className="line-clamp-1 text-[11px] text-gray-400">
                      {item.originalTitle || item.year}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AuraFlixChrome>
  );
}
