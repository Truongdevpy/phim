"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Megaphone } from "lucide-react";
import { IconPlay } from "@/components/icons/AuraFlixIcons";
import type { HomeCatalogData } from "@/lib/movie-api";
import { TOPIC_CARDS, type MovieItem } from "./data";

function SectionHeader({
  title,
  accent,
  accentClass = "text-[#7b93fe]",
  href,
  onPrev,
  onNext,
}: {
  title: string;
  accent?: string;
  accentClass?: string;
  href?: string;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 className="font-display text-lg font-extrabold tracking-tight text-white md:text-2xl">
        {title} {accent ? <span className={accentClass}>{accent}</span> : null}
      </h2>
      <div className="flex items-center gap-2">
        {onPrev && onNext ? (
          <div className="hidden items-center gap-1.5 md:flex">
            <button
              type="button"
              aria-label="Cuộn trái"
              onClick={onPrev}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-gray-300 transition hover:bg-white/15 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Cuộn phải"
              onClick={onNext}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-gray-300 transition hover:bg-white/15 hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}
        {href ? (
          <Link
            href={href}
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-semibold text-gray-200 transition hover:border-white/25 hover:bg-white/10"
          >
            Xem toàn bộ
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}

function MovieCarousel({
  title,
  accent,
  accentClass,
  href,
  items,
  portrait = false,
}: {
  title: string;
  accent?: string;
  accentClass?: string;
  href?: string;
  items: MovieItem[];
  portrait?: boolean;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  if (items.length === 0) return null;

  const scrollByAmount = (dir: number) => {
    scrollerRef.current?.scrollBy({ left: dir * 560, behavior: "smooth" });
  };

  return (
    <section className="af-section-frame">
      <SectionHeader
        title={title}
        accent={accent}
        accentClass={accentClass}
        href={href}
        onPrev={() => scrollByAmount(-1)}
        onNext={() => scrollByAmount(1)}
      />
      <div
        ref={scrollerRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 pt-1"
      >
        {items.map((movie) => (
          <Link
            key={movie.id}
            href={`/phim/${movie.slug}`}
            className={`group shrink-0 snap-start text-left ${
              portrait ? "w-[154px] md:w-[206px]" : "w-[250px] md:w-[282px]"
            }`}
          >
            <div
              className={`af-card-3d relative w-full overflow-hidden rounded-xl ring-1 ring-white/[0.06] ${
                portrait ? "aspect-[2/3]" : "aspect-video"
              }`}
            >
              <Image
                src={(portrait ? movie.poster || movie.image : movie.image || movie.poster) || "/sites/auraflix/ex-godzilla.webp"}
                alt={movie.title}
                fill
                sizes={portrait ? "(max-width: 768px) 154px, 206px" : "(max-width: 768px) 250px, 282px"}
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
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
              <div className="absolute inset-0 flex items-center justify-center bg-[#14151c]/50 opacity-0 backdrop-blur-[1px] transition duration-300 group-hover:opacity-100">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#7b93fe] text-[#0d0f1a] shadow-[0_0_20px_rgba(123,147,254,0.65)]">
                  <IconPlay className="ml-0.5 h-5 w-5 fill-current" />
                </span>
              </div>
            </div>
            <h3 className="mt-2 line-clamp-1 text-sm font-bold text-white transition group-hover:text-[#7b93fe]">
              {movie.title}
            </h3>
            <p className="line-clamp-1 text-xs text-gray-400">
              {movie.originalTitle || movie.year}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function MovieSections({
  catalog,
  onOpenLogin,
  isLoggedIn = false,
}: {
  catalog: HomeCatalogData;
  onOpenLogin: () => void;
  isLoggedIn?: boolean;
}) {
  return (
    <div className="space-y-10 py-8 md:space-y-12 md:py-10">
      {/* Admin Configurable Ad / Promo Banner */}
      {catalog.adBannerText ? (
        <section className="af-section-frame">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#7b93fe]/30 bg-[#1a2030] px-5 py-3.5 text-sm">
            <span className="flex items-center gap-2.5 font-semibold text-white">
              <Megaphone className="h-4 w-4 text-[#f9b538]" />
              {catalog.adBannerText}
            </span>
            {catalog.adBannerHref ? (
              <Link
                href={catalog.adBannerHref}
                className="shrink-0 rounded-full bg-[#7b93fe] px-4 py-1 text-xs font-bold text-[#0d0f1a]"
              >
                Xem ngay
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Topic Cards */}
      <section className="af-section-frame">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold text-white md:text-2xl">
            BẠN ĐANG QUAN TÂM GÌ?
          </h2>
          <Link
            href="/duyet-tim"
            className="hidden text-xs font-semibold text-gray-300 hover:text-white md:inline"
          >
            Duyệt tìm tất cả &gt;
          </Link>
        </div>
        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible">
          {TOPIC_CARDS.map((topic) => (
            <Link
              key={topic.id}
              href={topic.href}
              style={{ backgroundColor: topic.color }}
              className="af-topic-card group relative flex h-[108px] w-[144px] shrink-0 flex-col justify-between overflow-hidden p-4 text-white transition duration-300 hover:-translate-y-1 hover:brightness-110 md:h-[126px] md:w-auto"
            >
              <span className="pointer-events-none absolute -right-4 -top-4 h-24 w-24 rounded-full bg-white/20 transition duration-500 group-hover:scale-125" />
              <span className="relative z-10 font-display text-base font-extrabold leading-tight md:text-lg">
                {topic.title}
              </span>
              <span className="relative z-10 text-xs font-semibold text-white/90">
                Xem toàn bộ &gt;
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Login Promo Banner (only shown to guests) */}
      {!isLoggedIn ? (
        <section className="af-section-frame">
          <div className="relative overflow-hidden rounded-2xl border border-[#f9b538]/25 bg-gradient-to-r from-[#3b250f]/90 via-[#251a10]/95 to-[#181720] p-5 md:flex md:items-center md:justify-between md:px-7 md:py-6">
            <div className="max-w-2xl">
              <h3 className="font-display text-lg font-extrabold text-[#f9b538] md:text-xl">
                Đăng nhập để lưu lịch sử xem đúng từng giây
              </h3>
              <p className="mt-1.5 text-sm text-gray-300">
                Lưu phim yêu thích, tiếp tục tập đang xem, tạo phòng Xem Chung và chat realtime cùng cộng đồng PhimMoi.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenLogin}
              className="mt-4 inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-[#f9b538] px-6 text-sm font-bold text-[#140e06] shadow-lg transition hover:bg-[#ffbe42] md:mt-0"
            >
              Đăng nhập
            </button>
          </div>
        </section>
      ) : null}

      {/* Live Multi-Source Movie Rails */}
      <MovieCarousel
        title="PHIM MỚI"
        accent="CẬP NHẬT"
        href="/danh-sach/phim-moi"
        items={catalog.latestMovies}
      />
      <MovieCarousel
        title="PHIM BỘ"
        accent="NỔI BẬT"
        accentClass="text-orange-400"
        href="/danh-sach/phim-bo"
        items={catalog.seriesMovies}
        portrait
      />
      <MovieCarousel
        title="PHIM LẺ"
        accent="MỚI NHẤT"
        accentClass="text-[#fde047]"
        href="/danh-sach/phim-le"
        items={catalog.singleMovies}
        portrait
      />
      <MovieCarousel
        title="PHIM HÀN QUỐC"
        href="/quoc-gia/han-quoc"
        items={catalog.koreanMovies}
      />
      <MovieCarousel
        title="PHIM TRUNG QUỐC"
        href="/quoc-gia/trung-quoc"
        items={catalog.chineseMovies}
      />
      {(catalog.aiChineseMovies ?? []).length > 0 ? (
        <MovieCarousel
          title="PHIM AI TRUNG QUỐC"
          accent="MỚI"
          accentClass="text-emerald-400"
          href="/danh-sach/phim-ai"
          items={catalog.aiChineseMovies ?? []}
        />
      ) : null}
      {(catalog.rebirthMovies ?? []).length > 0 ? (
        <MovieCarousel
          title="XUYÊN KHÔNG &"
          accent="TRÙNG SINH"
          accentClass="text-amber-300"
          href="/danh-sach/xuyen-khong"
          items={catalog.rebirthMovies ?? []}
        />
      ) : null}
      {(catalog.comicAdaptations ?? []).length > 0 ? (
        <MovieCarousel
          title="CHUYỂN THỂ TRUYỆN &"
          accent="TIÊN HIỆP 3D"
          accentClass="text-cyan-300"
          href="/danh-sach/chuyen-the-truyen"
          items={catalog.comicAdaptations ?? []}
        />
      ) : null}
      <MovieCarousel
        title="HOẠT HÌNH &"
        accent="ANIME"
        accentClass="text-purple-300"
        href="/danh-sach/hoat-hinh"
        items={catalog.animeMovies}
        portrait
      />
      <MovieCarousel
        title="PHIM VIỆT NAM"
        href="/quoc-gia/viet-nam"
        items={catalog.vietnameseMovies}
      />
      <MovieCarousel
        title="TV SHOWS"
        accent="GIẢI TRÍ"
        accentClass="text-sky-300"
        href="/danh-sach/tv-shows"
        items={catalog.tvShows}
      />
    </div>
  );
}
