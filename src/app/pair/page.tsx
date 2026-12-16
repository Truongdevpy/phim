"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Monitor, ShieldCheck, Smartphone } from "lucide-react";
import { AuraFlixChrome } from "@/components/sites/auraflix/AuraFlixChrome";

function PairContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") ?? "";
  const [code, setCode] = useState(initialCode);
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { user?: { name: string; email: string } | null } | null) => {
        setUser(d?.user ?? null);
      })
      .finally(() => setLoadingUser(false));
  }, []);

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/pair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve", code }),
      });
      const data = (await res.json()) as { ok?: boolean; code?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Không thể xác nhận mã ghép nối.");
        return;
      }
      setMessage(`Đã xác nhận kết nối thành công cho mã ${data.code}! Thiết bị TV / Máy tính sẽ tự động đăng nhập.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="af-section-frame pt-24 pb-16">
      <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-[#1a1c26]/95 p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-lg font-extrabold text-white">
              Thiết bị &amp; bảo mật
            </h1>
            <p className="text-xs text-gray-400">
              Xác nhận đăng nhập nhanh cho TV / PC / Máy tính
            </p>
          </div>
        </div>

        {loadingUser ? (
          <p className="mt-6 text-xs text-gray-400">Đang kiểm tra tài khoản...</p>
        ) : !user ? (
          <div className="mt-6 rounded-xl border border-amber-400/25 bg-amber-500/10 p-4 text-xs text-amber-200">
            Bạn cần bấm nút <strong>Đăng nhập</strong> ở góc trên bên phải trên thiết bị này trước khi xác nhận kết nối cho TV / PC.
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-white/10 bg-[#14151c] p-3.5 text-xs text-gray-300">
            <div className="flex items-center gap-2 text-white font-semibold">
              <Smartphone className="h-4 w-4 text-[#7b93fe]" />
              Đang đăng nhập: {user.name}
            </div>
            <p className="mt-0.5 text-[11px] text-gray-400">{user.email}</p>
          </div>
        )}

        <form onSubmit={(e) => void handleApprove(e)} className="mt-5 space-y-3">
          <label className="block text-xs font-semibold text-gray-300">
            Nhập mã ghép nối hiển thị trên TV / Máy tính
          </label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Ví dụ: 9ZJ-FEN"
            className="h-11 w-full rounded-xl border border-white/15 bg-[#14151c] px-4 text-center font-mono text-base font-bold tracking-widest text-amber-300 placeholder:text-gray-500 focus:border-[#7b93fe] focus:outline-none"
          />
          {error ? (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          ) : null}
          {message ? (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-3 py-2.5 text-xs text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{message}</span>
            </div>
          ) : null}
          <button
            type="submit"
            disabled={busy || !user}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 text-sm font-bold text-[#0b1510] transition hover:bg-emerald-400 disabled:opacity-50"
          >
            <Monitor className="h-4 w-4" />
            {busy ? "Đang xác nhận..." : "Xác nhận kết nối thiết bị"}
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link href="/" className="text-xs text-gray-400 hover:text-white">
            ← Quay về trang chủ PhimMoi
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PairDevicePage() {
  return (
    <AuraFlixChrome>
      <Suspense fallback={<div className="af-section-frame pt-24 pb-16 text-xs text-gray-400">Đang tải...</div>}>
        <PairContent />
      </Suspense>
    </AuraFlixChrome>
  );
}
