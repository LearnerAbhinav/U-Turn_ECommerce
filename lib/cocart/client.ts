import dns from "node:dns";
import { getServerEnv } from "@/lib/env";
import { decodeHtmlEntities } from "@/lib/format";
import { getSessionToken } from "@/lib/auth/session";
import type {
  CartApiCode,
  CartLineItem,
  CartState,
  CoCartRawItem,
  CoCartRawResponse,
} from "./types";

if (typeof dns.setDefaultResultOrder === "function") {
  dns.setDefaultResultOrder("ipv4first");
}

export const CART_COOKIE_NAME = "uturn_cart_key";
const COCART_TIMEOUT_MS = 15000;

export function emptyCart(cartKey: string | null = null): CartState {
  return {
    cartKey,
    items: [],
    itemCount: 0,
    subtotal: 0,
    shippingTotal: 0,
    discountTotal: 0,
    total: 0,
    checkoutUrl: cartKey ? buildWooCheckoutUrl(cartKey) : null,
  };
}

/**
 * Builds the native WooCommerce checkout handoff URL using CoCart's
 * `cocart-load-cart` query parameter.
 */
export function buildWooCheckoutUrl(cartKey: string): string {
  const { WC_BASE_URL } = getServerEnv();
  const base = WC_BASE_URL.replace(/\/+$/, "");
  const url = new URL(`${base}/checkout/`);
  url.searchParams.set("cocart-load-cart", cartKey);
  return url.toString();
}

function toRupees(value: string | number | undefined, minorUnit = 0): number {
  if (value === undefined || value === null || value === "") return 0;
  // In CoCart v2 responses (verified against live backend), numeric values like
  // item.totals.total = 65 are already in major currency units (rupees), whereas
  // integer strings like "6500" are in minor units (paise) when minorUnit = 2.
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) return 0;
  if (value.includes(".")) {
    return parsed;
  }
  if (minorUnit > 0) {
    return parsed / Math.pow(10, minorUnit);
  }
  return parsed;
}

function getMinorUnit(raw: CoCartRawResponse): number {
  if (
    typeof raw.currency === "object" &&
    raw.currency !== null &&
    typeof raw.currency.currency_minor_unit === "number"
  ) {
    return raw.currency.currency_minor_unit;
  }
  return 0;
}

function normalizeCoCartItem(
  raw: CoCartRawItem,
  minorUnit: number
): CartLineItem {
  const qtyObj =
    typeof raw.quantity === "object" && raw.quantity !== null
      ? raw.quantity
      : { value: Number(raw.quantity) || 1 };

  const quantity = Math.max(1, Number(qtyObj.value) || 1);
  const unitPrice = toRupees(raw.price, minorUnit);
  const lineSubtotal =
    raw.totals?.subtotal !== undefined
      ? toRupees(raw.totals.subtotal, minorUnit)
      : unitPrice * quantity;
  // CoCart v2 returns the item price and subtotal in minor units ("6500"), but the
  // item total as a plain rupee amount (65), so it must not be divided again.
  const lineTotal =
    raw.totals?.total !== undefined
      ? toRupees(raw.totals.total)
      : lineSubtotal;

  return {
    itemKey: raw.item_key,
    productId: raw.id,
    name: decodeHtmlEntities(raw.title || raw.name || "Pantry Item"),
    slug: raw.slug || "",
    unitPrice,
    quantity,
    minPurchase: qtyObj.min_purchase && qtyObj.min_purchase > 0 ? qtyObj.min_purchase : 1,
    maxPurchase: qtyObj.max_purchase && qtyObj.max_purchase > 0 ? qtyObj.max_purchase : 99,
    lineSubtotal,
    lineTotal,
    image:
      raw.featured_image && typeof raw.featured_image === "string"
        ? raw.featured_image
        : null,
    variation:
      raw.meta?.variation &&
      typeof raw.meta.variation === "object" &&
      !Array.isArray(raw.meta.variation)
        ? raw.meta.variation
        : {},
  };
}

export function normalizeCoCartResponse(
  raw: CoCartRawResponse,
  fallbackCartKey: string | null = null
): CartState {
  const cartKey = raw.cart_key || fallbackCartKey || null;
  const minorUnit = getMinorUnit(raw);

  const rawItemsList: CoCartRawItem[] = Array.isArray(raw.items)
    ? raw.items
    : raw.items && typeof raw.items === "object"
      ? Object.values(raw.items)
      : [];

  const items = rawItemsList.map((item) => normalizeCoCartItem(item, minorUnit));
  const computedItemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const computedSubtotal = items.reduce(
    (sum, item) => sum + item.lineSubtotal,
    0
  );

  const subtotal =
    raw.totals?.subtotal !== undefined
      ? toRupees(raw.totals.subtotal, minorUnit)
      : computedSubtotal;
  const shippingTotal = toRupees(raw.totals?.shipping_total, minorUnit);
  const discountTotal = toRupees(raw.totals?.discount_total, minorUnit);
  const total =
    raw.totals?.total !== undefined
      ? toRupees(raw.totals.total, minorUnit)
      : Math.max(0, subtotal + shippingTotal - discountTotal);

  return {
    cartKey,
    items,
    itemCount:
      typeof raw.item_count === "number" ? raw.item_count : computedItemCount,
    subtotal,
    shippingTotal,
    discountTotal,
    total,
    checkoutUrl: cartKey ? buildWooCheckoutUrl(cartKey) : null,
  };
}

export interface CoCartCallResult {
  ok: boolean;
  code: CartApiCode;
  cart: CartState;
  cartKey: string | null;
  message?: string;
}

async function cocartFetch(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    cartKey?: string | null;
    body?: Record<string, unknown>;
    /** undefined = use the logged-in session (if any); null = force guest. */
    token?: string | null;
  } = {}
): Promise<CoCartCallResult> {
  const token =
    options.token !== undefined ? options.token : await getSessionToken();
  const { COCART_BASE } = getServerEnv();
  const base = COCART_BASE.replace(/\/+$/, "");
  const url = new URL(`${base}${path}`);
  if (options.cartKey && !token) {
    url.searchParams.set("cart_key", options.cartKey);
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (options.cartKey) {
    headers["CoCart-API-Cart-Key"] = options.cartKey;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), COCART_TIMEOUT_MS);

  try {
    const res = await fetch(url.toString(), {
      method: options.method ?? "GET",
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
      signal: controller.signal,
    });

    const headerCartKey =
      res.headers.get("CoCart-API-Cart-Key") ||
      res.headers.get("cocart-api-cart-key") ||
      options.cartKey ||
      null;

    let payload: unknown = null;
    const text = await res.text();
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }

    if (!res.ok) {
      const wpErr = payload as { code?: string; message?: string } | null;
      const isNoRoute =
        res.status === 404 && wpErr?.code === "rest_no_route";

      return {
        ok: false,
        code: isNoRoute ? "COCART_NOT_ACTIVE" : "CART_ERROR",
        cart: emptyCart(headerCartKey),
        cartKey: headerCartKey,
        message: isNoRoute
          ? "Online cart service is currently being configured for this storefront."
          : res.status >= 500
            ? STORE_BUSY_MESSAGE
            : wpErr?.message || `Cart request failed (${res.status}).`,
      };
    }

    if (res.status === 204 || !payload) {
      const cleared = emptyCart(headerCartKey);
      return {
        ok: true,
        code: "OK",
        cart: cleared,
        cartKey: headerCartKey,
      };
    }

    const rawCart = payload as CoCartRawResponse;
    const resolvedKey = rawCart.cart_key || headerCartKey;
    const normalized = normalizeCoCartResponse(rawCart, resolvedKey);

    return {
      ok: true,
      code: "OK",
      cart: normalized,
      cartKey: normalized.cartKey,
    };
  } catch {
    return {
      ok: false,
      code: "CART_ERROR",
      cart: emptyCart(options.cartKey ?? null),
      cartKey: options.cartKey ?? null,
      // Network error or timeout: WordPress is down or slow. Show a calm message, not "fetch failed".
      message: STORE_BUSY_MESSAGE,
    };
  } finally {
    clearTimeout(timeout);
  }
}

const STORE_BUSY_MESSAGE =
  "Our store server is busy right now. Your cart is safe. Please try again in a minute.";

export async function getCoCart(cartKey: string | null): Promise<CoCartCallResult> {
  if (!cartKey) {
    return {
      ok: true,
      code: "OK",
      cart: emptyCart(null),
      cartKey: null,
    };
  }
  return cocartFetch("/cart", { method: "GET", cartKey });
}

export async function addCoCartItem(
  cartKey: string | null,
  params: {
    id: number;
    quantity: number;
    variation?: Record<string, string>;
  }
): Promise<CoCartCallResult> {
  const body: Record<string, unknown> = {
    id: String(params.id),
    quantity: String(params.quantity),
  };
  if (params.variation && Object.keys(params.variation).length > 0) {
    body.variation = params.variation;
  }
  return cocartFetch("/cart/add-item", {
    method: "POST",
    cartKey,
    body,
  });
}

export async function updateCoCartItem(
  cartKey: string,
  itemKey: string,
  quantity: number
): Promise<CoCartCallResult> {
  return cocartFetch(`/cart/item/${encodeURIComponent(itemKey)}`, {
    method: "POST",
    cartKey,
    body: { quantity: String(quantity) },
  });
}

export async function removeCoCartItem(
  cartKey: string,
  itemKey: string
): Promise<CoCartCallResult> {
  return cocartFetch(`/cart/item/${encodeURIComponent(itemKey)}`, {
    method: "DELETE",
    cartKey,
  });
}

export async function clearCoCart(cartKey: string): Promise<CoCartCallResult> {
  return cocartFetch("/cart", {
    method: "DELETE",
    cartKey,
  });
}

/**
 * After login: moves the guest cart's items into the member's own cart and
 * returns that cart. Guest-cart failures never block the login.
 */
export async function loginMergeCart(
  guestKey: string | null,
  token: string
): Promise<CoCartCallResult> {
  let guestItems: CartLineItem[] = [];
  if (guestKey) {
    const guest = await cocartFetch("/cart", { method: "GET", cartKey: guestKey, token: null });
    if (guest.ok) guestItems = guest.cart.items;
  }
  let result = await cocartFetch("/cart", { method: "GET", token });
  for (const item of guestItems) {
    const body: Record<string, unknown> = {
      id: String(item.productId),
      quantity: String(item.quantity),
    };
    if (item.variation && Object.keys(item.variation).length > 0) body.variation = item.variation;
    const added = await cocartFetch("/cart/add-item", { method: "POST", token, body });
    if (added.ok) result = added;
  }
  return result;
}
