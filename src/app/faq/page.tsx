import type { Metadata } from "next";
import { StaticInfoPage } from "@/components/sites/auraflix/StaticInfoPage";

export const metadata: Metadata = {
  title: "Câu hỏi thường gặp (FAQ) | PhimMoi",
  description:
    "Giải đáp các thắc mắc phổ biến khi xem phim, đổi server dự phòng, đăng nhập QR và cài đặt ứng dụng PhimMoi trên điện thoại.",
};

const FAQS = [
  {
    q: "Làm sao khi phim bị lag hoặc không tải được video?",
    a: "Bạn chỉ cần bấm đổi Server phát ngay bên dưới khung video (KKPhim, OPhim, NguonC, VSMov) hoặc bấm nút 'Báo lỗi phát phim' để đội ngũ kỹ thuật xử lý.",
  },
  {
    q: "Tôi có thể đăng nhập PhimMoi trên TV hoặc máy tính khác không cần gõ mật khẩu không?",
    a: "Có. Ở màn hình Đăng nhập trên TV/PC, chọn 'Đăng nhập nhanh bằng mã QR', sau đó dùng điện thoại đã đăng nhập PhimMoi quét mã QR hoặc nhập mã tại mục Thiết bị & bảo mật (/pair).",
  },
  {
    q: "Làm sao cài đặt PhimMoi như ứng dụng trên điện thoại?",
    a: "Trên Chrome (Android) chọn Menu -> Cài đặt ứng dụng / Thêm vào màn hình chính. Trên Safari (iOS) chọn nút Chia sẻ -> Thêm vào MH chính.",
  },
  {
    q: "Phòng Xem Chung hoạt động như thế nào?",
    a: "Bạn tạo phòng tại mục Xem Chung (/xem-chung), gửi đường dẫn phòng cho bạn bè. Mọi thao tác phát, tạm dừng, tua video sẽ được đồng bộ theo thời gian thực.",
  },
];

export default function FaqPage() {
  return (
    <StaticInfoPage
      title="Câu hỏi thường gặp"
      subtitle="Tổng hợp hướng dẫn nhanh giúp bạn sử dụng PhimMoi hiệu quả nhất."
    >
      <div className="space-y-4">
        {FAQS.map((item) => (
          <div
            key={item.q}
            className="rounded-xl border border-white/10 bg-[#14151c] p-4"
          >
            <h2 className="font-bold text-white">{item.q}</h2>
            <p className="mt-1.5 text-gray-300">{item.a}</p>
          </div>
        ))}
      </div>
    </StaticInfoPage>
  );
}
