# AuraFlix Clone — Page Brief & Route Map

## Source
- Origin: `https://auraflix.vip/`
- Captured viewports: Desktop `1440x900`, Mobile `390x844`

## Route & File Ownership
| Source URL | Local Route | Owned Files |
|---|---|---|
| `https://auraflix.vip/` | `/` | `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `src/components/sites/auraflix/*` |
| Out-of-scope links (`/phim/*`, `/the-loai/*`, `/quoc-gia/*`, `/danh-sach/*`, `/chu-de/*`, etc.) | In-page preview modal + disclosed source links | Handled interactively in `AuraFlixShell.tsx` / `MovieSections.tsx` |

## Visual & Design System
- Canvas: `#14151c` (`rgb(20, 21, 28)`), Text: `#f3f4f6`
- Top Header: Fixed `64px` transparent at top, `bg-[#2d303c]/75 backdrop-blur-xl border-b border-white/[0.08]` on scroll
- Left Sidebar (`md+`): Fixed `74px` icon+label rail (`Trang chủ`, `Phim Hàn`, `Phim Trung`, `Duyệt Tìm`, `TV Flix`, `Xem Chung`, `Thư viện`, `Music`, `Truyện Tranh`)
- Mobile Bottom Nav (`<md`): Fixed `61px` `#13141a` 5-tab bar (`Trang Chủ`, `TV Flix`, `Thư Viện`, `Manga`, `Tài Khoản`)
- Fonts: `Be Vietnam Pro`, `Nunito`, `Inter`, `Montserrat`
- Accents: Periwinkle `#9ea8ff` / `#7b8cff` (hero CTA), Gold `#f9b538` (login banner), Emerald `#22c55e` (brand dot & Vietsub badges), Sky `#7dd3fc` (Top 10 rank numbers)
- Local Assets: 32 verified images downloaded to `public/sites/auraflix/` via `scripts/download-auraflix-assets.mjs`.
