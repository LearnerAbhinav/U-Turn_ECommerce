import Link from "next/link";
import { Leaf } from "lucide-react";
import { siteConfig } from "@/config/site";

interface CatalogFallbackProps {
  mode: "empty" | "unavailable";
  showShopReset?: boolean;
}

export function CatalogFallback({
  mode,
  showShopReset = false,
}: CatalogFallbackProps) {
  const title =
    mode === "unavailable"
      ? siteConfig.copy.apiUnavailableTitle
      : siteConfig.copy.emptyCatalogTitle;
  const message =
    mode === "unavailable"
      ? siteConfig.copy.apiUnavailableMessage
      : siteConfig.copy.emptyCatalogMessage;

  return (
    <div className="rounded-2xl border border-border-soft bg-surface px-6 py-12 text-center shadow-xs">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-soft text-forest">
        <Leaf className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="font-heading text-2xl font-semibold text-earth">
        {title}
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-earth-muted">
        {message}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {showShopReset && (
          <Link
            href="/shop"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-forest px-5 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-forest-hover"
          >
            View All Categories
          </Link>
        )}
        <Link
          href="/contact"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-border-soft bg-cream px-5 py-2.5 text-sm font-semibold text-earth transition-colors hover:bg-cream-deep"
        >
          Contact Customer Care
        </Link>
      </div>
    </div>
  );
}
