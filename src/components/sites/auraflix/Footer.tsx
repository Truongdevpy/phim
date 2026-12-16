import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import {
  DuxLogo,
  IconDisc3,
  IconFacebook,
  IconInstagram,
  IconTelegram,
} from "@/components/icons/AuraFlixIcons";

const SEO_TAGS = [
  { label: "PhimMoi", href: "/" },
  { label: "PhimMoi VIP", href: "/danh-sach/phim-bo" },
  { label: "PhimMoi", href: "/duyet-tim" },
  { label: "Xem phim online", href: "/danh-sach/phim-le" },
  { label: "Phim Vietsub", href: "/danh-sach/phim-bo" },
  { label: "Phim Hoạt Hình", href: "/danh-sach/hoat-hinh" },
  { label: "TV Shows", href: "/danh-sach/tv-shows" },
];

export function Footer() {
  return (
    <footer className="af-section-frame mt-8 border-t border-white/[0.08] bg-[#0e1017] pb-24 pt-12 md:pb-12">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Brand Blurb */}
        <div className="lg:col-span-4">
          <Link href="/" className="inline-flex items-center">
            <DuxLogo className="h-9 w-auto" />
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-[#94a3b8]">
            Trải nghiệm điện ảnh đỉnh cao ngay tại nhà. Hàng ngàn bộ phim bom tấn, phim bộ và show truyền hình hấp dẫn đang chờ bạn khám phá.
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            <Link
              href="/gioi-thieu"
              aria-label="Facebook PhimMoi"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-gray-200 transition hover:border-transparent hover:bg-[#1877F2] hover:text-white"
            >
              <IconFacebook className="h-4 w-4 fill-current" />
            </Link>
            <Link
              href="/duyet-tim"
              aria-label="Khám phá phim PhimMoi"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-gray-200 transition hover:border-transparent hover:bg-[#E4405F] hover:text-white"
            >
              <IconInstagram className="h-4 w-4" />
            </Link>
            <Link
              href="/lien-he"
              aria-label="Telegram PhimMoi"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-gray-200 transition hover:border-transparent hover:bg-[#0088cc] hover:text-white"
            >
              <IconTelegram className="h-4 w-4 translate-x-[-1px] translate-y-[1px]" />
            </Link>
            <Link
              href="/xem-chung"
              aria-label="Xem chung PhimMoi"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-gray-200 transition hover:border-transparent hover:bg-[#22c55e] hover:text-white"
            >
              <IconDisc3 className="h-4 w-4 animate-spin-slow" />
            </Link>
          </div>
        </div>

        {/* 3 Link Columns */}
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
          <div>
            <h4 className="text-sm font-extrabold uppercase tracking-wider text-white">
              Khám phá
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-[#94a3b8]">
              {[
                { label: "Phim lẻ mới nhất", href: "/danh-sach/phim-le" },
                { label: "Phim bộ độc quyền", href: "/danh-sach/phim-bo" },
                { label: "Hoạt hình & Anime", href: "/danh-sach/hoat-hinh" },
                { label: "TV Shows giải trí", href: "/danh-sach/tv-shows" },
                { label: "Phim Hàn Quốc", href: "/quoc-gia/han-quoc" },
                { label: "Phim Trung Quốc", href: "/quoc-gia/trung-quoc" },
                { label: "Phim Âu Mỹ", href: "/quoc-gia/au-my" },
              ].map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="transition hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-extrabold uppercase tracking-wider text-white">
              Hỗ trợ
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-[#94a3b8]">
              {[
                { label: "Giới thiệu PhimMoi", href: "/gioi-thieu" },
                { label: "Câu hỏi thường gặp", href: "/faq" },
                { label: "Chính sách bảo mật", href: "/bao-mat" },
                { label: "Điều khoản sử dụng", href: "/dieu-khoan" },
                { label: "Liên hệ quảng cáo", href: "/lien-he" },
              ].map((item) => (
                <li key={item.label}>
                  <Link href={item.href} className="transition hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <h4 className="text-sm font-extrabold uppercase tracking-wider text-white">
              Liên hệ
            </h4>
            <ul className="mt-3 space-y-2.5 text-xs text-[#94a3b8]">
              <li className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#7b93fe]" />
                Việt Nam
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#7b93fe]" />
                +84 (Hotline)
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#7b93fe]" />
                <a href="mailto:support@phimmoi.vn" className="hover:text-white">
                  support@phimmoi.vn
                </a>
              </li>
              <li className="flex items-center gap-2">
                <IconTelegram className="h-3.5 w-3.5 text-[#7b93fe]" />
                <Link href="/lien-he" className="hover:text-white">
                  @phimmoi.cinema
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* SEO Block & Tags */}
      <div className="mt-10 border-t border-white/[0.08] pt-6">
        <h5 className="text-xs font-bold text-gray-200">
          PhimMoi Việt Nam - Xem Phim Online Vietsub, Thuyết Minh Full HD 4K
        </h5>
        <p className="mt-1.5 text-xs leading-relaxed text-gray-500">
          Kho phim trực tuyến tốc độ cao với hàng ngàn bộ phim lẻ, phim bộ Hàn Quốc, Trung Quốc, Âu Mỹ, Anime và TV Show cập nhật liên tục chuẩn Full HD &amp; 4K.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {SEO_TAGS.map((tag) => (
            <Link
              key={tag.label}
              href={tag.href}
              className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-[11px] text-gray-400 transition hover:border-white/20 hover:text-white"
            >
              {tag.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-6 border-t border-white/[0.06] pt-5 text-center text-xs text-gray-500 sm:text-left">
        <p>© 2026 PhimMoi. All rights reserved.</p>
      </div>
    </footer>
  );
}
