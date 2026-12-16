export default function HomeLoading() {
  return (
    <div className="min-h-screen bg-[#14151c] text-white">
      <div className="h-[680px] w-full animate-pulse bg-gradient-to-b from-[#1d2133] to-[#14151c]" />
      <div className="af-section-frame space-y-8 py-10">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-[#1b202e]" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-[#1b202e]" />
          ))}
        </div>
      </div>
    </div>
  );
}
