import Link from "next/link";
import { Film, Home, Search } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#14151c] text-[#f3f4f6] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full rounded-2xl border border-white/10 bg-[#1a1c26]/90 p-8 text-center shadow-2xl">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#9ea8ff]/20 to-[#5e72eb]/20 border border-[#9ea8ff]/30 text-[#9ea8ff]">
          <Film className="h-8 w-8" />
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#9ea8ff]">
          PHIMMOI · 404
        </p>
        <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-white">
          Không tìm thấy trang
        </h1>
        <p className="mt-3 text-sm text-white/65 leading-relaxed">
          Bộ phim hoặc đường dẫn bạn đang tìm có thể đã bị di chuyển hoặc không còn tồn tại.
        </p>
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#9ea8ff] to-[#5e72eb] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#5e72eb]/25 hover:opacity-95 transition"
          >
            <Home className="h-4 w-4" />
            Về trang chủ
          </Link>
          <Link
            href="/duyet-tim"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white/90 hover:bg-white/10 transition"
          >
            <Search className="h-4 w-4" />
            Duyệt tìm phim
          </Link>
        </div>
      </div>
    </main>
  );
}
