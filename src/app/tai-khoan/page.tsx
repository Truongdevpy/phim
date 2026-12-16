"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Award, KeyRound, Loader2, ShieldCheck, Smartphone, User } from "lucide-react";
import { AuraFlixChrome } from "@/components/sites/auraflix/AuraFlixChrome";
import type { AuthUser } from "@/components/sites/auraflix/LiveChatWidget";

function getRankTitle(exp: number): { level: number; title: string; nextExp: number } {
  const level = Math.floor(exp / 50) + 1;
  const nextExp = level * 50;
  if (level >= 10) return { level, title: "Vua Điện Ảnh", nextExp };
  if (level >= 5) return { level, title: "Thợ Săn Phim", nextExp };
  if (level >= 2) return { level, title: "Mọt Phim", nextExp };
  return { level, title: "Tân Binh", nextExp };
}

export default function AccountPage() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [nameInput, setNameInput] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { user?: AuthUser | null } | null) => {
        const u = d?.user ?? null;
        setUser(u);
        if (u) setNameInput(u.name);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "updateName", name: nameInput.trim() }),
      });
      const d = (await res.json()) as { ok?: boolean; name?: string; error?: string };
      if (!res.ok) {
        setNotice({ ok: false, text: d.error ?? "Không thể cập nhật tên" });
        return;
      }
      setUser((prev) => (prev ? { ...prev, name: d.name ?? nameInput.trim() } : prev));
      setNotice({ ok: true, text: "Đã cập nhật tên hiển thị thành công!" });
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setNotice({ ok: false, text: "Mật khẩu xác nhận không khớp." });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "changePassword", newPassword }),
      });
      const d = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setNotice({ ok: false, text: d.error ?? "Không thể đổi mật khẩu" });
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setNotice({ ok: true, text: "Đã đổi mật khẩu thành công!" });
    } finally {
      setBusy(false);
    }
  };

  const rank = getRankTitle(user?.exp ?? 0);
  const progressPct = Math.min(100, Math.round((((user?.exp ?? 0) % 50) / 50) * 100));

  return (
    <AuraFlixChrome>
      <div className="af-section-frame pt-24 pb-16">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="rounded-2xl border border-white/10 bg-[#1a1c26]/95 p-6 shadow-2xl">
            <h1 className="flex items-center gap-2 font-display text-2xl font-black text-white">
              <User className="h-6 w-6 text-[#7b93fe]" />
              Hồ Sơ &amp; Bảo Mật Tài Khoản
            </h1>
            <p className="mt-1 text-xs text-gray-400">
              Quản lý thông tin cá nhân, cấp độ thành viên (EXP) và mật khẩu đăng nhập PhimMoi.
            </p>

            {loading ? (
              <p className="mt-6 text-xs text-gray-400">Đang tải thông tin tài khoản...</p>
            ) : !user ? (
              <div className="mt-6 rounded-xl border border-amber-400/25 bg-amber-500/10 p-4 text-xs text-amber-200">
                Bạn cần bấm nút <strong>Đăng nhập</strong> ở góc trên bên phải để quản lý tài khoản.
              </div>
            ) : (
              <div className="mt-6 space-y-6">
                {/* Level & EXP Card */}
                <div className="rounded-xl border border-[#7b93fe]/30 bg-gradient-to-r from-[#1f243a] to-[#161925] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Award className="h-5 w-5 text-[#f9b538]" />
                      <div>
                        <p className="text-sm font-extrabold text-white">
                          Cấp {rank.level} · {rank.title}
                        </p>
                        <p className="text-[11px] text-gray-400">{user.email}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#7b93fe]/20 px-3 py-1 text-xs font-extrabold text-[#c2d1fe]">
                      {user.exp} / {rank.nextExp} EXP
                    </span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#7b93fe] to-[#f9b538]"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-gray-400">
                    Mẹo: Bình luận phim (+5 EXP) và chat cộng đồng (+2 EXP) để lên cấp nhanh!
                  </p>
                </div>

                {notice ? (
                  <p
                    className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                      notice.ok
                        ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-200"
                        : "border-rose-500/30 bg-rose-500/15 text-rose-200"
                    }`}
                  >
                    {notice.text}
                  </p>
                ) : null}

                <div className="grid gap-6 md:grid-cols-2">
                  {/* Update Display Name */}
                  <form
                    onSubmit={(e) => void handleUpdateName(e)}
                    className="space-y-3 rounded-xl border border-white/10 bg-[#14151c] p-4"
                  >
                    <h2 className="flex items-center gap-1.5 text-sm font-bold text-white">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      Đổi tên hiển thị
                    </h2>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={60}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="h-10 w-full rounded-xl border border-white/15 bg-[#1a1c26] px-3.5 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#7b93fe] text-xs font-extrabold text-[#0d0f1a] hover:brightness-110 disabled:opacity-60"
                    >
                      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                      Lưu tên mới
                    </button>
                  </form>

                  {/* Change Password */}
                  <form
                    onSubmit={(e) => void handleChangePassword(e)}
                    className="space-y-3 rounded-xl border border-white/10 bg-[#14151c] p-4"
                  >
                    <h2 className="flex items-center gap-1.5 text-sm font-bold text-white">
                      <KeyRound className="h-4 w-4 text-[#f9b538]" />
                      Đổi mật khẩu mới
                    </h2>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                      className="h-10 w-full rounded-xl border border-white/15 bg-[#1a1c26] px-3.5 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Nhập lại mật khẩu mới"
                      className="h-10 w-full rounded-xl border border-white/15 bg-[#1a1c26] px-3.5 text-xs text-white focus:border-[#7b93fe] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#f9b538] text-xs font-extrabold text-[#140e06] hover:bg-[#ffbe42] disabled:opacity-60"
                    >
                      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                      Cập nhật mật khẩu
                    </button>
                  </form>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/pair"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
                  >
                    <Smartphone className="h-4 w-4" />
                    Thiết bị &amp; bảo mật (Kết nối QR)
                  </Link>
                  <Link
                    href="/thu-vien"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-white hover:bg-white/10"
                  >
                    Thư viện &amp; Lịch sử xem
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AuraFlixChrome>
  );
}
