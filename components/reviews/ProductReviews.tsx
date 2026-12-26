import { BadgeCheck } from "lucide-react";
import { getProductReviews } from "@/lib/woocommerce/client";
import { Stars } from "@/components/visual/Stars";
import { ReviewForm } from "./ReviewForm";

/** Ratings summary, review list and the "rate this product" form. */
export async function ProductReviews({ productId, productSlug }: { productId: number; productSlug: string }) {
  const reviews = await getProductReviews(productId);
  const count = reviews.length;
  const avg = count ? reviews.reduce((s, r) => s + r.rating, 0) / count : 0;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r) => Math.round(r.rating) === n).length }));

  return (
    <section id="reviews" className="mt-14 scroll-mt-28 border-t border-border-soft pt-10">
      <h2 className="font-heading text-3xl font-light text-earth sm:text-4xl">Ratings &amp; reviews</h2>
      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-4">
          <div className="rounded-2xl border border-border-soft bg-surface p-5">
            {count > 0 ? (
              <>
                <div className="flex items-end gap-3">
                  <span className="font-heading text-5xl text-earth">{avg.toFixed(1)}</span>
                  <div className="pb-1.5">
                    <Stars value={avg} />
                    <p className="mt-0.5 text-xs text-earth-muted">
                      {count} {count === 1 ? "rating" : "ratings"}
                    </p>
                  </div>
                </div>
                <ul className="mt-4 space-y-1.5">
                  {dist.map(({ n, c }) => (
                    <li key={n} className="flex items-center gap-2 text-xs text-earth-muted">
                      <span className="w-6">{n}★</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-cream-deep">
                        <span className="block h-full rounded-full bg-turmeric" style={{ width: `${count ? (c / count) * 100 : 0}%` }} />
                      </span>
                      <span className="w-6 text-right">{c}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-earth-muted">No ratings yet. Be the first to rate this product.</p>
            )}
          </div>
          <ReviewForm productId={productId} productSlug={productSlug} />
        </div>

        <div className="lg:col-span-8">
          {count === 0 ? (
            <p className="rounded-2xl bg-cream-deep px-5 py-6 text-sm text-earth-muted">
              Reviews from customers will show here.
            </p>
          ) : (
            <ul className="divide-y divide-border-soft">
              {reviews.slice(0, 20).map((r) => (
                <li key={r.id} className="py-5 first:pt-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Stars value={r.rating} size="h-3.5 w-3.5" />
                    <span className="text-sm font-semibold text-earth">{r.reviewer}</span>
                    {r.verified && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-leaf-ink">
                        <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Verified buyer
                      </span>
                    )}
                    <span className="text-xs text-earth-muted">
                      {new Date(r.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-earth-muted">{r.text}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
