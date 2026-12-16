import type { Metadata } from "next";
import Link from "next/link";
import { StaticInfoPage } from "@/components/sites/auraflix/StaticInfoPage";

export const metadata: Metadata = {
  title: "Giới thiệu PhimMoi | PhimMoi",
  description:
    "Tìm hiểu về nền tảng xem phim trực tuyến PhimMoi — phát đa nguồn tốc độ cao, xem chung cùng bạn bè và trợ lý AI thông minh.",
};

export default function AboutPage() {
  return (
    <StaticInfoPage
      title="Giới thiệu PhimMoi"
      subtitle="Nền tảng giải trí điện ảnh trực tuyến thế hệ mới dành cho cộng đồng yêu phim Việt Nam."
    >
      <section className="space-y-2">
        <h2 className="text-base font-bold text-white">1. Tầm nhìn &amp; Trải nghiệm</h2>
        <p>
          <strong>PhimMoi</strong> được xây dựng với mục tiêu mang lại trải nghiệm xem phim mượt mà chuẩn Full HD &amp; 4K trên mọi thiết bị từ điện thoại, máy tính bảng đến PC và Smart TV.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-base font-bold text-white">2. Công nghệ nổi bật</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Tổng hợp đa nguồn phát dự phòng (KKPhim, OPhim, NguonC, VSMov) tự động chuyển server khi gặp sự cố.</li>
          <li>Phòng <strong>Xem Chung</strong> đồng bộ thời gian thực cùng Kênh Chat cộng đồng.</li>
          <li><strong>Trợ lý AI</strong> hỗ trợ tìm kiếm và gợi ý phim theo tâm trạng, diễn viên, thể loại.</li>
          <li>Đăng nhập nhanh bằng mã QR hoặc mã ghép nối cho TV &amp; máy tính.</li>
        </ul>
      </section>
      <div className="pt-2">
        <Link
          href="/duyet-tim"
          className="inline-flex rounded-full bg-gradient-to-r from-[#9ea8ff] to-[#5e72eb] px-5 py-2.5 text-xs font-bold text-white"
        >
          Khám phá kho phim ngay
        </Link>
      </div>
    </StaticInfoPage>
  );
}
