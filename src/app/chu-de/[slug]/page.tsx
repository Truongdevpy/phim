import { CatalogPageView } from "@/components/sites/auraflix/CatalogPageView";
import { fetchLatestMoviesBatch } from "@/lib/movie-api";

export const revalidate = 300;

export default async function TopicPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page } = await searchParams;
  const currentPage = Math.max(1, Number.parseInt(page ?? "1", 10) || 1);
  const items = await fetchLatestMoviesBatch(currentPage);
  return (
    <CatalogPageView
      title={`Chủ đề: ${slug.replace(/-/g, " ")}`}
      subtitle="Danh sách phim thật mới cập nhật trên PhimMoi."
      items={items}
      currentPage={currentPage}
      basePath={`/chu-de/${slug}`}
    />
  );
}
