export default function ShopLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="mb-8 h-20 w-72 animate-pulse rounded-2xl bg-cream-deep" />
      <div className="mb-8 h-36 animate-pulse rounded-2xl border border-border-soft bg-surface" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-[360px] animate-pulse rounded-2xl border border-border-soft bg-surface"
          />
        ))}
      </div>
    </div>
  );
}
