"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { Minus, Plus, ShoppingBag, Trash2, X, ExternalLink } from "lucide-react";
import { siteConfig } from "@/config/site";
import { formatInr } from "@/lib/format";
import { memberMinimumShortfall, summarizeCartPricing } from "@/lib/cart-pricing";
import { useAuth } from "@/components/auth/AuthProvider";
import { useCart } from "./CartProvider";
import { GreenMemberOptIn } from "@/components/membership/GreenMemberOptIn";
import { QuickAdd } from "@/components/checkout/QuickAdd";
import { useMembershipConfig } from "@/components/membership/useMembershipConfig";

export function CartDrawer() {
  const {
    cart,
    isOpen,
    isMutating,
    errorMessage,
    errorCode,
    closeCart,
    updateItemQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const { isMember } = useAuth();
  const membershipConfig = useMembershipConfig();
  const pricing = summarizeCartPricing(cart, isMember, membershipConfig.productId);
  const shortfall = memberMinimumShortfall(pricing, membershipConfig.basketMin);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeCart();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  const threshold = siteConfig.commerce.freeShippingThresholdInr;
  const remainingForFreeShipping =
    typeof threshold === "number" ? Math.max(0, threshold - cart.subtotal) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <button
        type="button"
        onClick={closeCart}
        aria-label="Close cart overlay"
        className="fixed inset-0 bg-earth/40 backdrop-blur-[2px] transition-opacity"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border-soft bg-cream shadow-2xl">
        <div className="flex items-center justify-between border-b border-border-soft px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-forest" aria-hidden="true" />
            <h2 className="font-heading text-xl font-semibold text-earth">
              Your Pantry Cart
            </h2>
            {cart.itemCount > 0 && (
              <span className="rounded-full bg-forest-soft px-2.5 py-0.5 text-xs font-semibold text-forest">
                {cart.itemCount}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={closeCart}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-earth transition-colors hover:bg-cream-deep focus-visible:outline-2 focus-visible:outline-forest"
            aria-label="Close shopping cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {threshold !== null && remainingForFreeShipping !== null && cart.items.length > 0 && (
          <div className="border-b border-border-soft bg-turmeric-soft/70 px-5 py-2.5 text-xs font-medium text-earth">
            {remainingForFreeShipping > 0
              ? `Add ${formatInr(remainingForFreeShipping)} more for free shipping.`
              : "Your order qualifies for free shipping."}
          </div>
        )}

        {errorMessage && (
          <div
            className="mx-5 mt-4 rounded-xl border border-turmeric/40 bg-turmeric-soft px-4 py-3 text-sm text-earth"
            role="status"
          >
            <p className="font-medium">{errorMessage}</p>
            {errorCode === "COCART_NOT_ACTIVE" && (
              <p className="mt-1 text-xs text-earth-muted">
                Cart sync is temporarily unavailable while the backend cart
                service is being enabled.
              </p>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-cream-deep text-forest">
                <ShoppingBag className="h-7 w-7" aria-hidden="true" />
              </div>
              <p className="font-heading text-xl font-medium text-earth">
                Your pantry basket is empty
              </p>
              <p className="mt-2 max-w-xs text-sm text-earth-muted">
                Explore stone-ground atta, cold-pressed oils, A2 ghee, and
                homemade Indian staples.
              </p>
              <Link
                href="/shop"
                onClick={closeCart}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-forest px-6 py-2.5 text-sm font-semibold text-cream transition-colors hover:bg-forest-hover"
              >
                Browse Pantry
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {cart.items.map((item) => {
                const variantEntries = Object.entries(item.variation ?? {});
                return (
                  <li
                    key={item.itemKey}
                    className="flex gap-3.5 rounded-2xl border border-border-soft bg-surface p-3.5 shadow-2xs"
                  >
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

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          {item.productId === membershipConfig.productId ? (
                            <p className="text-sm font-semibold text-forest">Green Member joining fee</p>
                          ) : item.slug ? (
                            <Link
                              href={`/product/${item.slug}`}
                              onClick={closeCart}
                              className="line-clamp-2 text-sm font-semibold text-earth hover:text-forest"
                            >
                              {item.name}
                            </Link>
                          ) : (
                            <p className="line-clamp-2 text-sm font-semibold text-earth">
                              {item.name}
                            </p>
                          )}
                          {variantEntries.length > 0 && (
                            <p className="mt-0.5 text-xs text-earth-muted">
                              {variantEntries
                                .map(([k, v]) => `${k}: ${v}`)
                                .join(" · ")}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={isMutating}
                          onClick={() => void removeItem(item.itemKey)}
                          aria-label={`Remove ${item.name}`}
                          className="inline-flex min-h-[44px] min-w-[44px] -mr-2 -mt-2 items-center justify-center rounded-xl text-earth-muted transition-colors hover:bg-cream-deep hover:text-earth disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-xs text-earth-muted">
                        <span className="text-sm font-semibold text-earth">
                          {formatInr(item.unitPrice)}
                        </span>
                        {item.regularPrice !== undefined &&
                          item.regularPrice > item.unitPrice && (
                            <span className="line-through">
                              {formatInr(item.regularPrice)}
                            </span>
                          )}
                        {item.greenPrice && item.unitPrice <= item.greenPrice && (
                          <span className="rounded bg-forest px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cream">
                            Green Member
                          </span>
                        )}
                      </p>

                      <div className="mt-2 flex items-center justify-between gap-2">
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
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-earth transition-colors hover:bg-cream-deep disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[2rem] text-center text-sm font-semibold text-earth">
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
                            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-earth transition-colors hover:bg-cream-deep disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="text-sm font-semibold text-forest">
                          {formatInr(item.lineTotal)}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="border-t border-border-soft bg-surface px-5 py-4">
            <div className="space-y-1.5 text-sm">
              {pricing.mrpTotal > cart.subtotal && (
                <div className="flex items-center justify-between text-earth-muted">
                  <span>Total MRP</span>
                  <span className="line-through">{formatInr(pricing.mrpTotal)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-earth-muted">
                <span>Subtotal</span>
                <span className="font-semibold text-earth">
                  {formatInr(cart.subtotal)}
                </span>
              </div>
              {siteConfig.commerce.codFeeInr > 0 && (
                <div className="flex items-center justify-between text-earth-muted">
                  <span>Cash on Delivery charges</span>
                  <span className="font-semibold text-earth">{formatInr(siteConfig.commerce.codFeeInr)}</span>
                </div>
              )}
              {pricing.savedVsMrp > 0 && (
                <div className="flex items-center justify-between font-semibold text-forest">
                  <span>You save</span>
                  <span>{formatInr(pricing.savedVsMrp)}</span>
                </div>
              )}
              {isMember && pricing.hasGreenItems && (
                <p className="rounded-lg bg-forest-soft px-3 py-2 text-xs font-semibold text-forest">
                  Green Member prices applied. Extra {formatInr(pricing.greenSaving)} saved on this order.
                </p>
              )}
              <GreenMemberOptIn compact />
              <QuickAdd shortfall={shortfall} memberPrices={pricing.greenUnlocked} />
              <p className="text-xs leading-relaxed text-earth-muted">
                {siteConfig.commerce.checkoutNote}
              </p>
            </div>

            <div className="mt-4 flex flex-col gap-2.5">
              {cart.checkoutUrl && shortfall > 0 ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex min-h-[48px] w-full cursor-not-allowed items-center justify-center rounded-xl bg-forest/40 px-5 py-3 text-sm font-semibold text-cream"
                >
                  Add {formatInr(shortfall)} more to check out
                </button>
              ) : cart.checkoutUrl ? (
                <a
                  href={cart.checkoutUrl}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-cream shadow-xs transition-colors hover:bg-forest-hover"
                >
                  <span>Proceed to Secure Checkout</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  href="/cart"
                  onClick={closeCart}
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-forest px-5 py-3 text-sm font-semibold text-cream"
                >
                  View Cart
                </Link>
              )}

              <div className="flex items-center justify-between gap-2">
                <Link
                  href="/cart"
                  onClick={closeCart}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-border-soft px-4 text-xs font-semibold text-earth transition-colors hover:bg-cream"
                >
                  Full Cart View
                </Link>
                <button
                  type="button"
                  disabled={isMutating}
                  onClick={() => void clearCart()}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl px-3 text-xs font-medium text-earth-muted transition-colors hover:bg-cream hover:text-earth disabled:opacity-50"
                >
                  Clear Cart
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
