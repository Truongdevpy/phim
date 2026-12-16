import type { Metadata } from "next";
import { CatalogPageView } from "@/components/sites/auraflix/CatalogPageView";
import { fetchCatalogList, fetchKkV1List, fetchLatestMovies, fetchLatestMoviesBatch } from "@/lib/movie-api";
import { buildCatalogMetadata } from "@/lib/seo";

export const revalidate = 300;

const VALID_LISTS = new Set(["phim-le", "phim-bo", "hoat-hinh", "tv-shows"]);

const LABELS: Record<string, string> = {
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
  const items = VALID_LISTS.has(slug)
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
  const items = VALID_LISTS.has(slug)
    ? await fetchCatalogList(`danh-sach/${slug}`, currentPage)
    : await fetchLatestMoviesBatch(currentPage);
  const title = LABELS[slug] ?? "Phim Mới Cập Nhật";
  return (
    <CatalogPageView
      title={title}
      subtitle="Dữ liệu cập nhật trực tiếp từ KKPhim, VSMov & NguonC."
      items={items}
      currentPage={currentPage}
      basePath={`/danh-sach/${slug}`}
    />
  );
}
