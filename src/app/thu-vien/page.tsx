"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Heart, Play } from "lucide-react";
import { AuraFlixChrome } from "@/components/sites/auraflix/AuraFlixChrome";
import { readLocalFavorites } from "@/lib/favorites-local";

interface LibraryRow {
  movie_slug: string;
  movie_title: string;
  poster: string;
  episode_idx: number;
  progress_sec: number;
  updated_at: string;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function LibraryPage() {
  const [favorites, setFavorites] = useState<LibraryRow[]>([]);
  const [history, setHistory] = useState<LibraryRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const localFavs = readLocalFavorites();
      try {
        const res = await fetch("/api/library", { cache: "no-store" });
        if (!active) return;
        const data = res.ok
          ? ((await res.json()) as {
              favorites: LibraryRow[];
              history: LibraryRow[];
            })
          : { favorites: [], history: [] };
        const serverFavs = data.favorites ?? [];
        const seen = new Set(serverFavs.map((f) => f.movie_slug));
        const mergedFavs = [
          ...serverFavs,
          ...localFavs.filter((f) => !seen.has(f.movie_slug)),
        ];
        if (active) {
          setFavorites(mergedFavs);
          setHistory(data.history ?? []);
        }
      } catch {
        if (active) setFavorites(localFavs);
      } finally {
        if (active) setLoading(false);
      }
    };
    const id = window.setTimeout(() => void load(), 0);
    return () => {
      active = false;
      window.clearTimeout(id);
    };
  }, []);

  return (
    <AuraFlixChrome>
      <div className="af-section-frame pt-24 pb-14">
        <h1 className="font-display text-2xl font-black text-white md:text-3xl">
          Thư Viện Của Bạn
        </h1>
        <p className="mt-1 text-sm text-gray-400">
          Lưu trực tiếp trong cơ sở dữ liệu: lịch sử xem tiếp đúng tập &amp; số giây và danh sách yêu thích.
        </p>

        {/* Watch History */}
        <section className="mt-8">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-extrabold text-white">
            <Clock className="h-5 w-5 text-[#7b93fe]" />
            Đang xem dở ({history.length})
          </h2>
          {loading ? (
            <p className="text-xs text-gray-400">Đang tải...</p>
          ) : history.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#1a2030] p-6 text-xs text-gray-400">
              Chưa có lịch sử xem. Đăng nhập và mở xem một bộ phim bất kỳ để hệ thống tự lưu tiến trình!
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
              {history.map((item) => (
                <Link
                  key={`h-${item.movie_slug}`}
                  href={`/xem-phim/${item.movie_slug}?ep=${item.episode_idx + 1}&t=${Math.floor(item.progress_sec)}`}
                  className="group text-left"
                >
                  <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-[#1b202e] ring-1 ring-white/10">
                    {item.poster ? (
                      <img
                        src={item.poster}
                        alt={item.movie_title}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                    <span className="absolute bottom-2 left-2 rounded bg-[#7b93fe] px-2 py-0.5 text-[10px] font-black text-[#0d0f1a]">
                      Tập {item.episode_idx + 1} • {formatTime(item.progress_sec)}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-1 text-xs font-bold text-white group-hover:text-[#7b93fe]">
                    {item.movie_title}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Favorites */}
        <section className="mt-10">
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-extrabold text-white">
            <Heart className="h-5 w-5 text-rose-400" />
            Phim yêu thích ({favorites.length})
          </h2>
          {favorites.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#1a2030] p-6 text-xs text-gray-400">
              Bạn chưa lưu phim yêu thích nào. Bấm biểu tượng trái tim trên bất kỳ phim nào để thêm vào đây.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
              {favorites.map((item) => (
                <Link
                  key={`f-${item.movie_slug}`}
                  href={`/phim/${item.movie_slug}`}
                  className="group text-left"
                >
                  <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-[#1b202e] ring-1 ring-white/10">
                    {item.poster ? (
                      <img
                        src={item.poster}
                        alt={item.movie_title}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100">
                      <Play className="h-8 w-8 fill-white text-white" />
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-1 text-xs font-bold text-white group-hover:text-[#7b93fe]">
                    {item.movie_title}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </AuraFlixChrome>
  );
}
