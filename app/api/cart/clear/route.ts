import { NextResponse } from "next/server";
import { clearCoCart, emptyCart } from "@/lib/cocart/client";
import {
  buildCartJsonResponse,
  getCartKeyFromCookie,
} from "@/lib/cocart/route-helpers";
import type { CartApiResponse } from "@/lib/cocart/types";

export async function POST() {
  const cartKey = await getCartKeyFromCookie();
  if (!cartKey) {
    return NextResponse.json<CartApiResponse>({
      ok: true,
      code: "OK",
      cart: emptyCart(null),
    });
  }

  const result = await clearCoCart(cartKey);
  return buildCartJsonResponse(result);
}
