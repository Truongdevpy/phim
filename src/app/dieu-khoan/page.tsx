import type { Metadata } from "next";
import { StaticInfoPage } from "@/components/sites/auraflix/StaticInfoPage";

export const metadata: Metadata = {
  title: "Điều khoản sử dụng | PhimMoi",
  description: "Quy định sử dụng dịch vụ, nội dung cộng đồng và bản quyền tại PhimMoi.",
};

export default function TermsPage() {
  return (
    <StaticInfoPage
      title="Điều khoản sử dụng"
      subtitle="Quy định chung khi truy cập và tương tác trên nền tảng PhimMoi."
    >
      <section className="space-y-2">
        <h2 className="text-base font-bold text-white">1. Quy tắc cộng đồng</h2>
        <p>
          Người dùng khi tham gia Kênh Chat Tổng, Phòng Xem Chung và Bình luận không được gửi liên kết lừa đảo, nội dung spam, ngôn từ xúc phạm hoặc vi phạm pháp luật. Hệ thống có cơ chế tự động lọc và khóa tài khoản vi phạm.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-base font-bold text-white">2. Nội dung &amp; Nguồn dữ liệu</h2>
        <p>
          PhimMoi tổng hợp dữ liệu phim từ các API công khai bên thứ ba (KKPhim, OPhim, NguonC, VSMov) và không lưu trữ trực tiếp tệp video bản quyền trên máy chủ PhimMoi.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-base font-bold text-white">3. Thay đổi điều khoản</h2>
        <p>
          PhimMoi có quyền cập nhật điều khoản sử dụng để phù hợp với vận hành hệ thống và bảo vệ trải nghiệm cộng đồng.
        </p>
      </section>
    </StaticInfoPage>
  );
}
