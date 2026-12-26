import type { CartLineItem as CartItem, CartState } from "@/lib/cocart/types";

export interface CartPricingSummary {
  /** Total at normal selling price (products only, no membership fee). */
  sellingTotal: number;
  /** Total at MRP (products only). */
  mrpTotal: number;
  /** What the shopper pays for products right now. */
  payableSubtotal: number;
  /** Saved vs MRP on the current cart. */
  savedVsMrp: number;
  /** Extra saving that Green Member prices give on this cart. */
  greenSaving: number;
  /** True when member prices apply: active member, or the ₹99 membership is in the cart. */
  greenUnlocked: boolean;
  /** True when at least one product in the cart has a member price. */
  hasGreenItems: boolean;
  /** The ₹99 membership line, if the shopper opted in. */
  membershipItem: CartItem | null;
  /** Number of product units (excludes the membership). */
  productCount: number;
}

export function summarizeCartPricing(
  cart: CartState,
  isMember = false,
  membershipProductId: number | null = null
): CartPricingSummary {
  let sellingTotal = 0;
  let mrpTotal = 0;
  let payable = 0;
  let greenSaving = 0;
  let hasGreenItems = false;
  let membershipItem: CartItem | null = null;
  let productCount = 0;

  for (const item of cart.items) {
    if (membershipProductId && item.productId === membershipProductId) {
      membershipItem = item;
      continue;
    }
    productCount += item.quantity;
    const selling = item.sellingPrice ?? item.unitPrice;
    const mrp = Math.max(item.regularPrice ?? selling, selling);
    sellingTotal += selling * item.quantity;
    mrpTotal += mrp * item.quantity;
    payable += item.unitPrice * item.quantity;
    if (item.greenPrice && item.greenPrice > 0 && item.greenPrice < selling) {
      hasGreenItems = true;
      greenSaving += (selling - item.greenPrice) * item.quantity;
    }
  }

  return {
    sellingTotal,
    mrpTotal,
    payableSubtotal: payable,
    savedVsMrp: Math.max(0, mrpTotal - payable),
    greenSaving,
    greenUnlocked: isMember || membershipItem !== null,
    hasGreenItems,
    membershipItem,
    productCount,
  };
}

/**
 * Green Member orders (member, or the ₹99 membership in the cart) must reach the
 * minimum at member prices. Returns how much more is needed, or 0.
 */
export function memberMinimumShortfall(pricing: CartPricingSummary, minimum: number): number {
  if (!pricing.greenUnlocked || pricing.productCount === 0) return 0;
  return Math.max(0, Math.ceil(minimum - pricing.payableSubtotal));
}
