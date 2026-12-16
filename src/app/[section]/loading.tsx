export default function CatalogLoading() {
  return (
    <div className="min-h-screen bg-[#14151c]">
      <div className="af-section-frame pt-24 pb-14">
        <div className="mb-6 h-8 w-64 animate-pulse rounded-lg bg-[#1f2433]" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-[2/3] animate-pulse rounded-xl bg-[#1b202e]" />
              <div className="h-3.5 w-3/4 animate-pulse rounded bg-[#1f2433]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
