import type { Metadata } from "next";
import { CatalogPageView } from "@/components/sites/auraflix/CatalogPageView";
import { COUNTRY_MENU } from "@/components/sites/auraflix/data";
import { fetchCatalogList, fetchKkV1List } from "@/lib/movie-api";
import { buildCatalogMetadata } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const items = await fetchKkV1List(`quoc-gia/${slug}`, 24, 1);
  const match = COUNTRY_MENU.find((c) => c.slug === slug);
  const label = match?.label ?? slug.replace(/-/g, " ");
  return buildCatalogMetadata({
    title: `Phim ${label}`,
    description: `Xem phim ${label} mới nhất, tuyển chọn đặc sắc chất lượng Full HD Vietsub trên PhimMoi.`,
    path: `/quoc-gia/${slug}`,
    image: items[0]?.poster || items[0]?.image,
  });
}

export default async function CountryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page } = await searchParams;
  const currentPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const items = await fetchCatalogList(`quoc-gia/${slug}`, currentPage);
  const match = COUNTRY_MENU.find((c) => c.slug === slug);
  const label = match?.label ?? slug.replace(/-/g, " ");
  return (
    <CatalogPageView
      title={`Phim ${label}`}
      subtitle={`Danh sách phim ${label} cập nhật trực tiếp từ KKPhim & VSMov.`}
      items={items}
      currentPage={currentPage}
      basePath={`/quoc-gia/${slug}`}
    />
  );
}
