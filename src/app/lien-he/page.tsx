import type { Metadata } from "next";
import { Mail, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { StaticInfoPage } from "@/components/sites/auraflix/StaticInfoPage";

export const metadata: Metadata = {
  title: "Liên hệ & Quảng cáo | PhimMoi",
  description:
    "Thông tin liên hệ hỗ trợ kỹ thuật, khiếu nại bản quyền và hợp tác đặt banner/video quảng cáo trên PhimMoi.",
};

export default function ContactPage() {
  return (
    <StaticInfoPage
      title="Liên hệ &amp; Hợp tác Quảng cáo"
      subtitle="Kết nối với đội ngũ vận hành PhimMoi để được hỗ trợ kỹ thuật hoặc đặt quảng cáo."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <a
          href="mailto:support@phimmoi.vn"
          className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#14151c] p-4 transition hover:border-[#9ea8ff]/50"
        >
          <Mail className="mt-0.5 h-5 w-5 text-[#9ea8ff]" />
          <div>
            <p className="font-bold text-white">Email Hỗ trợ &amp; Quảng cáo</p>
            <p className="mt-1 text-xs text-gray-400">support@phimmoi.vn</p>
          </div>
        </a>
        <a
          href="https://t.me/phimmoi_cinema"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#14151c] p-4 transition hover:border-[#9ea8ff]/50"
        >
          <MessageCircle className="mt-0.5 h-5 w-5 text-[#9ea8ff]" />
          <div>
            <p className="font-bold text-white">Telegram Chính thức</p>
            <p className="mt-1 text-xs text-gray-400">@phimmoi.cinema</p>
          </div>
        </a>
        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#14151c] p-4">
          <Phone className="mt-0.5 h-5 w-5 text-emerald-400" />
          <div>
            <p className="font-bold text-white">Hotline Việt Nam</p>
            <p className="mt-1 text-xs text-gray-400">+84 (Hỗ trợ 08:00 – 22:00)</p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#14151c] p-4">
          <ShieldCheck className="mt-0.5 h-5 w-5 text-amber-400" />
          <div>
            <p className="font-bold text-white">Vị trí hiển thị quảng cáo</p>
            <p className="mt-1 text-xs text-gray-400">
              Banner Trang chủ, Pre-roll Video trước phim &amp; Liên kết tài trợ.
            </p>
          </div>
        </div>
      </div>
    </StaticInfoPage>
  );
}
