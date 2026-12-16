<div align="center">

# PhimMoi — Xem Phim Online Vietsub, Thuyết Minh Full HD 4K

[![Live Demo](https://img.shields.io/badge/Live_Website-phimmoi.vercel.app-22c55e?style=for-the-badge&logo=vercel&logoColor=white)](https://phimmoi.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_&_Realtime-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

**Live Production:** [https://phimmoi.vercel.app](https://phimmoi.vercel.app)

</div>

---

## Tính năng nổi bật

- **Kho phim đa nguồn thời gian thực:** Tổng hợp & khử trùng lặp phim từ **KKPhim**, **OPhim**, **NguonC** và **VSMov**.
- **Trình phát HLS thông minh:** Hỗ trợ phát `.m3u8` qua `/api/proxy-m3u8` chống CORS, tự động chuyển server dự phòng khi lỗi, đếm ngược 5s tự động chuyển tập tiếp theo và điều hướng Tập trước / Tập tiếp.
- **Xem Chung & Chat Realtime:** Đồng bộ trạng thái Play / Pause / Tua video theo thời gian thực và đếm số người online bằng **Supabase Realtime** (`/xem-chung`).
- **Trợ lý AI tìm phim:** Kết nối đa nguồn AI (Gemini, Groq, OpenAI-compatible key pool) tìm trực tiếp phim thật trong kho và gợi ý theo ngữ cảnh (`/api/ai-assistant`).
- **Tài khoản, Thư viện & EXP:** Đăng nhập Email/Password, đăng nhập nhanh bằng mã QR trên TV/PC (`/pair`), lưu tiến độ xem theo giây, yêu thích, đổi mật khẩu & thăng cấp EXP (`/tai-khoan`).
- **PhimMoi Admin Studio (`/admin`):** Quản lý banner/pre-roll quảng cáo kèm thống kê lượt click, ghim Hero Banner, xử lý báo lỗi phát phim, quản lý AI key pool, kiểm duyệt chat/comment và audit log.

## Công nghệ sử dụng

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, `hls.js`
- **Backend & Realtime:** Next.js Route Handlers, Supabase (PostgreSQL + RLS, Auth, Realtime Presence & Broadcast)
- **Triển khai:** Vercel Production + PWA (`manifest.webmanifest`) + SEO (`sitemap.xml`, `robots.txt`, JSON-LD)

## Chạy local

1. Cài đặt dependencies:

```bash
npm install
```

2. Tạo `.env.local` dựa theo `.env.example`:

```bash
cp .env.example .env.local
```

3. Chạy môi trường dev:

```bash
npm run dev
```

4. Kiểm tra lint, typecheck và production build:

```bash
npm run check
```
