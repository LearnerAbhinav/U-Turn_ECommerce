import type { CartState } from "@/lib/cocart/types";
import { siteConfig } from "@/config/site";

export interface CartPricingSummary {
  /** Total at normal selling price (what decides membership eligibility). */
  sellingTotal: number;
  /** Total at MRP. */
  mrpTotal: number;
  /** What the shopper pays for items right now. */
  payableSubtotal: number;
  /** Saved vs MRP on the current cart. */
  savedVsMrp: number;
  /** Extra saving available/applied because of Green Member prices. */
  greenSaving: number;
  /** True when selling total meets the Green Member threshold. */
  greenUnlocked: boolean;
  /** Amount of selling-price shopping still needed to unlock green prices. */
  remainingForGreen: number;
  threshold: number;
  hasGreenItems: boolean;
}

export function summarizeCartPricing(
  cart: CartState,
  isMember = false
): CartPricingSummary {
  const threshold = siteConfig.commerce.greenMemberThresholdInr;
  let sellingTotal = 0;
  let mrpTotal = 0;
  let payable = 0;
  let greenSaving = 0;
  let hasGreenItems = false;

  for (const item of cart.items) {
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

  const greenUnlocked = isMember || sellingTotal >= threshold;
  return {
    sellingTotal,
    mrpTotal,
    payableSubtotal: payable,
    savedVsMrp: Math.max(0, mrpTotal - payable),
    greenSaving,
    greenUnlocked,
    remainingForGreen: Math.max(0, threshold - sellingTotal),
    threshold,
    hasGreenItems,
  };
}
