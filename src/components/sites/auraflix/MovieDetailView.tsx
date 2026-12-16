"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Heart,
  Loader2,
  MessageSquare,
  Play,
  Search,
  Send,
  Server,
  Share2,
  Star,
  Users,
} from "lucide-react";
import { readLocalFavorites, toggleFavoriteWithFallback } from "@/lib/favorites-local";
import type { MovieSourceServer } from "@/lib/movie-api";
import { AuraFlixChrome } from "./AuraFlixChrome";
import type { MovieItem } from "./data";

interface DbComment {
  id: number;
  user_name: string;
  rating: number;
  text: string;
  created_at: string;
}

export function MovieDetailView({
  movie,
  servers,
  related,
}: {
  movie: MovieItem;
  servers: MovieSourceServer[];
  related: MovieItem[];
}) {
  const [activeServer, setActiveServer] = useState(0);
  const [isFav, setIsFav] = useState(false);
  const [copied, setCopied] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [commentSending, setCommentSending] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [comments, setComments] = useState<DbComment[]>([]);
  const [epSearch, setEpSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"episodes" | "comments" | "related">("episodes");

  const QUICK_COMMENTS = [
    "🔥 Siêu phẩm 10/10!",
    "🎬 Cuốn từ tập đầu",
    "⚡ Kỹ xảo đỉnh chóp",
    "😭 Cảm động thực sự",
    "😂 Cười nội thương",
    "⏳ Hóng tập mới quá!",
  ];

  useEffect(() => {
    let active = true;
    const favTimer = window.setTimeout(() => {
      if (active && readLocalFavorites().some((f) => f.movie_slug === movie.slug)) {
        setIsFav(true);
      }
    }, 0);
    fetch("/api/library", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { favorites?: Array<{ movie_slug: string }> } | null) => {
        if (active && d?.favorites?.some((f) => f.movie_slug === movie.slug)) {
          setIsFav(true);
        }
      })
      .catch(() => undefined);
    const loadComments = async () => {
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
    const id = window.setTimeout(() => void loadComments(), 0);
    return () => {
      active = false;
      window.clearTimeout(id);
      window.clearTimeout(favTimer);
    };
  }, [movie.slug]);

  const currentServer = servers[activeServer] ?? servers[0];
  const episodes = useMemo(() => currentServer?.episodes ?? [], [currentServer]);
  const filteredEpisodes = useMemo(() => {
    const q = epSearch.trim().toLowerCase();
    if (!q) return episodes.map((ep, idx) => ({ ep, idx }));
    return episodes
      .map((ep, idx) => ({ ep, idx }))
      .filter((x) => x.ep.name.toLowerCase().includes(q));
  }, [episodes, epSearch]);

  const handleToggleFav = async () => {
    const { favorited } = await toggleFavoriteWithFallback({
      movieSlug: movie.slug,
      movieTitle: movie.title,
      poster: movie.poster || movie.image,
    });
    setIsFav(favorited);
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = commentInput.trim();
    if (!text || commentSending) return;
    setCommentError(null);
    setCommentSending(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          movieSlug: movie.slug,
          movieTitle: movie.title,
          rating: 5,
          text,
        }),
      });
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        setCommentError(d.error ?? "Vui lòng đăng nhập để bình luận");
        return;
      }
      setCommentInput("");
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
      {/* Cinematic Backdrop */}
      <div className="relative h-[400px] w-full overflow-hidden md:h-[500px]">
        <Image
          src={movie.image || movie.poster || "/sites/auraflix/ex-godzilla.webp"}
          alt={movie.title}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#14151c] via-[#14151c]/55 to-black/25" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#14151c] via-[#14151c]/45 to-transparent" />
      </div>

      <div className="af-section-frame relative z-10 -mt-52 pb-16 md:-mt-60">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Poster + Synopsis */}
          <div className="lg:col-span-3">
            <div className="mx-auto w-[176px] overflow-hidden rounded-2xl border border-white/15 bg-[#1a1c26] shadow-[0_24px_48px_rgba(0,0,0,0.65)] md:w-[220px] lg:w-full">
              <Image
                src={movie.poster || movie.image || "/sites/auraflix/p-shanhai.webp"}
                alt={movie.title}
                width={260}
                height={380}
                priority
                className="aspect-[2/3] w-full object-cover"
              />
            </div>

            {movie.synopsis ? (
              <div className="mt-6 rounded-2xl border border-white/[0.06] bg-[#181a24]/70 p-4">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-gray-400">
                  GIỚI THIỆU:
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-gray-300">
                  {movie.synopsis}
                </p>
              </div>
            ) : null}
          </div>

          {/* Right Column: Info, Actions, Tabs, Episodes, Comments */}
          <div className="min-w-0 lg:col-span-9 lg:pt-10">
            <h1 className="font-display text-2xl font-black text-white sm:text-3xl md:text-4xl">
              {movie.title}
            </h1>
            <p className="mt-1 text-sm font-semibold text-[#9ea8ff]">
              {movie.originalTitle || movie.title}
            </p>

            {/* Colored Badges */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {movie.quality ? (
                <span className="rounded bg-[#f9b538] px-2 py-0.5 text-[11px] font-black text-[#140e06]">
                  {movie.quality}
                </span>
              ) : null}
              {movie.audio ? (
                <span className="rounded border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  {movie.audio}
                </span>
              ) : null}
              {movie.episode ? (
                <span className="rounded border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  {movie.episode}
                </span>
              ) : null}
              {movie.rating ? (
                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-300">
                  <Star className="h-3 w-3 fill-current" />
                  TMDb {movie.rating}
                </span>
              ) : null}
            </div>

            {/* Structured Metadata Grid */}
            <div className="mt-5 grid max-w-2xl grid-cols-2 gap-x-6 gap-y-2 text-xs sm:grid-cols-3">
              <div>
                <span className="text-gray-400">Trạng thái: </span>
                <span className="font-semibold text-white">{movie.episode || "Đang cập nhật"}</span>
              </div>
              <div>
                <span className="text-gray-400">Năm: </span>
                <span className="font-semibold text-white">{movie.year || "2026"}</span>
              </div>
              <div>
                <span className="text-gray-400">Thời lượng: </span>
                <span className="font-semibold text-white">{movie.duration || "Đang cập nhật"}</span>
              </div>
              <div>
                <span className="text-gray-400">Quốc gia: </span>
                <span className="font-semibold text-white">{movie.country || "Quốc tế"}</span>
              </div>
              <div className="col-span-2">
                <span className="text-gray-400">Thể loại: </span>
                <span className="font-semibold text-white">
                  {movie.genres && movie.genres.length > 0 ? movie.genres.join(", ") : "Phim hay"}
                </span>
              </div>
            </div>

            {/* Action Bar */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={`/xem-phim/${movie.slug}`}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[#7b93fe] to-[#5e72eb] px-7 text-sm font-extrabold text-white shadow-[0_8px_28px_rgba(94,114,235,0.45)] transition hover:brightness-110"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Xem Ngay
                </Link>

                <button
                  type="button"
                  onClick={() => void handleToggleFav()}
                  className={`inline-flex h-11 items-center gap-2 rounded-full border px-4 text-xs font-bold transition ${
                    isFav
                      ? "border-rose-400/50 bg-rose-500/20 text-rose-300"
                      : "border-white/15 bg-white/[0.06] text-white hover:bg-white/10"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
                  {isFav ? "Đã thích" : "Yêu thích"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(window.location.href);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                  }}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 text-xs font-bold text-white hover:bg-white/10"
                >
                  <Share2 className="h-4 w-4" />
                  {copied ? "Đã sao chép!" : "Chia sẻ"}
                </button>
              </div>

              <Link
                href={`/xem-chung?movie=${encodeURIComponent(movie.slug)}&title=${encodeURIComponent(movie.title)}`}
                className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 text-xs font-bold text-white transition hover:border-[#7b93fe]/60 hover:bg-[#7b93fe]/15"
              >
                <Users className="h-4 w-4 text-[#9ea8ff]" />
                Xem Chung
              </Link>
            </div>

            {/* Sub-Tabs Navigation */}
            <div className="mt-8 flex items-center gap-6 border-b border-white/[0.08] text-xs font-bold">
              {[
                { id: "episodes" as const, label: "Tập phim" },
                { id: "comments" as const, label: `Bình luận (${comments.length})` },
                { id: "related" as const, label: `Đề xuất (${related.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`border-b-2 pb-3 transition ${
                    activeTab === t.id
                      ? "border-[#7b93fe] text-white"
                      : "border-transparent text-gray-400 hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Episodes Section */}
            {activeTab === "episodes" ? (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-400">
                    <Server className="h-3.5 w-3.5" />
                    Máy chủ:
                  </span>
                  {servers.map((srv, idx) => (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => setActiveServer(idx)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        activeServer === idx
                          ? "bg-[#7b93fe]/20 text-[#9ea8ff] ring-1 ring-[#7b93fe]/50"
                          : "border border-white/10 bg-white/[0.04] text-gray-300 hover:bg-white/10"
                      }`}
                    >
                      #{srv.serverName} | {srv.episodes.length} tập
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-bold text-gray-300">
                    Danh sách tập{" "}
                    <span className="text-white">{filteredEpisodes.length}</span> /{" "}
                    {episodes.length} tập
                  </p>
                  {episodes.length > 8 ? (
                    <div className="relative w-full sm:w-56">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-500" />
                      <input
                        type="search"
                        value={epSearch}
                        onChange={(e) => setEpSearch(e.target.value)}
                        placeholder="Tìm tập phim..."
                        className="h-9 w-full rounded-xl border border-white/10 bg-[#1a1c26] pl-8 pr-3 text-xs text-white placeholder:text-gray-500 focus:border-[#7b93fe] focus:outline-none"
                      />
                    </div>
                  ) : null}
                </div>

                {filteredEpisodes.length === 0 ? (
                  <p className="rounded-xl border border-white/10 bg-[#1a1c26] p-4 text-xs text-gray-400">
                    Phim hiện chưa có tập phát trực tuyến phù hợp.
                  </p>
                ) : (
                  <div className="grid max-h-[280px] grid-cols-3 gap-2.5 overflow-y-auto sm:grid-cols-5 md:grid-cols-7">
                    {filteredEpisodes.map(({ ep, idx }) => (
                      <Link
                        key={`${ep.slug}-${idx}`}
                        href={`/xem-phim/${movie.slug}?ep=${idx + 1}`}
                        className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#1c2030] px-2.5 text-xs font-bold text-gray-200 transition hover:border-[#7b93fe] hover:bg-[#7b93fe]/20 hover:text-white"
                      >
                        <Play className="h-3 w-3 fill-current text-[#7b93fe]" />
                        <span className="truncate">{ep.name}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {/* Comments Section (always visible in Comments tab or below Episodes) */}
            {activeTab !== "related" ? (
              <div className="mt-10 rounded-2xl border border-white/[0.08] bg-[#181a24]/90 p-5">
                <div className="mb-4 flex items-center gap-2.5">
                  <h2 className="flex items-center gap-2 font-display text-lg font-extrabold text-white">
                    <MessageSquare className="h-5 w-5 text-[#7b93fe]" />
                    Bình luận
                  </h2>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] font-bold text-gray-300">
                    {comments.length} bình luận
                  </span>
                </div>

                {commentError ? (
                  <p className="mb-3 rounded-lg border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    {commentError}
                  </p>
                ) : null}

                <form
                  onSubmit={(e) => void handleComment(e)}
                  className="rounded-2xl border border-white/10 bg-[#12141c] p-3.5"
                >
                  <div className="relative">
                    <textarea
                      rows={3}
                      maxLength={600}
                      value={commentInput}
                      onChange={(e) => setCommentInput(e.target.value)}
                      placeholder="Viết bình luận..."
                      className="w-full resize-none bg-transparent text-xs text-white placeholder:text-gray-500 focus:outline-none"
                    />
                    <span className="absolute bottom-1 right-1 text-[10px] text-gray-500">
                      {commentInput.length}/600
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_COMMENTS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() =>
                            setCommentInput((prev) => (prev ? `${prev} ${chip}` : chip))
                          }
                          className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-gray-300 transition hover:border-[#7b93fe]/40 hover:text-white"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                    <button
                      type="submit"
                      disabled={commentSending || !commentInput.trim()}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold transition ${
                        commentSending
                          ? "cursor-wait bg-[#7b93fe]/50 text-[#0d0f1a]"
                          : !commentInput.trim()
                            ? "cursor-not-allowed bg-white/10 text-gray-500"
                            : "bg-[#7b93fe] text-[#0d0f1a] hover:brightness-110"
                      }`}
                    >
                      {commentSending ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Đang gửi...
                        </>
                      ) : (
                        <>
                          Gửi
                          <Send className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {comments.length === 0 ? (
                  <p className="mt-4 text-xs text-gray-500">
                    Chưa có bình luận nào cho phim này. Hãy là người đầu tiên!
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {comments.map((c) => (
                      <div
                        key={c.id}
                        className="rounded-xl border border-white/[0.07] bg-[#14151c] p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-white">{c.user_name}</span>
                          <span className="text-[11px] text-gray-500">{c.created_at}</span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-gray-300">{c.text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}

            {/* Related Movies */}
            {related.length > 0 && (activeTab === "related" || activeTab === "episodes") ? (
              <div className="mt-10">
                <h2 className="mb-4 font-display text-lg font-extrabold text-white">
                  PHIM MỚI ĐỀ XUẤT
                </h2>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                  {related.map((item) => (
                    <Link key={item.slug} href={`/phim/${item.slug}`} className="group text-left">
                      <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-[#1b202e] ring-1 ring-white/10 transition group-hover:-translate-y-1 group-hover:ring-[#7b93fe]/60">
                        <Image
                          src={item.poster || item.image || "/sites/auraflix/p-shanhai.webp"}
                          alt={item.title}
                          fill
                          sizes="(max-width: 640px) 50vw, 18vw"
                          className="object-cover transition duration-500 group-hover:scale-105"
                        />
                      </div>
                      <h3 className="mt-2 line-clamp-1 text-xs font-bold text-white group-hover:text-[#7b93fe]">
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-gray-400">{item.year}</p>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </AuraFlixChrome>
  );
}
