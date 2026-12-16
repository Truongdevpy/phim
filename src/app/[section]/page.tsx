import { redirect } from "next/navigation";
import { CatalogPageView } from "@/components/sites/auraflix/CatalogPageView";
import { fetchFilteredCatalog, fetchLatestMoviesBatch } from "@/lib/movie-api";

export const revalidate = 300;

export default async function SectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{
    page?: string;
    q?: string;
    type?: string;
    genre?: string;
    country?: string;
    year?: string;
  }>;
}) {
  const { section } = await params;
  if (section === "cinema") redirect("/xem-chung");
  const sp = await searchParams;
  const currentPage = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const isBrowse = section === "duyet-tim";

  const items = isBrowse
    ? await fetchFilteredCatalog({
        q: sp.q,
        type: sp.type,
        genre: sp.genre,
        country: sp.country,
        year: sp.year,
        page: currentPage,
      })
    : await fetchLatestMoviesBatch(currentPage);

  return (
    <CatalogPageView
      title={isBrowse ? "Duyệt Tìm Phim" : "Khám Phá Kho Phim PhimMoi"}
      subtitle="Lọc kết hợp theo định dạng, thể loại, quốc gia & năm phát hành từ KKPhim, VSMov & NguonC."
      items={items}
      currentPage={currentPage}
      basePath={`/${section}`}
      showFilters={isBrowse}
      initialFilters={{
        q: sp.q,
        type: sp.type,
        genre: sp.genre,
        country: sp.country,
        year: sp.year,
      }}
    />
  );
}
