import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { CART_COOKIE_NAME, type CoCartCallResult } from "./client";
import { getProducts } from "@/lib/woocommerce/client";
import type { CartApiResponse, CartState } from "./types";

/** Adds MRP / selling / green price to cart lines from the product catalog. Never throws. */
async function enrichCart(cart: CartState): Promise<CartState> {
  const ids = Array.from(new Set(cart.items.map((i) => i.productId)));
  if (ids.length === 0) return cart;
  try {
    // Extra price info is nice to have, never worth a slow cart: give it at most 4 seconds.
    const res = await Promise.race([
      getProducts({ includeIds: ids, perPage: Math.min(100, ids.length) }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000)),
    ]);
    if (!res || !res.ok) return cart;
    const byId = new Map(res.data.map((p) => [p.id, p]));
    return {
      ...cart,
      items: cart.items.map((item) => {
        const p = byId.get(item.productId);
        if (!p) return item;
        const selling = p.salePrice ?? p.regularPrice;
        return {
          ...item,
          regularPrice: p.regularPrice,
          sellingPrice: selling,
          greenPrice: p.greenMemberPrice ?? null,
        };
      }),
    };
  } catch {
    return cart;
  }
}

const THIRTY_DAYS_SECONDS = 60 * 60 * 24 * 30;

export async function getCartKeyFromCookie(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(CART_COOKIE_NAME)?.value ?? null;
}

export async function buildCartJsonResponse(
  rawResult: CoCartCallResult,
  status?: number
): Promise<NextResponse<CartApiResponse>> {
  const enriched = await enrichCart(rawResult.cart);
  const result: CoCartCallResult = {
    ...rawResult,
    // Checkout always goes through /api/checkout so logged-in members land logged in on WordPress.
    cart: { ...enriched, checkoutUrl: enriched.items.length > 0 ? "/checkout" : null },
  };
  const resolvedStatus =
    status ??
    (result.ok ? 200 : result.code === "COCART_NOT_ACTIVE" ? 503 : 400);

  const response = NextResponse.json<CartApiResponse>(
    {
      ok: result.ok,
      code: result.code,
      cart: result.cart,
      message: result.message,
    },
    { status: resolvedStatus }
  );

  if (result.cartKey) {
    response.cookies.set(CART_COOKIE_NAME, result.cartKey, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: THIRTY_DAYS_SECONDS,
    });
  }

  return response;
}
