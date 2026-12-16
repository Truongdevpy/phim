"use client";

import { useEffect, useState } from "react";
import {
  Edit3,
  ExternalLink,
  Eye,
  Film,
  Image as ImageIcon,
  Megaphone,
  Plus,
  Power,
  SkipForward,
  Trash2,
} from "lucide-react";
import type { AdItem, AdPlacement } from "@/lib/ads";

const PLACEMENT_LABELS: Record<AdPlacement, string> = {
  "home-banner": "Banner Trang Chủ",
  "player-preroll": "Video / Banner Trước Phim (Pre-roll)",
  "player-below": "Banner / Link Dưới Trình Phát",
};

export function AdsManager({ onToast }: { onToast: (msg: string) => void }) {
  const [ads, setAds] = useState<AdItem[]>([]);
  const [prerollEnabled, setPrerollEnabled] = useState(true);
  const [bannerEnabled, setBannerEnabled] = useState(true);
  const [loading, setLoading] = useState(true);

  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState("");
  const [placement, setPlacement] = useState<AdPlacement>("player-preroll");
  const [mediaUrl, setMediaUrl] = useState("");
  const [clickUrl, setClickUrl] = useState("");
  const [badgeText, setBadgeText] = useState("Quảng cáo");
  const [skipAfterSec, setSkipAfterSec] = useState(5);

  const [previewTarget, setPreviewTarget] = useState<AdItem | null>(null);

  const applyResponse = (d: {
    ads?: AdItem[];
    prerollEnabled?: boolean;
    bannerEnabled?: boolean;
  }) => {
    if (d.ads) setAds(d.ads);
    if (typeof d.prerollEnabled === "boolean") setPrerollEnabled(d.prerollEnabled);
    if (typeof d.bannerEnabled === "boolean") setBannerEnabled(d.bannerEnabled);
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      void (async () => {
        setLoading(true);
        try {
          const res = await fetch("/api/ads?all=1", { cache: "no-store" });
          if (res.ok) {
            const d = (await res.json()) as {
              ads?: AdItem[];
              prerollEnabled?: boolean;
              bannerEnabled?: boolean;
            };
            if (d.ads) setAds(d.ads);
            if (typeof d.prerollEnabled === "boolean") setPrerollEnabled(d.prerollEnabled);
            if (typeof d.bannerEnabled === "boolean") setBannerEnabled(d.bannerEnabled);
          }
        } finally {
          setLoading(false);
        }
      })();
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const resetForm = () => {
    setEditId(undefined);
    setTitle("");
    setPlacement("player-preroll");
    setMediaUrl("");
    setClickUrl("");
    setBadgeText("Quảng cáo");
    setSkipAfterSec(5);
    setPreviewTarget(null);
  };

  const handleToggleGlobal = async (field: "prerollEnabled" | "bannerEnabled") => {
    const res = await fetch("/api/ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggleGlobal", field }),
    });
    if (res.ok) {
      const d = (await res.json()) as {
        ads?: AdItem[];
        prerollEnabled?: boolean;
        bannerEnabled?: boolean;
      };
      applyResponse(d);
      onToast(
        field === "prerollEnabled"
          ? `Đã ${d.prerollEnabled ? "bật" : "tắt"} quảng cáo trước phim`
          : `Đã ${d.bannerEnabled ? "bật" : "tắt"} toàn bộ banner`
      );
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save",
        ad: {
          id: editId,
          title,
          placement,
          enabled: true,
          mediaUrl,
          clickUrl,
          badgeText,
          skipAfterSec,
        },
      }),
    });
    const d = (await res.json()) as {
      ok?: boolean;
      ads?: AdItem[];
      prerollEnabled?: boolean;
      bannerEnabled?: boolean;
      error?: string;
    };
    if (!res.ok) {
      onToast(d.error ?? "Lưu quảng cáo thất bại");
      return;
    }
    applyResponse(d);
    onToast(editId ? "Đã cập nhật quảng cáo" : "Đã thêm quảng cáo mới");
    resetForm();
  };

  const handleToggle = async (id: string) => {
    const res = await fetch("/api/ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle", id }),
    });
    if (res.ok) {
      applyResponse(await res.json());
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch("/api/ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", id }),
    });
    if (res.ok) {
      applyResponse(await res.json());
      onToast("Đã xóa quảng cáo");
    }
  };

  const startEdit = (item: AdItem) => {
    setEditId(item.id);
    setTitle(item.title);
    setPlacement(item.placement);
    setMediaUrl(item.mediaUrl);
    setClickUrl(item.clickUrl);
    setBadgeText(item.badgeText);
    setSkipAfterSec(item.skipAfterSec);
    setPreviewTarget(item);
  };

  const activePreview: AdItem = previewTarget ?? {
    id: "preview",
    title: title || "Ưu đãi thành viên PhimMoi VIP — Không giới hạn 4K",
    placement,
    enabled: true,
    mediaUrl,
    clickUrl: clickUrl || "https://phimmoi.vn",
    badgeText: badgeText || "Quảng cáo",
    skipAfterSec,
  };

  return (
    <div className="space-y-6">
      {/* Master Switches */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#1a1c26] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f9b538]/15 text-[#f9b538]">
              <Film className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Quảng cáo trước mỗi video phim</p>
              <p className="text-xs text-gray-400">Bật/tắt toàn bộ Pre-roll trên trình phát</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleToggleGlobal("prerollEnabled")}
            className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
              prerollEnabled
                ? "bg-emerald-500 text-[#0b1510]"
                : "border border-white/15 bg-white/5 text-gray-400"
            }`}
          >
            {prerollEnabled ? "ĐANG BẬT" : "ĐÃ TẮT"}
          </button>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#1a1c26] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7b93fe]/15 text-[#7b93fe]">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Hiển thị Banner Hình ảnh &amp; Link</p>
              <p className="text-xs text-gray-400">Bật/tắt banner trang chủ &amp; dưới trình phát</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleToggleGlobal("bannerEnabled")}
            className={`rounded-full px-4 py-1.5 text-xs font-extrabold transition ${
              bannerEnabled
                ? "bg-emerald-500 text-[#0b1510]"
                : "border border-white/15 bg-white/5 text-gray-400"
            }`}
          >
            {bannerEnabled ? "ĐANG BẬT" : "ĐÃ TẮT"}
          </button>
        </div>
      </div>

      {/* Form + Visual Placement Preview */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-white/10 bg-[#1a1c26] p-5 lg:col-span-7">
          <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-white">
            <Megaphone className="h-5 w-5 text-[#f9b538]" />
            {editId ? "Chỉnh sửa Quảng cáo" : "Gắn Quảng Cáo Mới (Banner, Link, Video Pre-roll)"}
          </h2>
          <p className="mt-1 text-xs text-gray-400">
            Nhập thông tin bên dưới và xem trực tiếp vị trí xuất hiện ở khung bên phải.
          </p>

          <form onSubmit={(e) => void handleSave(e)} className="mt-4 grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setPreviewTarget(null);
              }}
              placeholder="Tiêu đề / Nội dung quảng cáo"
              className="h-10 rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
            />
            <select
              value={placement}
              onChange={(e) => {
                setPlacement(e.target.value as AdPlacement);
                setPreviewTarget(null);
              }}
              className="h-10 rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
            >
              <option value="player-preroll">Video / Banner Trước Phim (Pre-roll)</option>
              <option value="home-banner">Banner Trang Chủ</option>
              <option value="player-below">Banner / Link Dưới Trình Phát</option>
            </select>

            <input
              type="url"
              value={mediaUrl}
              onChange={(e) => {
                setMediaUrl(e.target.value);
                setPreviewTarget(null);
              }}
              placeholder="Link Video (.mp4) hoặc Ảnh Banner (.jpg/.png/.webp)"
              className="h-10 rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
            />
            <input
              type="url"
              required
              value={clickUrl}
              onChange={(e) => {
                setClickUrl(e.target.value);
                setPreviewTarget(null);
              }}
              placeholder="Link đích khi bấm vào quảng cáo (https://...)"
              className="h-10 rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
            />

            <input
              type="text"
              value={badgeText}
              onChange={(e) => {
                setBadgeText(e.target.value);
                setPreviewTarget(null);
              }}
              placeholder="Nhãn hiển thị (VD: Tài trợ, Quảng cáo)"
              className="h-10 rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
            />
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={60}
                value={skipAfterSec}
                onChange={(e) => {
                  setSkipAfterSec(Number(e.target.value) || 0);
                  setPreviewTarget(null);
                }}
                className="h-10 w-24 rounded-xl border border-white/15 bg-[#14151c] px-3 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
                title="Số giây đếm ngược trước khi bỏ qua"
              />
              <span className="text-[11px] text-gray-400">giây</span>
              <button
                type="submit"
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#f9b538] px-4 text-xs font-extrabold text-[#140e06] hover:bg-[#ffbe42]"
              >
                <Plus className="h-4 w-4" />
                {editId ? "Cập nhật" : "Thêm quảng cáo"}
              </button>
              {editId ? (
                <button
                  type="button"
                  onClick={resetForm}
                  className="h-10 rounded-xl border border-white/15 px-3 text-xs text-gray-300 hover:bg-white/5"
                >
                  Hủy
                </button>
              ) : null}
            </div>
          </form>
        </div>

        {/* Live Placement Preview */}
        <div className="rounded-2xl border border-white/10 bg-[#1a1c26] p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#9ea8ff]">
              <Eye className="h-4 w-4" />
              Xem trước vị trí xuất hiện
            </h3>
            <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-gray-300">
              {PLACEMENT_LABELS[activePreview.placement]}
            </span>
          </div>

          {activePreview.placement === "player-preroll" ? (
            <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-white/15 bg-[#0d0f17]">
              {/\.(mp4|webm|ogg)(\?|$)/i.test(activePreview.mediaUrl) ? (
                <video
                  src={activePreview.mediaUrl}
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="h-full w-full object-contain bg-black"
                />
              ) : activePreview.mediaUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activePreview.mediaUrl}
                  alt={activePreview.title}
                  className="h-full w-full object-cover opacity-85"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-[11px] text-gray-500">
                  Khung Video Quảng Cáo (16:9) trước khi phát phim
                </div>
              )}
              <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent p-3">
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-black">
                    {activePreview.badgeText}
                  </span>
                  <span className="truncate text-[11px] font-bold text-white max-w-[160px]">
                    {activePreview.title}
                  </span>
                </div>
                <span className="rounded-full border border-white/25 bg-black/60 px-2 py-0.5 text-[10px] text-white">
                  Xem chi tiết ↗
                </span>
              </div>
              <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-md bg-[#f9b538] px-2.5 py-1 text-[10px] font-extrabold text-[#140e06]">
                Bỏ qua sau {activePreview.skipAfterSec}s
                <SkipForward className="h-3 w-3" />
              </div>
            </div>
          ) : (
            <div className="space-y-2 rounded-xl border border-white/10 bg-[#14151c] p-3 text-[10px] text-gray-400">
              {activePreview.placement === "home-banner" ? (
                <>
                  <div className="rounded-lg bg-white/5 p-2 text-center">Hero Banner Phim Nổi Bật</div>
                  <div className="overflow-hidden rounded-lg border border-amber-400/40 bg-[#1e2233]">
                    {activePreview.mediaUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={activePreview.mediaUrl}
                        alt={activePreview.title}
                        className="h-16 w-full object-cover"
                      />
                    ) : null}
                    <div className="flex items-center justify-between px-2.5 py-2 text-white">
                      <span className="truncate font-bold">{activePreview.title}</span>
                      <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-amber-300">
                        {activePreview.badgeText}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/5 p-2 text-center">Danh sách Phim Mới Cập Nhật</div>
                </>
              ) : (
                <>
                  <div className="rounded-lg bg-black p-3 text-center">Khung Video Phim + Server</div>
                  <div className="overflow-hidden rounded-lg border border-amber-400/40 bg-[#1e2233]">
                    {activePreview.mediaUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={activePreview.mediaUrl}
                        alt={activePreview.title}
                        className="h-16 w-full object-cover"
                      />
                    ) : null}
                    <div className="flex items-center justify-between px-2.5 py-2 text-white">
                      <span className="truncate font-bold">{activePreview.title}</span>
                      <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-amber-300">
                        {activePreview.badgeText}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-lg bg-white/5 p-2 text-center">Danh sách Tập Phim &amp; Bình Luận</div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Saved Ads List */}
      <div className="rounded-2xl border border-white/10 bg-[#1a1c26] p-5">
        <h3 className="font-display text-sm font-extrabold text-white">
          Danh sách Quảng cáo đang cấu hình ({ads.length})
        </h3>
        {loading ? (
          <p className="mt-4 text-xs text-gray-400">Đang tải...</p>
        ) : ads.length === 0 ? (
          <p className="mt-4 text-xs text-gray-400">
            Chưa có quảng cáo nào. Thêm quảng cáo mới ở khung phía trên.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {ads.map((ad) => (
              <div
                key={ad.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 md:flex-row md:items-center ${
                  ad.enabled
                    ? "border-white/10 bg-[#14151c]"
                    : "border-white/5 bg-[#14151c]/50 opacity-60"
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded bg-[#f9b538]/15 px-2 py-0.5 text-[10px] font-bold text-[#f9b538]">
                      <Film className="h-3 w-3" />
                      {PLACEMENT_LABELS[ad.placement]}
                    </span>
                    <span className="text-sm font-bold text-white">{ad.title}</span>
                    {ad.placement === "player-preroll" ? (
                      <span className="text-[11px] text-gray-400">
                        · Bỏ qua sau {ad.skipAfterSec}s
                      </span>
                    ) : null}
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      {ad.clicks ?? 0} clicks
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-400">
                    <a
                      href={ad.clickUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#7b93fe] hover:underline"
                    >
                      {ad.clickUrl}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    {ad.mediaUrl ? <span className="truncate">Media: {ad.mediaUrl}</span> : null}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewTarget(ad)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#7b93fe]/30 bg-[#7b93fe]/10 px-2.5 text-[11px] font-semibold text-[#9ea8ff] hover:bg-[#7b93fe]/20"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Xem trước
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggle(ad.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 text-[11px] font-semibold text-gray-200 hover:bg-white/10"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {ad.enabled ? "Tắt" : "Bật"}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(ad)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 text-[11px] font-semibold text-gray-200 hover:bg-white/10"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Sửa
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(ad.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
