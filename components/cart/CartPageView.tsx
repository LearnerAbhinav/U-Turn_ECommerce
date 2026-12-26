"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { siteConfig } from "@/config/site";
import { formatInr } from "@/lib/format";
import { memberMinimumShortfall, summarizeCartPricing } from "@/lib/cart-pricing";
import { useAuth } from "@/components/auth/AuthProvider";
import { useCart } from "./CartProvider";
import { GreenMemberOptIn } from "@/components/membership/GreenMemberOptIn";
import { QuickAdd } from "@/components/checkout/QuickAdd";
import { TopSellers } from "@/components/checkout/TopSellers";
import { useMembershipConfig } from "@/components/membership/useMembershipConfig";

export function CartPageView() {
  const {
    cart,
    isLoading,
    isMutating,
    errorMessage,
    errorCode,
    updateItemQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const threshold = siteConfig.commerce.freeShippingThresholdInr;
  const remainingForFreeShipping =
    typeof threshold === "number" ? Math.max(0, threshold - cart.subtotal) : null;
  const { isMember, membership } = useAuth();
  const membershipConfig = useMembershipConfig();
  const pricing = summarizeCartPricing(cart, isMember, membershipConfig.productId);
  const nextCredit = isMember && !pricing.membershipItem ? membership?.next_credit ?? 0 : 0;
  // Green Member orders need the minimum at member prices.
  const shortfall = memberMinimumShortfall(pricing, membershipConfig.basketMin);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-2xl border border-border-soft bg-surface" />
        <div className="h-28 animate-pulse rounded-2xl border border-border-soft bg-surface" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-24 lg:pb-0">
      {errorMessage && (
        <div
          className="rounded-2xl border border-turmeric/40 bg-turmeric-soft px-5 py-4 text-sm text-earth"
          role="status"
        >
          <p className="font-semibold">{errorMessage}</p>
          {errorCode === "COCART_NOT_ACTIVE" && (
            <p className="mt-1 text-xs text-earth-muted">
              Online cart sync is temporarily unavailable while the store cart
              service is being finalized.
            </p>
          )}
        </div>
      )}

      {cart.items.length === 0 ? (
        <div className="rounded-2xl border border-border-soft bg-surface px-6 py-16 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-cream-deep text-forest">
            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-heading text-2xl font-semibold text-earth">
            Your pantry cart is empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-earth-muted">
            Add stone-ground chakki atta, cold-pressed oils, A2 ghee, dals, and
            spices from our catalog.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-forest px-6 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-forest-hover"
          >
            Explore Pantry
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {cart.items.map((item) => {
              const variants = Object.entries(item.variation ?? {});
              if (pricing.membershipItem?.itemKey === item.itemKey) {
                return (
                  <div
                    key={item.itemKey}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-forest/25 bg-forest-soft p-4 sm:p-5"
                  >
                    <div className="min-w-0">
                      <p className="font-heading text-lg font-semibold text-forest">Green Member joining fee</p>
                      <p className="mt-0.5 text-xs text-forest/80">
                        Comes back as {membershipConfig.creditSchedule.map((c) => formatInr(c)).join(" + ")} off your next{" "}
                        {membershipConfig.creditSchedule.length} orders.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-base font-semibold text-forest">{formatInr(item.lineTotal)}</p>
                      <button
                        type="button"
                        disabled={isMutating}
                        onClick={() => void removeItem(item.itemKey)}
                        aria-label="Remove Green Member membership"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-forest hover:bg-forest/10 disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              }
              return (
                <div
                  key={item.itemKey}
                  className="flex flex-col gap-4 rounded-2xl border border-border-soft bg-surface p-4 shadow-2xs sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="flex flex-1 items-center gap-4">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-border-soft bg-cream-deep">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-earth-muted">
                          No image
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      {item.slug ? (
                        <Link
                          href={`/product/${item.slug}`}
                          className="font-heading text-lg font-semibold text-earth hover:text-forest"
                        >
                          {item.name}
                        </Link>
                      ) : (
                        <p className="font-heading text-lg font-semibold text-earth">
                          {item.name}
                        </p>
                      )}
                      {variants.length > 0 && (
                        <p className="mt-0.5 text-xs text-earth-muted">
                          {variants.map(([k, v]) => `${k}: ${v}`).join(" · ")}
                        </p>
                      )}
                      <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm text-earth-muted">
                        <span className="font-semibold text-earth">
                          {formatInr(item.unitPrice)}
                        </span>
                        {item.regularPrice !== undefined &&
                          item.regularPrice > item.unitPrice && (
                            <span className="text-xs line-through">
                              {formatInr(item.regularPrice)}
                            </span>
                          )}
                        {item.greenPrice && item.unitPrice <= item.greenPrice && (
                          <span className="rounded-md bg-leaf px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                            Green Member price
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="inline-flex items-center rounded-xl border border-border-soft bg-cream">
                      <button
                        type="button"
                        disabled={isMutating}
                        onClick={() =>
                          void updateItemQuantity(
                            item.itemKey,
                            item.quantity - 1
                          )
                        }
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-earth hover:bg-cream-deep disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="min-w-[2.25rem] text-center text-sm font-semibold text-earth">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={isMutating}
                        onClick={() =>
                          void updateItemQuantity(
                            item.itemKey,
                            item.quantity + 1
                          )
                        }
                        aria-label={`Increase quantity of ${item.name}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-earth hover:bg-cream-deep disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <p className="min-w-[5rem] text-right text-base font-semibold text-forest">
                      {formatInr(item.lineTotal)}
                    </p>

                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() => void removeItem(item.itemKey)}
                      aria-label={`Remove ${item.name}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-earth-muted hover:bg-cream-deep hover:text-earth disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="flex justify-end">
              <button
                type="button"
                disabled={isMutating}
                onClick={() => void clearCart()}
                className="inline-flex min-h-[44px] items-center rounded-xl px-4 text-xs font-semibold text-earth-muted hover:bg-cream-deep hover:text-earth"
              >
                Clear Entire Cart
              </button>
            </div>

            <QuickAdd layout="grid" shortfall={shortfall} memberPrices={pricing.greenUnlocked} />
            <TopSellers memberPrices={pricing.greenUnlocked} />
          </div>

          <aside className="h-fit rounded-2xl border border-border-soft bg-surface p-6 shadow-xs lg:col-span-4">
            <h2 className="font-heading text-2xl font-normal text-earth">
              Order Summary
            </h2>

            <div className="mt-4">
              <GreenMemberOptIn />
            </div>

            {isMember && pricing.hasGreenItems && (
              <p className="mt-4 rounded-xl border border-forest/25 bg-forest-soft px-4 py-3 text-xs font-semibold text-forest">
                Green Member prices applied. You save an extra {formatInr(pricing.greenSaving)} on this order.
              </p>
            )}

            {threshold !== null && remainingForFreeShipping !== null && (
              <div className="mt-4 rounded-xl bg-turmeric-soft px-3.5 py-2.5 text-xs font-medium text-earth">
                {remainingForFreeShipping > 0
                  ? `Add ${formatInr(remainingForFreeShipping)} more for free shipping.`
                  : "Your order qualifies for free shipping."}
              </div>
            )}

            <dl className="mt-5 space-y-3 border-b border-border-soft pb-5 text-sm">
              {pricing.mrpTotal > cart.subtotal && (
                <div className="flex items-center justify-between">
                  <dt className="text-earth-muted">Total MRP</dt>
                  <dd className="text-earth-muted line-through">
                    {formatInr(pricing.mrpTotal)}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between">
                <dt className="text-earth-muted">
                  Items ({pricing.productCount})
                </dt>
                <dd className="font-semibold text-earth">
                  {formatInr(pricing.membershipItem ? cart.subtotal - pricing.membershipItem.lineTotal : cart.subtotal)}
                </dd>
              </div>
              {pricing.membershipItem && (
                <div className="flex items-center justify-between">
                  <dt className="text-earth-muted">Green Member joining fee</dt>
                  <dd className="font-semibold text-earth">{formatInr(pricing.membershipItem.lineTotal)}</dd>
                </div>
              )}
              {pricing.savedVsMrp > 0 && (
                <div className="flex items-center justify-between text-forest">
                  <dt>You save</dt>
                  <dd className="font-semibold">{formatInr(pricing.savedVsMrp)}</dd>
                </div>
              )}
              {nextCredit > 0 && (
                <div className="flex items-center justify-between text-forest">
                  <dt>Green Member {formatInr(membership?.fee ?? membershipConfig.fee)} refund</dt>
                  <dd className="font-semibold">-{formatInr(nextCredit)}</dd>
                </div>
              )}
              {cart.discountTotal > 0 && (
                <div className="flex items-center justify-between text-forest">
                  <dt>Discounts</dt>
                  <dd className="font-semibold">
                    -{formatInr(cart.discountTotal)}
                  </dd>
                </div>
              )}
              {siteConfig.commerce.codFeeInr > 0 && (
                <div className="flex items-center justify-between">
                  <dt className="text-earth-muted">Cash on Delivery charges</dt>
                  <dd className="font-semibold text-earth">{formatInr(siteConfig.commerce.codFeeInr)}</dd>
                </div>
              )}
              <div className="flex items-center justify-between">
                <dt className="text-earth-muted">Shipping &amp; GST</dt>
                <dd className="text-xs font-medium text-earth-muted">
                  Calculated at checkout
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-center justify-between text-base font-semibold text-earth">
              <span>Estimated Subtotal</span>
              <span className="text-forest">{formatInr(Math.max(0, cart.subtotal - nextCredit) + siteConfig.commerce.codFeeInr)}</span>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-earth-muted">
              {siteConfig.commerce.checkoutNote}
            </p>

            {cart.checkoutUrl && shortfall > 0 && (
              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  disabled
                  className="inline-flex min-h-[48px] w-full cursor-not-allowed items-center justify-center rounded-xl bg-forest/40 px-5 py-3 text-sm font-semibold text-cream"
                >
                  Add {formatInr(shortfall)} more to check out
                </button>
                <Link
                  href="/basket"
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-forest text-sm font-semibold text-forest hover:bg-forest-soft"
                >
                  Plan your monthly basket
                </Link>
              </div>
            )}

            {cart.checkoutUrl && shortfall === 0 && (
              <Link
                href={cart.checkoutUrl}
                className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-cream shadow-xs transition-colors hover:bg-forest-hover"
              >
                <span>Proceed to Checkout</span>
              </Link>
            )}
          </aside>

          {/* Mobile / tablet sticky checkout bar */}
          {cart.checkoutUrl && (
            <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-border-soft bg-surface px-4 py-3 shadow-[0_-6px_16px_rgba(43,33,24,0.08)] lg:hidden">
              <div className="shrink-0">
                <p className="text-xs text-earth-muted">Subtotal</p>
                <p className="text-lg font-bold text-forest">{formatInr(cart.subtotal)}</p>
              </div>
              {shortfall > 0 ? (
                <span className="inline-flex min-h-[50px] flex-1 items-center justify-center rounded-xl bg-forest/40 px-4 text-sm font-semibold text-cream">
                  Add {formatInr(shortfall)} more
                </span>
              ) : (
                <Link
                  href={cart.checkoutUrl}
                  className="inline-flex min-h-[50px] flex-1 items-center justify-center rounded-xl bg-forest px-4 text-base font-semibold text-cream"
                >
                  Checkout
                </Link>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
