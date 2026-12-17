import type { Metadata } from "next";
import { CatalogPageView } from "@/components/sites/auraflix/CatalogPageView";
import {
  fetchAiChineseMovies,
  fetchCatalogList,
  fetchComicAdaptationMovies,
  fetchKkV1List,
  fetchLatestMovies,
  fetchLatestMoviesBatch,
  fetchRebirthIsekaiMovies,
} from "@/lib/movie-api";
import { buildCatalogMetadata } from "@/lib/seo";

export const revalidate = 300;

const VALID_LISTS = new Set(["phim-le", "phim-bo", "hoat-hinh", "tv-shows"]);

const LABELS: Record<string, string> = {
  "phim-ai": "Phim AI Trung Quốc (AI 漫剧 / 短剧)",
  "xuyen-khong": "Phim Xuyên Không & Trùng Sinh",
  "chuyen-the-truyen": "Phim Chuyển Thể Truyện & Tiên Hiệp 3D",
  "phim-le": "Phim Lẻ Mới Nhất",
  "phim-bo": "Phim Bộ Đang Chiếu",
  "tv-shows": "TV Shows Giải Trí",
  "hoat-hinh": "Anime & Hoạt Hình",
  "phim-moi": "Phim Mới Cập Nhật",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const items =
    slug === "phim-ai"
      ? await fetchAiChineseMovies(1, 24)
      : slug === "xuyen-khong"
        ? await fetchRebirthIsekaiMovies(1, 24)
        : slug === "chuyen-the-truyen"
          ? await fetchComicAdaptationMovies(1, 24)
          : VALID_LISTS.has(slug)
            ? await fetchKkV1List(`danh-sach/${slug}`, 24, 1)
            : await fetchLatestMovies(1);
  const title = LABELS[slug] ?? "Phim Mới Cập Nhật";
  return buildCatalogMetadata({
    title,
    description: `Xem ${title.toLowerCase()} Vietsub, Thuyết Minh HD 4K cập nhật liên tục từ KKPhim, OPhim & NguonC trên PhimMoi.`,
    path: `/danh-sach/${slug}`,
    image: items[0]?.poster || items[0]?.image,
  });
}

export default async function ListCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page } = await searchParams;
  const currentPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const items =
    slug === "phim-ai"
      ? await fetchAiChineseMovies(currentPage, 24)
      : slug === "xuyen-khong"
        ? await fetchRebirthIsekaiMovies(currentPage, 24)
        : slug === "chuyen-the-truyen"
          ? await fetchComicAdaptationMovies(currentPage, 24)
          : VALID_LISTS.has(slug)
            ? await fetchCatalogList(`danh-sach/${slug}`, currentPage)
            : await fetchLatestMoviesBatch(currentPage);
  const title = LABELS[slug] ?? "Phim Mới Cập Nhật";
  return (
    <CatalogPageView
      title={title}
      subtitle={
        slug === "phim-ai"
          ? "Tổng hợp hơn 20.000+ phim ngắn & hoạt hình AI Trung Quốc từ LZI-AI, Maotai-AI & BFZY-AI."
          : slug === "xuyen-khong"
            ? "Tổng hợp phim Xuyên Không, Trùng Sinh, Phản Chuyển Sảng Văn từ KKPhim, NguonC, VSMov, Maotai-AI, BFZY-AI & FFZY."
            : slug === "chuyen-the-truyen"
              ? "Tổng hợp phim chuyển thể truyện tranh, tiên hiệp 3D từ nhiều nguồn."
              : "Dữ liệu cập nhật trực tiếp từ KKPhim, VSMov & NguonC."
      }
      items={items}
      currentPage={currentPage}
      basePath={`/danh-sach/${slug}`}
    />
  );
}
