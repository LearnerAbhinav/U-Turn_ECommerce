export default function ProductLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="aspect-square animate-pulse rounded-2xl bg-cream-deep lg:col-span-6" />
        <div className="space-y-4 lg:col-span-6">
          <div className="h-6 w-28 animate-pulse rounded-lg bg-cream-deep" />
          <div className="h-10 w-3/4 animate-pulse rounded-xl bg-cream-deep" />
          <div className="h-8 w-36 animate-pulse rounded-xl bg-cream-deep" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-cream-deep" />
        </div>
      </div>
    </div>
  );
}
