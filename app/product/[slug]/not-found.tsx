import Link from "next/link";

export default function ProductNotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-forest">
        404 · Item Not Found
      </p>
      <h1 className="mt-2 font-heading text-3xl font-semibold text-earth sm:text-4xl">
        This pantry item is unavailable
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-earth-muted">
        The product you looked for may have moved or is not currently published
        in the catalog.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link
          href="/shop"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-forest px-6 text-sm font-semibold text-cream hover:bg-forest-hover"
        >
          Browse Pantry
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-border-soft bg-surface px-6 text-sm font-semibold text-earth hover:bg-cream-deep"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}
