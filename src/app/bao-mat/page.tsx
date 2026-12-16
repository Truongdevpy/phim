import type { Metadata } from "next";
import { StaticInfoPage } from "@/components/sites/auraflix/StaticInfoPage";

export const metadata: Metadata = {
  title: "Chính sách bảo mật | PhimMoi",
  description:
    "Chính sách bảo mật thông tin tài khoản, cookie phiên đăng nhập và quyền riêng tư người dùng tại PhimMoi.",
};

export default function PrivacyPolicyPage() {
  return (
    <StaticInfoPage
      title="Chính sách bảo mật"
      subtitle="Cam kết bảo vệ thông tin cá nhân và quyền riêng tư của người dùng PhimMoi."
    >
      <section className="space-y-2">
        <h2 className="text-base font-bold text-white">1. Dữ liệu thu thập</h2>
        <p>
          PhimMoi chỉ lưu trữ thông tin cơ bản phục vụ xác thực tài khoản (Email, tên hiển thị), danh sách phim yêu thích, lịch sử tiến độ xem và bình luận của bạn.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-base font-bold text-white">2. Bảo mật phiên &amp; Quyền truy cập</h2>
        <p>
          Mật khẩu được mã hóa và quản lý an toàn qua Supabase Auth kết hợp bảo vệ chống spam Cloudflare Turnstile, HTTP-only cookie và kiểm soát truy cập theo vai trò (RLS).
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-base font-bold text-white">3. Liên hệ về quyền riêng tư</h2>
        <p>
          Mọi yêu cầu xóa tài khoản hoặc dữ liệu cá nhân vui lòng gửi về email{" "}
          <a href="mailto:support@phimmoi.vn" className="text-[#9ea8ff] underline">
            support@phimmoi.vn
          </a>.
        </p>
      </section>
    </StaticInfoPage>
  );
}
