export default function MovieDetailLoading() {
  return (
    <div className="min-h-screen bg-[#14151c]">
      <div className="h-[460px] w-full animate-pulse bg-[#1b202e]" />
      <div className="af-section-frame -mt-48 flex flex-col gap-6 md:flex-row md:items-end">
        <div className="h-[300px] w-[205px] shrink-0 animate-pulse rounded-2xl bg-[#252b3d]" />
        <div className="flex-1 space-y-3">
          <div className="h-8 w-2/3 animate-pulse rounded-lg bg-[#252b3d]" />
          <div className="h-4 w-1/3 animate-pulse rounded bg-[#1f2433]" />
          <div className="h-16 w-full max-w-xl animate-pulse rounded-xl bg-[#1f2433]" />
        </div>
      </div>
    </div>
  );
}
