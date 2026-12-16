"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Filter, Play } from "lucide-react";
import { AuraFlixChrome } from "./AuraFlixChrome";
import { COUNTRY_MENU, GENRE_MENU, type MovieItem } from "./data";

export function CatalogPageView({
  title,
  subtitle,
  items,
  currentPage,
  basePath,
  showFilters = false,
  initialFilters,
}: {
  title: string;
  subtitle: string;
  items: MovieItem[];
  currentPage?: number;
  basePath?: string;
  showFilters?: boolean;
  initialFilters?: {
    q?: string;
    type?: string;
    genre?: string;
    country?: string;
    year?: string;
  };
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialFilters?.q ?? "");
  const [fType, setFType] = useState(initialFilters?.type ?? "");
  const [fGenre, setFGenre] = useState(initialFilters?.genre ?? "");
  const [fCountry, setFCountry] = useState(initialFilters?.country ?? "");
  const [fYear, setFYear] = useState(initialFilters?.year ?? "");

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (fType) params.set("type", fType);
    if (fGenre) params.set("genre", fGenre);
    if (fCountry) params.set("country", fCountry);
    if (fYear) params.set("year", fYear);
    const qs = params.toString();
    router.push(qs ? `/duyet-tim?${qs}` : "/duyet-tim");
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.originalTitle.toLowerCase().includes(q)
    );
  }, [items, query]);

  return (
    <AuraFlixChrome>
      <div className="af-section-frame pt-24 pb-14">
        <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="font-display text-2xl font-black text-white md:text-3xl">
              {title}
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              {subtitle} ({filtered.length} phim{currentPage ? ` · Trang ${currentPage}` : ""})
            </p>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Lọc nhanh trong danh sách..."
            className="h-10 w-full rounded-full border border-white/15 bg-white/[0.06] px-4 text-sm text-white placeholder:text-gray-400 focus:border-[#7b93fe] focus:outline-none md:w-72"
          />
        </div>

        {showFilters ? (
          <form
            onSubmit={applyFilters}
            className="mb-6 grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-[#1a1c26]/90 p-4 sm:grid-cols-3 lg:grid-cols-6"
          >
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Từ khóa tên phim..."
              className="col-span-2 h-10 rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white placeholder:text-gray-500 focus:border-[#7b93fe] focus:outline-none sm:col-span-1"
            />
            <select
              value={fType}
              onChange={(e) => setFType(e.target.value)}
              className="h-10 rounded-xl border border-white/15 bg-[#14151c] px-3 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
            >
              <option value="">Tất cả định dạng</option>
              <option value="phim-bo">Phim Bộ</option>
              <option value="phim-le">Phim Lẻ</option>
              <option value="hoat-hinh">Hoạt Hình</option>
              <option value="tv-shows">TV Shows</option>
            </select>
            <select
              value={fGenre}
              onChange={(e) => setFGenre(e.target.value)}
              className="h-10 rounded-xl border border-white/15 bg-[#14151c] px-3 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
            >
              <option value="">Tất cả thể loại</option>
              {GENRE_MENU.map((g) => (
                <option key={g.slug} value={g.slug}>
                  {g.label}
                </option>
              ))}
            </select>
            <select
              value={fCountry}
              onChange={(e) => setFCountry(e.target.value)}
              className="h-10 rounded-xl border border-white/15 bg-[#14151c] px-3 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
            >
              <option value="">Tất cả quốc gia</option>
              {COUNTRY_MENU.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.label}
                </option>
              ))}
            </select>
            <select
              value={fYear}
              onChange={(e) => setFYear(e.target.value)}
              className="h-10 rounded-xl border border-white/15 bg-[#14151c] px-3 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
            >
              <option value="">Tất cả năm</option>
              {["2026", "2025", "2024", "2023", "2022", "2021", "2020"].map((y) => (
                <option key={y} value={y}>
                  Năm {y}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="col-span-2 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#7b93fe] px-4 text-xs font-extrabold text-[#0d0f1a] hover:brightness-110 sm:col-span-1"
            >
              <Filter className="h-3.5 w-3.5" />
              Lọc phim
            </button>
          </form>
        ) : null}

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#1a2030] p-10 text-center text-sm text-gray-400">
            Không tìm thấy phim phù hợp.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filtered.map((movie) => (
              <Link key={movie.slug} href={`/phim/${movie.slug}`} className="group text-left">
                <div className="af-card-3d relative aspect-[2/3] overflow-hidden rounded-xl ring-1 ring-white/[0.06]">
                  <Image
                    src={movie.poster || movie.image || "/sites/auraflix/p-shanhai.webp"}
                    alt={movie.title}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 18vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                  <div className="absolute bottom-2 left-2 right-2 flex flex-wrap gap-1">
                    {movie.badges.slice(0, 2).map((b) => (
                      <span
                        key={b}
                        className="rounded bg-emerald-500/90 px-1.5 py-0.5 text-[10px] font-bold text-[#05180c]"
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center bg-[#14151c]/50 opacity-0 transition group-hover:opacity-100">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#7b93fe] text-[#0d0f1a]">
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </span>
                  </div>
                </div>
                <h3 className="mt-2 line-clamp-1 text-sm font-bold text-white group-hover:text-[#7b93fe]">
                  {movie.title}
                </h3>
                <p className="line-clamp-1 text-xs text-gray-400">
                  {movie.originalTitle || movie.year}
                </p>
              </Link>
            ))}
          </div>
        )}

        {basePath && currentPage ? (
          <nav
            aria-label="Phân trang danh sách phim"
            className="mt-10 flex flex-wrap items-center justify-center gap-2"
          >
            {currentPage > 1 ? (
              <Link
                href={`${basePath}?page=${currentPage - 1}`}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/10"
              >
                ← Trang trước
              </Link>
            ) : null}
            {[currentPage - 2, currentPage - 1, currentPage, currentPage + 1, currentPage + 2]
              .filter((p) => p >= 1)
              .map((p) => (
                <Link
                  key={p}
                  href={`${basePath}?page=${p}`}
                  className={`flex h-9 min-w-9 items-center justify-center rounded-xl px-3 text-xs font-bold transition ${
                    p === currentPage
                      ? "bg-[#7b93fe] text-[#0d0f1a]"
                      : "border border-white/15 bg-white/5 text-gray-200 hover:bg-white/10"
                  }`}
                >
                  {p}
                </Link>
              ))}
            {items.length >= 12 ? (
              <Link
                href={`${basePath}?page=${currentPage + 1}`}
                className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/10"
              >
                Trang sau →
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
    </AuraFlixChrome>
  );
}
