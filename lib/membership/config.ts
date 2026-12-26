import { siteConfig } from "@/config/site";
import { getServerEnv } from "@/lib/env";
import { getProducts } from "@/lib/woocommerce/client";

export interface MembershipConfig {
  /** Joining fee in rupees (₹99). */
  fee: number;
  /** WooCommerce product id of the membership product, or null if not found. */
  productId: number | null;
  /** How the fee comes back: rupees off each of the next orders. */
  creditSchedule: number[];
  /** Monthly basket minimum at member prices. */
  basketMin: number;
}

const gm = siteConfig.commerce.greenMember;

// Remember only a good answer (product found), for 10 minutes per server instance.
let goodCache: { value: MembershipConfig; until: number } | null = null;
const GOOD_TTL_MS = 10 * 60 * 1000;

/**
 * Asks the plugin (v0.4+) for the live plan; falls back to looking the
 * membership product up by SKU so the opt-in still works on older plugins.
 */
export async function getMembershipConfig(): Promise<MembershipConfig> {
  if (goodCache && goodCache.until > Date.now()) return goodCache.value;
  const value = await loadMembershipConfig();
  if (value.productId) goodCache = { value, until: Date.now() + GOOD_TTL_MS };
  return value;
}

async function loadMembershipConfig(): Promise<MembershipConfig> {
  const fallback: MembershipConfig = {
    fee: gm.feeInr,
    productId: null,
    creditSchedule: [...gm.creditScheduleInr],
    basketMin: gm.basketMinInr,
  };
  try {
    const env = getServerEnv();
    const res = await fetch(`${env.WC_BASE_URL.replace(/\/+$/, "")}/wp-json/uturn/v1/membership/config`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (res.ok) {
      const d = (await res.json()) as {
        fee?: number;
        product_id?: number | null;
        credit_schedule?: number[];
        basket_min?: number;
      };
      if (d.product_id) {
        return {
          fee: Number(d.fee) || gm.feeInr,
          productId: Number(d.product_id),
          creditSchedule: Array.isArray(d.credit_schedule) ? d.credit_schedule.map(Number) : fallback.creditSchedule,
          basketMin: Number(d.basket_min) || gm.basketMinInr,
        };
      }
    }
  } catch {
    /* plugin not updated yet or store unreachable: try SKU lookup */
  }
  const found = await getProducts({ sku: gm.membershipSku, perPage: 1 });
  const product = found.ok ? found.data.find((p) => p.sku === gm.membershipSku) : undefined;
  return { ...fallback, productId: product?.id ?? null, fee: product?.price || gm.feeInr };
}
