"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("PhimMoi app error:", error);
  }, [error]);

  return (
    <main className="min-h-screen bg-[#14151c] text-[#f3f4f6] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full rounded-2xl border border-white/10 bg-[#1a1c26]/90 p-8 text-center shadow-2xl">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-300">
          PHIMMOI · SỰ CỐ TẠM THỜI
        </p>
        <h1 className="mt-2 text-2xl font-extrabold text-white">
          Đã có lỗi xảy ra
        </h1>
        <p className="mt-3 text-sm text-white/65 leading-relaxed">
          Máy chủ phim hoặc kết nối mạng đang gặp gián đoạn. Vui lòng thử tải lại trang.
        </p>
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#9ea8ff] to-[#5e72eb] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#5e72eb]/25 hover:opacity-95 transition cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Thử lại
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white/90 hover:bg-white/10 transition"
          >
            <Home className="h-4 w-4" />
            Về trang chủ
          </Link>
        </div>
      </div>
    </main>
  );
}
