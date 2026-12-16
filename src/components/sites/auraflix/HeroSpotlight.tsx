"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { IconHeart, IconInfo, IconPlay } from "@/components/icons/AuraFlixIcons";
import { readLocalFavorites, toggleFavoriteWithFallback } from "@/lib/favorites-local";
import type { HeroSlide } from "./data";

export function HeroSpotlight({ slides }: { slides: HeroSlide[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [favoritedSlugs, setFavoritedSlugs] = useState<Set<string>>(new Set());
  const [favToast, setFavToast] = useState<string | null>(null);

  const activeSlide = slides[activeIndex] ?? slides[0];

  useEffect(() => {
    let active = true;
    const id = window.setTimeout(() => {
      const localSlugs = readLocalFavorites().map((f) => f.movie_slug);
      if (active && localSlugs.length > 0) {
        setFavoritedSlugs(new Set(localSlugs));
      }
    }, 0);
    fetch("/api/library", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { favorites?: Array<{ movie_slug: string }> } | null) => {
        if (!active || !data?.favorites) return;
        setFavoritedSlugs((prev) => {
          const next = new Set(prev);
          for (const f of data.favorites ?? []) next.add(f.movie_slug);
          return next;
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
      window.clearTimeout(id);
    };
  }, []);

  useEffect(() => {
    if (!favToast) return;
    const t = window.setTimeout(() => setFavToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [favToast]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  if (!activeSlide) return null;

  const isFav = favoritedSlugs.has(activeSlide.slug);

  const handleToggleFavorite = async () => {
    const { favorited, synced } = await toggleFavoriteWithFallback({
      movieSlug: activeSlide.slug,
      movieTitle: activeSlide.title,
      poster: activeSlide.poster,
    });
    setFavoritedSlugs((prev) => {
      const next = new Set(prev);
      if (favorited) next.add(activeSlide.slug);
      else next.delete(activeSlide.slug);
      return next;
    });
    setFavToast(
      favorited
        ? synced
          ? `Đã lưu "${activeSlide.title}" vào Yêu thích`
          : `Đã lưu "${activeSlide.title}" vào Yêu thích (trên máy)`
        : `Đã bỏ "${activeSlide.title}" khỏi Yêu thích`
    );
  };

  return (
    <section aria-label="Phim nổi bật" className="relative w-full">
      {favToast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/15 bg-[#1a1c26]/95 px-4 py-2 text-xs font-semibold text-white shadow-xl backdrop-blur-md"
        >
          {favToast}
        </div>
      )}
      {/* DESKTOP HERO */}
      <div className="relative hidden h-[calc(100vh-16px)] min-h-[680px] max-h-[860px] w-full overflow-hidden md:block">
        {slides.map((slide, idx) => (
          <Image
            key={slide.slug}
            src={slide.backdrop || slide.poster}
            alt={slide.title}
            fill
            priority={idx === 0}
            sizes="100vw"
            className={`object-cover object-center transition-opacity duration-700 ${
              idx === activeIndex
                ? "animate-af-kenburns opacity-100"
                : "pointer-events-none opacity-0"
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-r from-[#14151c] via-[#14151c]/75 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#14151c] via-[#14151c]/25 to-[#14151c]/40" />

        <div className="af-section-frame relative z-10 flex h-full flex-col justify-end pb-12">
          <div className="flex items-end justify-between gap-8">
            <div key={activeSlide.slug} className="animate-aura-pop-in max-w-[600px]">
              <h1 className="mb-2 font-display text-4xl font-black tracking-tight text-white drop-shadow-lg lg:text-5xl">
                {activeSlide.title}
              </h1>
              <p className="mb-3 text-sm font-semibold text-[#7b93fe]">
                {activeSlide.originalTitle}
              </p>

              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium text-white/90">
                <span className="rounded border border-white/25 bg-white/10 px-2.5 py-1 backdrop-blur-sm">
                  {activeSlide.year}
                </span>
                <span className="rounded border border-white/25 bg-white/10 px-2.5 py-1 backdrop-blur-sm">
                  {activeSlide.quality}
                </span>
                <span className="rounded border border-white/25 bg-white/10 px-2.5 py-1 backdrop-blur-sm">
                  {activeSlide.audio}
                </span>
                <span className="rounded border border-white/25 bg-white/10 px-2.5 py-1 backdrop-blur-sm">
                  {activeSlide.episode}
                </span>
              </div>

              <p className="mb-6 line-clamp-3 text-sm leading-relaxed text-gray-300">
                {activeSlide.synopsis}
              </p>

              <div className="flex items-center gap-4">
                <Link
                  href={`/xem-phim/${activeSlide.slug}`}
                  aria-label="Xem phim ngay"
                  className="group flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-[#7b93fe] text-[#0d0f1a] shadow-[0_0_24px_rgba(123,147,254,0.55)] transition-all hover:scale-105 hover:bg-[#c2d1fe] active:scale-95 xl:h-[62px] xl:w-[62px]"
                >
                  <IconPlay className="h-6 w-6 translate-x-0.5 fill-current lg:h-7 lg:w-7" />
                </Link>

                <div className="inline-flex h-12 items-center overflow-hidden rounded-full border border-white/20 bg-white/[0.08] backdrop-blur-md">
                  <button
                    type="button"
                    aria-label="Thêm vào yêu thích"
                    onClick={() => void handleToggleFavorite()}
                    className="group/btn flex h-full items-center justify-center px-4 transition hover:bg-white/10"
                  >
                    <IconHeart
                      className={`h-5 w-5 transition-all group-hover/btn:scale-110 ${
                        isFav
                          ? "fill-rose-400 text-rose-400"
                          : "text-white group-hover/btn:text-[#7b93fe]"
                      }`}
                    />
                  </button>
                  <span className="h-5 w-px bg-white/20" />
                  <Link
                    href={`/phim/${activeSlide.slug}`}
                    aria-label="Chi tiết phim"
                    className="group/btn flex h-full items-center justify-center px-4 transition hover:bg-white/10"
                  >
                    <IconInfo className="h-5 w-5 text-white transition-all group-hover/btn:scale-110 group-hover/btn:text-[#7b93fe]" />
                  </Link>
                </div>
              </div>
            </div>

            <div className="no-scrollbar hidden max-w-[540px] items-center gap-[10px] overflow-x-auto py-1 lg:flex">
              {slides.map((slide, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={slide.slug}
                    type="button"
                    aria-label={`Chọn slide ${slide.title}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`group relative h-[50px] w-[89px] shrink-0 overflow-hidden rounded-lg border-2 transition-all duration-300 ${
                      active
                        ? "scale-105 border-[#7b93fe] shadow-[0_0_18px_rgba(123,147,254,0.6)]"
                        : "border-white/15 opacity-70 hover:border-white/40 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={slide.backdrop || slide.poster}
                      alt={slide.title}
                      width={89}
                      height={50}
                      className="h-full w-full object-cover"
                    />
                    {active ? (
                      <span
                        key={`bar-${activeIndex}`}
                        className="animate-af-progress absolute bottom-0 left-0 h-[2.5px] bg-[#7b93fe]"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE HERO */}
      <div className="relative md:hidden">
        <div className="relative h-[265px] w-full overflow-hidden">
          <Image
            src={activeSlide.backdrop || activeSlide.poster}
            alt={activeSlide.title}
            fill
            priority
            sizes="100vw"
            className="object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#14151c] via-[#14151c]/35 to-[#14151c]/55" />
        </div>
        <div className="relative z-10 -mt-20 px-4">
          <div className="flex items-end gap-4">
            <Link href={`/phim/${activeSlide.slug}`} className="shrink-0">
              <Image
                src={activeSlide.poster || activeSlide.backdrop}
                alt={activeSlide.title}
                width={126}
                height={186}
                priority
                className="h-[186px] w-[126px] rounded-2xl border border-white/15 object-cover shadow-2xl"
              />
            </Link>
            <div className="min-w-0 flex-1 pb-1">
              <h1 className="mb-3 line-clamp-2 font-display text-lg font-extrabold leading-snug text-white">
                {activeSlide.title}
              </h1>
              <Link
                href={`/xem-phim/${activeSlide.slug}`}
                className="mb-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6c7bff] via-[#8d9bff] to-[#c2d1fe] text-sm font-bold text-white shadow-lg"
              >
                <IconPlay className="h-4 w-4 fill-current" />
                Xem Phim
              </Link>
              <div className="grid h-10 grid-cols-2 overflow-hidden rounded-xl border border-white/15 bg-white/[0.06]">
                <button
                  type="button"
                  aria-label="Yêu thích"
                  onClick={() => void handleToggleFavorite()}
                  className={`flex items-center justify-center border-r border-white/15 ${
                    isFav ? "text-rose-400" : "text-white"
                  }`}
                >
                  <IconHeart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
                </button>
                <Link
                  href={`/phim/${activeSlide.slug}`}
                  aria-label="Chi tiết"
                  className="flex items-center justify-center text-white"
                >
                  <IconInfo className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-center gap-1.5">
            {slides.map((slide, idx) => (
              <button
                key={slide.slug}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === activeIndex ? "w-6 bg-white" : "w-1.5 bg-white/30"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
