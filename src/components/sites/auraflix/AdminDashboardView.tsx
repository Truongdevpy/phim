"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bot,
  Check,
  ClipboardList,
  Film,
  Globe,
  Lock,
  Megaphone,
  MessageSquare,
  Pin,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import { DuxLogo } from "@/components/icons/AuraFlixIcons";
import { AdsManager } from "./AdsManager";
import { AiPoolManager } from "./AiPoolManager";

type AdminTab = "overview" | "visitors" | "reports" | "chat" | "comments" | "members" | "ai-pool" | "ads" | "audit";

interface AdminPayload {
  stats: { online: number; views: number; visitors?: number; comments: number; users: number };
  visitors?: Array<{
    ip: string;
    country: string;
    city: string;
    last_path: string;
    user_agent: string;
    visit_count: number;
    first_seen: string;
    last_seen: string;
  }>;
  dailyViews: Array<{ date: string; count: number }>;
  topMovies: Array<{ slug: string; count: number }>;
  settings: Record<string, string>;
  messages: Array<{
    id: number;
    room_id: string;
    user_name: string;
    role: string;
    text: string | null;
    created_at: string;
  }>;
  comments: Array<{
    id: number;
    movie_slug: string;
    movie_title: string;
    user_name: string;
    rating: number;
    text: string;
    created_at: string;
  }>;
  members: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    exp: number;
    muted: boolean;
  }>;
  reports: Array<{
    id: number;
    movie_slug: string;
    movie_title: string;
    episode_label: string;
    server_name: string;
    reason: string;
    reporter_name: string;
    status: "open" | "resolved";
    created_at: string;
  }>;
  auditLogs: Array<{
    id: number;
    admin_name: string;
    action: string;
    target: string;
    details: string | null;
    created_at: string;
  }>;
}

export function AdminDashboardView() {
  const [tab, setTab] = useState<AdminTab>("overview");
  const [data, setData] = useState<AdminPayload | null>(null);
  const [authStatus, setAuthStatus] = useState<"loading" | "unauthorized" | "ok">("loading");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [heroSlugs, setHeroSlugs] = useState("");
  const [adText, setAdText] = useState("");
  const [adHref, setAdHref] = useState("");
  const [pinnedNotice, setPinnedNotice] = useState("");
  const [memberSearch, setMemberSearch] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2500);
  };

  const fetchAdmin = async () => {
    const res = await fetch("/api/admin", { cache: "no-store" });
    if (res.status === 401 || res.status === 403 || res.status === 503) {
      setAuthStatus("unauthorized");
      return;
    }
    if (!res.ok) return;
    const payload = (await res.json()) as AdminPayload;
    setData(payload);
    setPinnedNotice(payload.settings.pinned_notice ?? "");
    setAdText(payload.settings.ad_banner_text ?? "");
    setAdHref(payload.settings.ad_banner_href ?? "");
    try {
      const arr = JSON.parse(payload.settings.pinned_hero_slugs || "[]") as string[];
      setHeroSlugs(arr.join(", "));
    } catch {
      setHeroSlugs("");
    }
    setAuthStatus("ok");
  };

  useEffect(() => {
    const id = window.setTimeout(() => void fetchAdmin(), 0);
    return () => window.clearTimeout(id);
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      setLoginErr("Sai email hoặc mật khẩu Admin.");
      return;
    }
    await fetchAdmin();
  };

  const postAdmin = async (payload: Record<string, unknown>, label: string) => {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      showToast(label);
      await fetchAdmin();
    }
  };

  if (authStatus === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#14151c] text-sm text-gray-400">
        Đang kiểm tra phân quyền Admin...
      </div>
    );
  }

  if (authStatus === "unauthorized") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#14151c] p-4 text-white">
        <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#1a2030] p-6 shadow-2xl">
          <div className="mb-4 flex items-center gap-2 text-[#f9b538]">
            <Lock className="h-5 w-5" />
            <h1 className="font-display text-lg font-extrabold text-white">
              Đăng nhập PhimMoi Admin Studio
            </h1>
          </div>
          <p className="mb-4 text-xs text-gray-400">
            Trang này được bảo vệ phân quyền. Đăng nhập bằng tài khoản Supabase có role Admin.
          </p>
          {loginErr ? (
            <p className="mb-3 rounded-lg bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
              {loginErr}
            </p>
          ) : null}
          <form onSubmit={(e) => void handleAdminLogin(e)} className="space-y-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Admin"
              className="h-10 w-full rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-sm text-white"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu Admin"
              className="h-10 w-full rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-sm text-white"
            />
            <button
              type="submit"
              className="h-10 w-full rounded-xl bg-[#f9b538] text-sm font-extrabold text-[#140e06]"
            >
              Xác thực Admin
            </button>
          </form>
          <Link
            href="/"
            className="mt-4 block text-center text-xs text-gray-400 hover:text-white"
          >
            ← Quay về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const maxDaily = Math.max(1, ...(data?.dailyViews ?? []).map((d) => d.count));
  const openReportsCount = (data?.reports ?? []).filter((r) => r.status === "open").length;
  const filteredMembers = (data?.members ?? []).filter((u) => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#14151c] text-[#f3f4f6]">
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#161926]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-gray-200 hover:bg-white/10"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Về trang chủ
            </Link>
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#f9b538]" />
              <DuxLogo className="h-7 w-auto" />
              <span className="rounded-md bg-[#f9b538]/15 px-2 py-0.5 text-[11px] font-black text-[#f9b538]">
                ADMIN
              </span>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-400">
            ● {data?.stats.online ?? 0} Online thật
          </span>
        </div>
      </header>

      {toast ? (
        <div className="fixed right-6 top-20 z-50 flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-[#182420] px-4 py-2.5 text-xs font-bold text-emerald-300 shadow-2xl">
          <Check className="h-4 w-4" />
          {toast}
        </div>
      ) : null}

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {/* KPI STATS */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[
            { label: "Người dùng Online thật", value: data?.stats.online ?? 0, color: "text-emerald-400" },
            { label: "Số người đã truy cập (IP)", value: data?.stats.visitors ?? 0, color: "text-cyan-400" },
            { label: "Tổng lượt xem trang", value: data?.stats.views ?? 0, color: "text-[#7b93fe]" },
            { label: "Tổng bình luận", value: data?.stats.comments ?? 0, color: "text-[#f9b538]" },
            { label: "Báo lỗi chờ xử lý", value: openReportsCount, color: "text-rose-400" },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-white/[0.08] bg-[#1a2030]/90 p-5"
            >
              <p className="text-xs font-semibold text-gray-400">{s.label}</p>
              <p className={`mt-2 font-brand text-3xl font-black ${s.color}`}>
                {s.value}
              </p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-white/[0.08] pb-4">
          {(
            [
              { id: "overview", label: "Thống kê & Hero Banner", icon: BarChart3 },
              { id: "visitors", label: `Khách truy cập (${data?.stats.visitors ?? 0})`, icon: Globe },
              { id: "reports", label: `Báo lỗi phim (${openReportsCount})`, icon: AlertTriangle },
              { id: "chat", label: "Kiểm duyệt Chat", icon: MessageSquare },
              { id: "comments", label: "Kiểm duyệt Bình luận", icon: Megaphone },
              { id: "members", label: "Thành viên", icon: Users },
              { id: "ai-pool", label: "Bể AI & Key", icon: Bot },
              { id: "ads", label: "Quảng cáo & Banner", icon: Megaphone },
              { id: "audit", label: "Audit Log", icon: ClipboardList },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold ${
                  tab === t.id
                    ? "bg-[#7b93fe] text-[#0d0f1a]"
                    : "border border-white/10 bg-[#1a2030] text-gray-300"
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === "overview" ? (
          <div className="mt-6 space-y-6">
            {/* 7-Day Views Chart + Top Movies */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-white/10 bg-[#1a2030] p-5 lg:col-span-7">
                <h2 className="mb-4 flex items-center gap-2 font-display text-base font-extrabold text-white">
                  <BarChart3 className="h-4 w-4 text-[#7b93fe]" />
                  Lượt xem 7 ngày gần nhất
                </h2>
                <div className="flex h-44 items-end gap-3 pt-4">
                  {(data?.dailyViews ?? []).map((d) => (
                    <div key={d.date} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="text-[11px] font-bold text-[#c2d1fe]">{d.count}</span>
                      <div
                        style={{ height: `${Math.max(8, (d.count / maxDaily) * 120)}px` }}
                        className="w-full rounded-t-lg bg-gradient-to-t from-[#4f68eb] to-[#7b93fe]"
                      />
                      <span className="text-[10px] text-gray-400">{d.date}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#1a2030] p-5 lg:col-span-5">
                <h2 className="mb-3 flex items-center gap-2 font-display text-base font-extrabold text-white">
                  <Film className="h-4 w-4 text-[#f9b538]" />
                  Phim xem nhiều nhất
                </h2>
                <div className="space-y-2 text-xs">
                  {(data?.topMovies ?? []).length === 0 ? (
                    <p className="text-gray-400">Chưa có dữ liệu lượt xem phim.</p>
                  ) : (
                    (data?.topMovies ?? []).map((m, idx) => (
                      <div
                        key={m.slug}
                        className="flex items-center justify-between rounded-xl bg-[#14151c] px-3 py-2"
                      >
                        <Link
                          href={`/phim/${m.slug}`}
                          className="truncate font-semibold text-white hover:text-[#7b93fe]"
                        >
                          #{idx + 1} {m.slug}
                        </Link>
                        <span className="shrink-0 font-bold text-emerald-400">
                          {m.count} lượt
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Hero Pin & Ad Banner */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-[#1a2030] p-5">
                <h2 className="font-display text-base font-extrabold text-white">
                  Ghim phim lên Hero Banner
                </h2>
                <input
                  type="text"
                  value={heroSlugs}
                  onChange={(e) => setHeroSlugs(e.target.value)}
                  placeholder="slug-1, slug-2"
                  className="mt-3 h-10 w-full rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const arr = heroSlugs.split(",").map((s) => s.trim()).filter(Boolean);
                    void postAdmin(
                      { action: "updateSetting", key: "pinned_hero_slugs", value: JSON.stringify(arr) },
                      "Đã lưu danh sách ghim Hero!"
                    );
                  }}
                  className="mt-3 h-9 rounded-xl bg-[#f9b538] px-4 text-xs font-extrabold text-[#140e06]"
                >
                  Lưu Hero Banner
                </button>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#1a2030] p-5">
                <h2 className="font-display text-base font-extrabold text-white">
                  Banner Quảng cáo đầu trang
                </h2>
                <input
                  type="text"
                  value={adText}
                  onChange={(e) => setAdText(e.target.value)}
                  placeholder="Nội dung banner (để trống để ẩn)"
                  className="mt-3 h-10 w-full rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={adHref}
                  onChange={(e) => setAdHref(e.target.value)}
                  placeholder="Đường dẫn đích (VD: /xem-chung)"
                  className="mt-2.5 h-10 w-full rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await postAdmin(
                      { action: "updateSetting", key: "ad_banner_text", value: adText },
                      "Đã cập nhật Banner!"
                    );
                    await postAdmin(
                      { action: "updateSetting", key: "ad_banner_href", value: adHref },
                      "Đã cập nhật Link Banner!"
                    );
                  }}
                  className="mt-3 h-9 rounded-xl bg-[#7b93fe] px-4 text-xs font-extrabold text-[#0d0f1a]"
                >
                  Cập nhật Banner
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {tab === "reports" ? (
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#1a2030] p-5">
            <h2 className="mb-4 font-display text-base font-extrabold text-white">
              Báo lỗi phát phim từ người xem ({data?.reports.length ?? 0})
            </h2>
            <div className="space-y-2.5">
              {(data?.reports ?? []).map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#14151c] p-3.5 text-xs"
                >
                  <div>
                    <Link
                      href={`/xem-phim/${r.movie_slug}`}
                      className="font-bold text-white hover:text-[#7b93fe]"
                    >
                      {r.movie_title} ({r.episode_label})
                    </Link>
                    <p className="mt-0.5 text-gray-400">
                      Server: <span className="text-amber-300">{r.server_name}</span> · Lý do:{" "}
                      <span className="text-rose-300">{r.reason}</span> · Báo bởi: {r.reporter_name}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {r.status === "open" ? (
                      <button
                        type="button"
                        onClick={() =>
                          void postAdmin({ action: "resolveReport", id: r.id }, "Đã đánh dấu đã xử lý!")
                        }
                        className="rounded-lg bg-emerald-500/20 px-3 py-1 font-bold text-emerald-300"
                      >
                        Đánh dấu đã sửa
                      </button>
                    ) : (
                      <span className="rounded-lg bg-white/10 px-2.5 py-1 text-gray-400">
                        Đã xử lý
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        void postAdmin({ action: "deleteReport", id: r.id }, "Đã xóa báo lỗi.")
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {tab === "chat" ? (
          <div className="mt-6 space-y-6">
            <div className="rounded-2xl border border-white/10 bg-[#1a2030] p-5">
              <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-white">
                <Pin className="h-4 w-4 text-[#f9b538]" />
                Tin nhắn Ghim (Kênh Chat Tổng)
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  type="text"
                  value={pinnedNotice}
                  onChange={(e) => setPinnedNotice(e.target.value)}
                  placeholder="Nhập thông báo ghim hoặc bấm nút Ghim ở tin nhắn bên dưới..."
                  className="h-10 min-w-[200px] flex-1 rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    void postAdmin(
                      { action: "updateSetting", key: "pinned_notice", value: pinnedNotice },
                      "Đã lưu tin ghim!"
                    )
                  }
                  className="h-10 rounded-xl bg-[#f9b538] px-4 text-xs font-extrabold text-[#140e06]"
                >
                  Lưu ghim
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPinnedNotice("");
                    void postAdmin(
                      { action: "updateSetting", key: "pinned_notice", value: "" },
                      "Đã bỏ ghim tin nhắn!"
                    );
                  }}
                  className="h-10 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-bold text-gray-300 hover:bg-white/10"
                >
                  Bỏ ghim
                </button>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {[
                  {
                    key: "chat_enabled" as const,
                    label: "Kênh Chat Tổng",
                    active: data?.settings.chat_enabled !== "0",
                    nextValue: data?.settings.chat_enabled !== "0" ? "0" : "1",
                  },
                  {
                    key: "ai_enabled" as const,
                    label: "Trợ lý AI",
                    active: data?.settings.ai_enabled !== "0",
                    nextValue: data?.settings.ai_enabled !== "0" ? "0" : "1",
                  },
                  {
                    key: "maintenance_mode" as const,
                    label: "Chế độ Bảo trì Web",
                    active: data?.settings.maintenance_mode === "1",
                    nextValue: data?.settings.maintenance_mode === "1" ? "0" : "1",
                  },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      void postAdmin(
                        { action: "updateSetting", key: item.key, value: item.nextValue },
                        `Đã cập nhật ${item.label}`
                      )
                    }
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-bold ${
                      item.active
                        ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                        : "border-white/10 bg-[#14151c] text-gray-400"
                    }`}
                  >
                    <span>{item.label}</span>
                    <span>{item.active ? "BẬT" : "TẮT"}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#1a2030] p-5">
              <h2 className="mb-3 font-display text-base font-extrabold text-white">
                Tin nhắn phòng chat ({data?.messages.length ?? 0})
              </h2>
              <div className="space-y-2">
                {(data?.messages ?? []).map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#14151c] p-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-white">{m.user_name}</span>{" "}
                      <span className="text-gray-500">({m.room_id})</span>
                      <p className="mt-0.5 text-gray-300">{m.text}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {m.text ? (
                        <button
                          type="button"
                          title="Ghim tin nhắn này lên đầu Kênh Chat Tổng"
                          onClick={() => {
                            const pinVal = `${m.user_name}: ${m.text}`;
                            setPinnedNotice(pinVal);
                            void postAdmin(
                              { action: "updateSetting", key: "pinned_notice", value: pinVal },
                              "Đã ghim tin nhắn lên Kênh Chat Tổng!"
                            );
                          }}
                          className="flex h-8 items-center gap-1 rounded-lg bg-amber-400/15 px-2.5 text-[11px] font-bold text-amber-300 hover:bg-amber-400/25"
                        >
                          <Pin className="h-3 w-3" />
                          Ghim
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() =>
                          void postAdmin({ action: "deleteMessage", id: m.id }, "Đã xóa tin nhắn.")
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {tab === "comments" ? (
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#1a2030] p-5">
            <h2 className="mb-4 font-display text-base font-extrabold text-white">
              Kiểm duyệt Bình luận ({data?.comments.length ?? 0})
            </h2>
            <div className="space-y-2">
              {(data?.comments ?? []).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#14151c] p-3 text-xs"
                >
                  <div>
                    <span className="font-bold text-white">{c.user_name}</span>{" "}
                    <span className="text-[#7b93fe]">— {c.movie_title}</span>{" "}
                    <span className="text-amber-300">★{c.rating}</span>
                    <p className="mt-0.5 text-gray-300">{c.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void postAdmin({ action: "deleteComment", id: c.id }, "Đã xóa bình luận.")
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {tab === "members" ? (
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#1a2030] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-base font-extrabold text-white">
                Thành viên ({filteredMembers.length})
              </h2>
              <input
                type="search"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Tìm tên, email hoặc quyền..."
                className="h-9 w-64 rounded-full border border-white/15 bg-[#14151c] px-3.5 text-xs text-white"
              />
            </div>
            <div className="space-y-2">
              {filteredMembers.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#14151c] p-3 text-xs"
                >
                  <div>
                    <span className="font-bold text-white">{u.name}</span>{" "}
                    <span className="text-gray-400">({u.email})</span>{" "}
                    <span className="rounded bg-[#7b93fe]/15 px-2 py-0.5 font-bold text-[#c2d1fe]">
                      {u.role}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void postAdmin(
                          {
                            action: "setRole",
                            userId: u.id,
                            role: u.role === "admin" ? "member" : "admin",
                          },
                          "Đã cập nhật quyền tài khoản!"
                        )
                      }
                      className="rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1 font-bold text-white hover:bg-white/10"
                    >
                      {u.role === "admin" ? "Hạ xuống Member" : "Nâng lên Admin"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void postAdmin(
                          { action: "toggleMute", userId: u.id },
                          "Đã cập nhật khóa chat!"
                        )
                      }
                      className={`rounded-lg px-3 py-1 font-bold ${
                        u.muted
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {u.muted ? "Đang khóa chat" : "Bình thường"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {tab === "ai-pool" ? (
          <div className="mt-6">
            <AiPoolManager onToast={showToast} />
          </div>
        ) : null}

        {tab === "ads" ? (
          <div className="mt-6">
            <AdsManager onToast={showToast} />
          </div>
        ) : null}

        {tab === "visitors" ? (
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#1a2030] p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-white">
                <Globe className="h-4 w-4 text-cyan-400" />
                Khách truy cập theo IP &amp; Quốc gia ({data?.stats.visitors ?? 0} IP duy nhất)
              </h2>
              <span className="text-xs text-gray-400">Hiển thị tối đa 200 IP gần nhất</span>
            </div>
            {(data?.visitors ?? []).length === 0 ? (
              <p className="text-xs text-gray-400">Chưa có dữ liệu khách truy cập (sẽ tự ghi nhận khi có lượt vào trang).</p>
            ) : (
              <>
                <div className="mb-4 flex flex-wrap gap-2">
                  {Array.from(
                    (data?.visitors ?? []).reduce((acc, v) => {
                      acc.set(v.country || "Unknown", (acc.get(v.country || "Unknown") ?? 0) + 1);
                      return acc;
                    }, new Map<string, number>())
                  )
                    .sort((a, b) => b[1] - a[1])
                    .map(([country, count]) => (
                      <span
                        key={country}
                        className="rounded-lg border border-white/10 bg-[#14151c] px-3 py-1 text-xs font-semibold text-gray-200"
                      >
                        {country}: <span className="text-cyan-400">{count}</span>
                      </span>
                    ))}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-gray-400">
                        <th className="py-2 pr-4 font-semibold">Địa chỉ IP</th>
                        <th className="py-2 pr-4 font-semibold">Quốc gia / Thành phố</th>
                        <th className="py-2 pr-4 font-semibold">Trang gần nhất</th>
                        <th className="py-2 pr-4 font-semibold">Số lượt vào</th>
                        <th className="py-2 font-semibold">Lần cuối</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {(data?.visitors ?? []).map((v) => (
                        <tr key={v.ip} className="hover:bg-white/[0.02]">
                          <td className="py-2.5 pr-4 font-mono font-semibold text-cyan-300">{v.ip}</td>
                          <td className="py-2.5 pr-4 text-white">
                            {v.country}
                            {v.city ? <span className="text-gray-400"> · {v.city}</span> : null}
                          </td>
                          <td className="max-w-[220px] truncate py-2.5 pr-4 text-[#9ea8ff]">{v.last_path}</td>
                          <td className="py-2.5 pr-4 font-bold text-emerald-400">{v.visit_count}</td>
                          <td className="py-2.5 text-gray-400">
                            {new Date(v.last_seen).toLocaleString("vi-VN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        ) : null}

        {tab === "audit" ? (
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#1a2030] p-5">
            <h2 className="mb-4 font-display text-base font-extrabold text-white">
              Nhật ký thao tác Admin (Audit Log)
            </h2>
            <div className="space-y-2 text-xs">
              {(data?.auditLogs ?? []).map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#14151c] p-3"
                >
                  <div>
                    <span className="font-bold text-[#f9b538]">{log.admin_name}</span>{" "}
                    <span className="font-semibold text-white">{log.action}</span>{" "}
                    <span className="text-[#7b93fe]">{log.target}</span>
                    {log.details ? (
                      <span className="text-gray-400"> ({log.details})</span>
                    ) : null}
                  </div>
                  <span className="text-[11px] text-gray-500">{log.created_at}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
