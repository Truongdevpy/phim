"use client";

import { useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, QrCode, Shield, Smartphone, Sparkles, X } from "lucide-react";
import {
  DuxLogo,
  IconDropdownCaret,
  IconHouse,
  IconLayoutGrid,
  IconLibrary,
  IconLogIn,
  IconSearch,
  IconTv,
  IconTvMinimal,
  IconUser,
  IconUsers,
} from "@/components/icons/AuraFlixIcons";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { AuthUser } from "./LiveChatWidget";
import { COUNTRY_MENU, GENRE_MENU, MORE_MENU, type MovieItem } from "./data";
import { Footer } from "./Footer";
import { QrPairingPanel } from "./QrPairingPanel";
import { TurnstileWidget } from "./TurnstileWidget";

const AiAssistantWidget = dynamic(
  () => import("./AiAssistantWidget").then((m) => m.AiAssistantWidget),
  { ssr: false }
);
const LiveChatWidget = dynamic(
  () => import("./LiveChatWidget").then((m) => m.LiveChatWidget),
  { ssr: false }
);

type DropdownKey = "genre" | "country" | "more" | null;

const SIDEBAR_ITEMS = [
  { id: "home", label: "Trang chủ", icon: IconHouse, href: "/" },
  { id: "kr", label: "Phim Hàn", icon: IconTvMinimal, href: "/quoc-gia/han-quoc" },
  { id: "cn", label: "Phim Trung", icon: IconTv, href: "/quoc-gia/trung-quoc" },
  { id: "browse", label: "Duyệt Tìm", icon: IconLayoutGrid, href: "/duyet-tim" },
  { id: "watch", label: "Xem Chung", icon: IconUsers, href: "/xem-chung" },
  { id: "lib", label: "Thư viện", icon: IconLibrary, href: "/thu-vien" },
];

export function AuraFlixChrome({
  children,
  onOpenLoginExternal,
  onAuthChange,
}: {
  children: ReactNode;
  onOpenLoginExternal?: (openFn: () => void) => void;
  onAuthChange?: (loggedIn: boolean) => void;
}) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<DropdownKey>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<MovieItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [qrMode, setQrMode] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [aiOpen, setAiOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [onlineCount, setOnlineCount] = useState(1);
  const [onlineMembers, setOnlineMembers] = useState(0);
  const [onlineGuests, setOnlineGuests] = useState(1);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPassword, setFormPassword] = useState("");

  useEffect(() => {
    onOpenLoginExternal?.(() => setLoginOpen(true));
  }, [onOpenLoginExternal]);

  useEffect(() => {
    onAuthChange?.(Boolean(authUser));
  }, [authUser, onAuthChange]);

  // Load real session user from HTTP-only cookie
  useEffect(() => {
    let active = true;
    const loadMe = async () => {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as { user: AuthUser | null };
        if (active) setAuthUser(data.user);
      } catch {
        // ignore
      }
    };
    const id = window.setTimeout(() => void loadMe(), 0);
    fetch("/api/settings/public", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((s: { aiEnabled?: boolean; maintenanceMode?: boolean } | null) => {
        if (!active || !s) return;
        if (typeof s.aiEnabled === "boolean") setAiEnabled(s.aiEnabled);
        if (typeof s.maintenanceMode === "boolean") setMaintenanceMode(s.maintenanceMode);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      window.clearTimeout(id);
    };
  }, []);

  // Real-time presence: Supabase Realtime Presence WebSocket + /api/presence heartbeat
  useEffect(() => {
    let clientId = window.sessionStorage.getItem("dux_client_id");
    if (!clientId) {
      clientId = `tab-${Math.random().toString(36).slice(2)}-${Date.now()}`;
      window.sessionStorage.setItem("dux_client_id", clientId);
    }

    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      ? supabase.channel("dux-presence", {
          config: { presence: { key: clientId } },
        })
      : null;

    if (channel) {
      channel
        .on("presence", { event: "sync" }, () => {
          const state = channel.presenceState();
          const entries = Object.values(state).flat() as Array<{ user?: string }>;
          const count = Object.keys(state).length;
          const members = entries.filter((e) => e.user && e.user !== "Khách").length;
          if (count > 0) {
            setOnlineCount(count);
            setOnlineMembers(members);
            setOnlineGuests(Math.max(0, count - members));
          }
        })
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            void channel.track({
              path: pathname,
              user: authUser?.name ?? "Khách",
              joinedAt: new Date().toISOString(),
            });
          }
        });
    }

    const ping = async (trackPath?: string) => {
      try {
        const res = await fetch("/api/presence", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientId, path: trackPath }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { onlineTotal: number };
        if (!channel) setOnlineCount(Math.max(1, data.onlineTotal));
      } catch {
        // ignore
      }
    };

    const lastTracked = window.sessionStorage.getItem("dux_last_tracked_path");
    const shouldTrackView = !pathname.startsWith("/admin") && lastTracked !== pathname;
    if (shouldTrackView) {
      window.sessionStorage.setItem("dux_last_tracked_path", pathname);
    }
    const initId = window.setTimeout(
      () => void ping(shouldTrackView ? pathname : undefined),
      0
    );
    const intervalId = window.setInterval(() => void ping(), 15_000);

    const onUnload = () => {
      try {
        const blob = new Blob(
          [JSON.stringify({ clientId, leave: true })],
          { type: "application/json" }
        );
        navigator.sendBeacon("/api/presence", blob);
      } catch {
        // ignore
      }
    };
    window.addEventListener("pagehide", onUnload);

    return () => {
      if (channel && supabase) void supabase.removeChannel(channel);
      window.clearTimeout(initId);
      window.clearInterval(intervalId);
      window.removeEventListener("pagehide", onUnload);
    };
  }, [pathname, authUser?.name]);

  // Debounced live search via /api/search (KKPhim + NguonC)
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      const id = window.setTimeout(() => setSearchResults([]), 0);
      return () => window.clearTimeout(id);
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (!res.ok || !active) return;
        const data = (await res.json()) as { items: MovieItem[] };
        if (active) setSearchResults(data.items ?? []);
      } finally {
        if (active) setSearching(false);
      }
    }, 300);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const endpoint =
        authMode === "register" ? "/api/auth/register" : "/api/auth/login";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          authMode === "register"
            ? {
                name: formName,
                email: formEmail,
                password: formPassword,
                turnstileToken,
                website: honeypot,
              }
            : {
                email: formEmail,
                password: formPassword,
                turnstileToken,
                website: honeypot,
              }
        ),
      });
      const data = (await res.json()) as { user?: AuthUser; error?: string };
      if (!res.ok || !data.user) {
        setAuthError(data.error ?? "Đăng nhập thất bại");
        return;
      }
      setAuthUser(data.user);
      setLoginOpen(false);
      setFormPassword("");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setAuthUser(null);
    setLoginOpen(false);
  };

  return (
    <div id="top" className="min-h-screen bg-[#14151c] text-[#f3f4f6]">
      {/* DESKTOP TOP HEADER (md+) */}
      <nav
        aria-label="Thanh điều hướng chính"
        onMouseLeave={() => setOpenMenu(null)}
        className={`fixed top-0 z-[100] hidden h-16 w-full items-center justify-between gap-3 px-4 transition-all duration-300 md:flex lg:px-6 ${
          scrolled ? "af-header-glass" : "border-none bg-transparent shadow-none"
        }`}
      >
        <Link href="/" className="flex shrink-0 items-center">
          <DuxLogo className="h-9 w-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.5)]" />
        </Link>

        <div className="flex items-center gap-3.5 text-sm font-semibold text-gray-200 lg:gap-5">
          <Link href="/danh-sach/phim-le" className="whitespace-nowrap transition hover:text-white">
            Phim Lẻ
          </Link>
          <Link href="/danh-sach/phim-bo" className="whitespace-nowrap transition hover:text-white">
            Phim Bộ
          </Link>
          <Link href="/danh-sach/tv-shows" className="whitespace-nowrap transition hover:text-white">
            TV Shows
          </Link>

          {/* Thể Loại Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "genre" ? null : "genre")}
              onMouseEnter={() => setOpenMenu("genre")}
              className="inline-flex items-center gap-1.5 whitespace-nowrap transition hover:text-white"
            >
              Thể Loại <IconDropdownCaret className="h-2.5 w-2.5 opacity-80" />
            </button>
            {openMenu === "genre" ? (
              <div className="af-dropdown-panel animate-aura-pop-in absolute left-0 top-full mt-3 grid w-[420px] grid-cols-3 gap-1 rounded-2xl p-3">
                {GENRE_MENU.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setOpenMenu(null)}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-300 transition hover:bg-white/10 hover:text-white"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          {/* Quốc Gia Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "country" ? null : "country")}
              onMouseEnter={() => setOpenMenu("country")}
              className="inline-flex items-center gap-1.5 whitespace-nowrap transition hover:text-white"
            >
              Quốc Gia <IconDropdownCaret className="h-2.5 w-2.5 opacity-80" />
            </button>
            {openMenu === "country" ? (
              <div className="af-dropdown-panel animate-aura-pop-in absolute left-0 top-full mt-3 grid w-[360px] grid-cols-3 gap-1 rounded-2xl p-3">
                {COUNTRY_MENU.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setOpenMenu(null)}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-300 transition hover:bg-white/10 hover:text-white"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>

          {/* Thêm Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "more" ? null : "more")}
              onMouseEnter={() => setOpenMenu("more")}
              className="inline-flex items-center gap-1.5 whitespace-nowrap transition hover:text-white"
            >
              Thêm <IconDropdownCaret className="h-2.5 w-2.5 opacity-80" />
            </button>
            {openMenu === "more" ? (
              <div className="af-dropdown-panel animate-aura-pop-in absolute right-0 top-full mt-3 grid w-[300px] grid-cols-2 gap-1 rounded-2xl p-3">
                {MORE_MENU.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setOpenMenu(null)}
                    className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-300 transition hover:bg-white/10 hover:text-white"
                  >
                    {item.label}
                  </Link>
                ))}
                {authUser?.role === "admin" ? (
                  <Link
                    href="/admin"
                    onClick={() => setOpenMenu(null)}
                    className="col-span-2 mt-1 flex items-center gap-1.5 rounded-lg border border-amber-400/25 bg-amber-400/10 px-2.5 py-1.5 text-xs font-bold text-amber-300 transition hover:bg-amber-400/20"
                  >
                    <Shield className="h-3.5 w-3.5" />
                    Trang Quản Trị (Admin)
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Live Search Input */}
          <div className="group relative w-[190px] lg:w-[240px] xl:w-[260px]">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/60 transition-colors group-focus-within:text-[#7b93fe] xl:h-4 xl:w-4" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm phim thật (KKPhim/NguonC)..."
              className="h-9 w-full rounded-full border border-white/15 bg-white/[0.08] pl-9 pr-4 text-xs text-white placeholder:text-gray-400 backdrop-blur-md focus:border-[#7b93fe] focus:outline-none"
            />
            {searching || searchResults.length > 0 ? (
              <div className="af-dropdown-panel animate-aura-pop-in absolute right-0 top-full mt-2 w-[340px] rounded-2xl p-2">
                {searching ? (
                  <p className="p-2 text-xs text-gray-400">Đang tìm phim...</p>
                ) : (
                  searchResults.slice(0, 6).map((movie) => (
                    <Link
                      key={movie.slug}
                      href={`/phim/${movie.slug}`}
                      onClick={() => {
                        setSearchQuery("");
                        setSearchResults([]);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-white/10"
                    >
                      <img
                        src={movie.poster || movie.image}
                        alt={movie.title}
                        className="h-12 w-9 shrink-0 rounded object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-white">
                          {movie.title}
                        </p>
                        <p className="truncate text-[11px] text-gray-400">
                          {movie.originalTitle} {movie.year ? `• ${movie.year}` : ""}
                        </p>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            ) : null}
          </div>

          {/* Login / Profile */}
          {authUser ? (
            <div className="flex items-center gap-2">
              {authUser.role === "admin" ? (
                <Link
                  href="/admin"
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-400/30 bg-amber-400/10 px-3 text-xs font-bold text-amber-300 transition hover:bg-amber-400/20"
                >
                  <Shield className="h-3.5 w-3.5" />
                  Admin
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.08] px-3 text-xs font-bold text-white transition hover:bg-white/15"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#7b93fe] text-[10px] font-black text-[#0d0f1a]">
                  {authUser.name[0]?.toUpperCase() ?? "U"}
                </span>
                <span className="max-w-[90px] truncate">{authUser.name}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="group inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.08] px-4 text-xs font-bold text-white transition hover:bg-white/15"
            >
              <IconLogIn className="h-3.5 w-3.5 shrink-0 text-zinc-300 transition-colors group-hover:text-white" />
              Đăng nhập
            </button>
          )}
        </div>
      </nav>

      {/* MOBILE TOP HEADER (<md) */}
      <header
        data-af-mobile-header="true"
        className={`fixed top-0 z-[100] flex h-14 w-full items-center justify-between px-4 transition md:hidden ${
          scrolled ? "bg-[#14151c]/90 backdrop-blur-xl" : "bg-transparent"
        }`}
      >
        <Link href="/" className="flex items-center">
          <DuxLogo className="h-7 w-auto" />
        </Link>
        <div className="flex items-center gap-3.5 text-white">
          <button
            type="button"
            aria-label="Tìm kiếm phim"
            onClick={() => setMobileSearchOpen((v) => !v)}
          >
            <IconSearch className="h-[22px] w-[22px] stroke-[2.2] text-white" />
          </button>
          <Link href="/duyet-tim" aria-label="Duyệt Tìm">
            <IconLayoutGrid className="h-[22px] w-[22px] stroke-[2]" />
          </Link>
        </div>
      </header>

      {/* Mobile Search Bar Drawer */}
      {mobileSearchOpen ? (
        <div className="fixed inset-x-0 top-14 z-[95] border-b border-white/10 bg-[#14151c]/95 p-3 backdrop-blur-xl md:hidden">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm phim thật..."
            className="h-10 w-full rounded-xl border border-white/15 bg-white/[0.08] px-4 text-sm text-white placeholder:text-gray-400 focus:border-[#7b93fe] focus:outline-none"
          />
          {searchResults.length > 0 ? (
            <div className="mt-2 space-y-1">
              {searchResults.slice(0, 5).map((movie) => (
                <Link
                  key={movie.slug}
                  href={`/phim/${movie.slug}`}
                  onClick={() => {
                    setMobileSearchOpen(false);
                    setSearchQuery("");
                    setSearchResults([]);
                  }}
                  className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-white/10"
                >
                  <img
                    src={movie.poster || movie.image}
                    alt={movie.title}
                    className="h-10 w-8 rounded object-cover"
                  />
                  <span className="truncate text-xs font-bold text-white">
                    {movie.title}
                  </span>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* LEFT DESKTOP SIDEBAR RAIL (76px, full-height evenly spaced) */}
      <aside
        aria-label="Desktop Navigation Sidebar"
        className="no-scrollbar fixed bottom-0 left-0 top-16 z-40 hidden w-[76px] flex-col items-center justify-between border-r border-white/[0.04] bg-[#0e1017]/65 py-4 backdrop-blur-md md:flex"
      >
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.id}
              href={item.href}
              className={`group relative flex w-full flex-1 cursor-pointer select-none flex-col items-center justify-center rounded-2xl bg-transparent px-1 text-[11px] font-semibold transition-all duration-200 ${
                active ? "text-[#7b93fe]" : "text-gray-400 hover:text-white"
              }`}
            >
              {active ? (
                <span className="absolute left-0 top-1/2 h-8 w-[3.5px] -translate-y-1/2 rounded-r-full bg-[#7b93fe] shadow-[0_0_14px_rgba(123,147,254,0.95)]" />
              ) : null}
              <Icon
                className={`h-[22px] w-[22px] stroke-[2.2] transition-all duration-200 ${
                  active
                    ? "scale-110 text-[#7b93fe] drop-shadow-[0_0_12px_rgba(123,147,254,0.65)]"
                    : "text-white/80 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)] group-hover:scale-105 group-hover:text-white"
                }`}
              />
              <span className="mt-1.5 text-center leading-tight">{item.label}</span>
            </Link>
          );
        })}
      </aside>

      {/* MAIN CONTENT */}
      <main className="pb-20 md:pb-0">
        {children}
        <Footer />
      </main>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Thanh điều hướng dưới"
        className="fixed bottom-0 left-0 right-0 z-[90] grid h-[61px] grid-cols-5 border-t border-white/[0.08] bg-[#13141a] md:hidden"
      >
        {[
          { label: "Trang Chủ", icon: IconHouse, href: "/" },
          { label: "Duyệt Tìm", icon: IconLayoutGrid, href: "/duyet-tim" },
          { label: "Xem Chung", icon: IconUsers, href: "/xem-chung" },
          { label: "Thư Viện", icon: IconLibrary, href: "/thu-vien" },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.label}
              href={tab.href}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors duration-150 ${
                active ? "text-white" : "text-[#80828b]"
              }`}
            >
              <Icon
                className={`h-[22px] w-[22px] transition-colors duration-150 ${
                  active ? "fill-white stroke-[2] text-white" : "stroke-[1.9] text-[#80828b]"
                }`}
              />
              {tab.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setLoginOpen(true)}
          className="flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-[#80828b]"
        >
          <IconUser className="h-[22px] w-[22px] stroke-[1.9] text-[#80828b]" />
          Tài Khoản
        </button>
      </nav>

      {/* FLOATING BOTTOM-RIGHT WIDGETS (AI + REAL Online Presence Counter) */}
      <div className="fixed bottom-20 right-4 z-50 flex flex-col items-center gap-3.5 md:bottom-6 md:right-6">
        {aiEnabled ? (
          <button
            type="button"
            aria-label="Trợ lý AI gợi ý phim PhimMoi"
            onClick={() => {
              setChatOpen(false);
              setAiOpen((v) => !v);
            }}
            className="relative flex h-12 w-12 flex-col items-center justify-center rounded-full border border-[#7b93fe]/70 bg-gradient-to-br from-[#382d7a] via-[#1c2344] to-[#111524] text-white shadow-[0_0_24px_rgba(123,147,254,0.55)] transition hover:scale-110"
          >
            <Sparkles className="h-4 w-4 text-[#c2d1fe]" />
            <span className="text-[9px] font-black tracking-wider">AI</span>
          </button>
        ) : null}

        <button
          type="button"
          aria-label="Mở Kênh Chat Tổng"
          onClick={() => {
            setAiOpen(false);
            setChatOpen((v) => !v);
          }}
          className="auraflix-orbit-loader flex h-12 w-12 items-center justify-center bg-[#181b28]/90 text-xs font-extrabold text-white transition hover:scale-110"
        >
          <span aria-hidden="true" className="auraflix-orbit-inner one" />
          <span aria-hidden="true" className="auraflix-orbit-inner two" />
          <span aria-hidden="true" className="auraflix-orbit-inner three" />
          <span className="relative z-10">{onlineCount}</span>
        </button>
      </div>

      {/* REAL AI ASSISTANT & LIVE CHAT WIDGETS (lazy-loaded on demand) */}
      {aiOpen && aiEnabled ? (
        <AiAssistantWidget open={aiOpen} onClose={() => setAiOpen(false)} />
      ) : null}
      {maintenanceMode && authUser?.role !== "admin" && !pathname.startsWith("/admin") ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0d0f16]/95 p-6 text-center backdrop-blur-md">
          <div className="max-w-md rounded-2xl border border-amber-400/30 bg-[#1a1c26] p-8 shadow-2xl">
            <DuxLogo className="mx-auto h-9 w-auto" />
            <h2 className="mt-4 font-display text-xl font-black text-white">
              Hệ thống đang bảo trì nâng cấp
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-gray-400">
              PhimMoi đang tạm dừng để bảo trì và nâng cấp chất lượng phát phim. Vui lòng quay lại sau ít phút!
            </p>
          </div>
        </div>
      ) : null}
      {chatOpen ? (
        <LiveChatWidget
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          user={authUser}
          onOpenLogin={() => setLoginOpen(true)}
          onlineTotal={onlineCount}
          onlineMembers={onlineMembers}
          onlineGuests={onlineGuests}
        />
      ) : null}

      {/* REAL AUTH MODAL (Login / Register / Logout) */}
      {loginOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[140] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setLoginOpen(false)}
        >
          <div
            className={`animate-aura-pop-in relative w-full overflow-hidden rounded-2xl border border-white/15 bg-[#1a2030] shadow-2xl ${
              authUser ? "max-w-sm p-6" : "max-w-[740px]"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Đóng"
              onClick={() => {
                setLoginOpen(false);
                setQrMode(false);
              }}
              className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>

            {authUser ? (
              <div>
                <h3 className="font-display text-xl font-extrabold text-white">
                  {authUser.name}
                </h3>
                <p className="mt-1 text-xs text-gray-400">
                  {authUser.email} • Quyền: <strong className="text-[#7b93fe]">{authUser.role}</strong>
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <Link
                    href="/tai-khoan"
                    onClick={() => setLoginOpen(false)}
                    className="flex h-10 items-center justify-center rounded-xl border border-[#7b93fe]/30 bg-[#7b93fe]/10 text-xs font-bold text-[#c2d1fe] hover:bg-[#7b93fe]/20"
                  >
                    Hồ sơ &amp; Đổi mật khẩu
                  </Link>
                  <Link
                    href="/thu-vien"
                    onClick={() => setLoginOpen(false)}
                    className="flex h-10 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-xs font-bold text-white hover:bg-white/10"
                  >
                    Mở Thư Viện &amp; Lịch Sử Xem
                  </Link>
                  <Link
                    href="/pair"
                    onClick={() => setLoginOpen(false)}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-emerald-400/25 bg-emerald-500/10 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
                  >
                    <Smartphone className="h-4 w-4" />
                    Thiết bị &amp; bảo mật (Kết nối QR)
                  </Link>
                  {authUser.role === "admin" ? (
                    <Link
                      href="/admin"
                      onClick={() => setLoginOpen(false)}
                      className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#f9b538] text-xs font-extrabold text-[#140e06]"
                    >
                      <Shield className="h-4 w-4" />
                      Vào PhimMoi Admin Studio
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
                  >
                    <LogOut className="h-4 w-4" />
                    Đăng xuất
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="relative hidden min-h-[420px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#232946] via-[#171928] to-[#0f111a] p-6 md:col-span-5 md:flex">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(123,147,254,0.28),transparent_60%)]" />
                  <div className="relative z-10">
                    <DuxLogo />
                  </div>
                  <div className="relative z-10 text-center">
                    <p className="font-display text-lg font-black uppercase leading-snug text-white">
                      ĐĂNG NHẬP ĐỂ NHẬN ƯU ĐÃI ĐẶC BIỆT
                    </p>
                    <p className="mt-2 text-[11px] leading-relaxed text-gray-300">
                      Mở khóa Khung Avatar, Danh hiệu &amp; Lưu tiến độ xem phim trên mọi thiết bị
                    </p>
                  </div>
                </div>

                <div className="p-6 md:col-span-7">
                  {qrMode ? (
                    <QrPairingPanel
                      onBack={() => setQrMode(false)}
                      onPaired={(u) => {
                        setAuthUser(u);
                        setQrMode(false);
                        setLoginOpen(false);
                      }}
                    />
                  ) : (
                    <div>
                      <div className="mb-4 flex gap-2 rounded-xl bg-[#14151c] p-1">
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode("login");
                            setAuthError(null);
                          }}
                          className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                            authMode === "login"
                              ? "bg-[#7b93fe] text-[#0d0f1a]"
                              : "text-gray-400 hover:text-white"
                          }`}
                        >
                          Đăng nhập
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode("register");
                            setAuthError(null);
                          }}
                          className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                            authMode === "register"
                              ? "bg-[#7b93fe] text-[#0d0f1a]"
                              : "text-gray-400 hover:text-white"
                          }`}
                        >
                          Đăng ký
                        </button>
                      </div>

                      {authError ? (
                        <p className="mb-3 rounded-lg border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                          {authError}
                        </p>
                      ) : null}

                      <form className="space-y-3" onSubmit={(e) => void handleAuthSubmit(e)}>
                        {/* Honeypot trap for automated spam bots */}
                        <input
                          type="text"
                          name="website"
                          tabIndex={-1}
                          autoComplete="off"
                          value={honeypot}
                          onChange={(e) => setHoneypot(e.target.value)}
                          className="hidden"
                          aria-hidden="true"
                        />
                        {authMode === "register" ? (
                          <input
                            type="text"
                            required
                            value={formName}
                            onChange={(e) => setFormName(e.target.value)}
                            placeholder="Tên hiển thị"
                            className="h-10 w-full rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-sm text-white placeholder:text-gray-500 focus:border-[#7b93fe] focus:outline-none"
                          />
                        ) : null}
                        <input
                          type="email"
                          required
                          value={formEmail}
                          onChange={(e) => setFormEmail(e.target.value)}
                          placeholder="Nhập Email của bạn"
                          className="h-10 w-full rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-sm text-white placeholder:text-gray-500 focus:border-[#7b93fe] focus:outline-none"
                        />
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={formPassword}
                          onChange={(e) => setFormPassword(e.target.value)}
                          placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                          className="h-10 w-full rounded-xl border border-white/15 bg-[#14151c] px-3.5 text-sm text-white placeholder:text-gray-500 focus:border-[#7b93fe] focus:outline-none"
                        />

                        <TurnstileWidget onToken={setTurnstileToken} />

                        <button
                          type="submit"
                          disabled={authBusy}
                          className="h-10 w-full rounded-xl bg-emerald-500 text-sm font-bold text-[#0b1510] transition hover:bg-emerald-400 disabled:opacity-60"
                        >
                          {authBusy
                            ? "Đang xử lý..."
                            : authMode === "register"
                              ? "Tạo tài khoản"
                              : "Đăng nhập"}
                        </button>
                      </form>

                      <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
                        <button
                          type="button"
                          onClick={() => {
                            setAuthError(null);
                            setQrMode(true);
                          }}
                          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/25 bg-[#14151c] text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/10"
                        >
                          <QrCode className="h-4 w-4" />
                          Đăng nhập nhanh bằng mã QR (TV / Máy tính)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
