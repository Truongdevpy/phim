import type { Metadata } from "next";
import { CatalogPageView } from "@/components/sites/auraflix/CatalogPageView";
import { GENRE_MENU } from "@/components/sites/auraflix/data";
import { fetchCatalogList, fetchKkV1List } from "@/lib/movie-api";
import { buildCatalogMetadata } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const items = await fetchKkV1List(`the-loai/${slug}`, 24, 1);
  const match = GENRE_MENU.find((g) => g.slug === slug);
  const label = match?.label ?? slug.replace(/-/g, " ");
  return buildCatalogMetadata({
    title: `Phim Thể Loại ${label}`,
    description: `Tuyển tập phim ${label} hay nhất, Vietsub & Thuyết Minh Full HD cập nhật mới nhất trên PhimMoi.`,
    path: `/the-loai/${slug}`,
    image: items[0]?.poster || items[0]?.image,
  });
}

export default async function GenrePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page } = await searchParams;
  const currentPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const items = await fetchCatalogList(`the-loai/${slug}`, currentPage);
  const match = GENRE_MENU.find((g) => g.slug === slug);
  const title = match ? `Thể loại: ${match.label}` : `Thể loại: ${slug.replace(/-/g, " ")}`;
  return (
    <CatalogPageView
      title={title}
      subtitle="Dữ liệu phim thật theo thể loại từ KKPhim & VSMov."
      items={items}
      currentPage={currentPage}
      basePath={`/the-loai/${slug}`}
    />
  );
}
