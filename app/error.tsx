"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[storefront] Unhandled error boundary:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-forest">
        Something Went Wrong
      </p>
      <h1 className="mt-2 font-heading text-3xl font-semibold text-earth">
        We hit an unexpected pause
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-earth-muted">
        Please try reloading this page. If the issue continues, reach out to our
        customer care team.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-forest px-6 text-sm font-semibold text-cream hover:bg-forest-hover"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-border-soft bg-surface px-6 text-sm font-semibold text-earth hover:bg-cream-deep"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}
