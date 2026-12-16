"use client";

import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { AdItem, AdPlacement } from "@/lib/ads";

export function AdBannerSlot({
  placement,
  className = "",
}: {
  placement: AdPlacement;
  className?: string;
}) {
  const [ads, setAds] = useState<AdItem[]>([]);

  useEffect(() => {
    let active = true;
    fetch(`/api/ads?placement=${encodeURIComponent(placement)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { ads?: AdItem[] } | null) => {
        if (active && Array.isArray(d?.ads)) setAds(d.ads);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [placement]);

  if (ads.length === 0) return null;

  return (
    <div className={`space-y-3 ${className}`}>
      {ads.map((ad) => (
        <a
          key={ad.id}
          href={ad.clickUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            void fetch("/api/ads", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "trackClick", id: ad.id }),
              keepalive: true,
            }).catch(() => {});
          }}
          className="group relative flex flex-col overflow-hidden rounded-2xl border border-amber-400/25 bg-gradient-to-r from-[#1e2233] via-[#1a1d2b] to-[#231f2e] transition hover:border-amber-400/50"
        >
          {ad.mediaUrl ? (
            <div className="relative w-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={ad.mediaUrl}
                alt={ad.title}
                className="max-h-36 w-full object-cover transition duration-300 group-hover:scale-[1.01]"
              />
              <span className="absolute left-3 top-2 rounded bg-black/70 px-2 py-0.5 text-[10px] font-bold text-amber-300 backdrop-blur-sm">
                {ad.badgeText || "Quảng cáo"}
              </span>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {!ad.mediaUrl ? (
                <span className="shrink-0 rounded bg-amber-400/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
                  {ad.badgeText || "Quảng cáo"}
                </span>
              ) : null}
              <p className="truncate text-xs font-bold text-white sm:text-sm">
                {ad.title}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400/15 px-3 py-1 text-[11px] font-bold text-amber-300 group-hover:bg-amber-400/25">
              Xem ngay
              <ExternalLink className="h-3 w-3" />
            </span>
          </div>
        </a>
      ))}
    </div>
  );
}
