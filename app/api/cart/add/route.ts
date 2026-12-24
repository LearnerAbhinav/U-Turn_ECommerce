import { NextResponse } from "next/server";
import { z } from "zod";
import { addCoCartItem, emptyCart } from "@/lib/cocart/client";
import {
  buildCartJsonResponse,
  getCartKeyFromCookie,
} from "@/lib/cocart/route-helpers";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";
import type { CartApiResponse } from "@/lib/cocart/types";

const addCartSchema = z.object({
  id: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
  variation: z.record(z.string().max(100), z.string().max(100)).optional(),
});

export async function POST(request: Request) {
  const wait = rateLimit("cart-add", clientIp(request), 60, 60 * 1000);
  if (wait) return tooManyRequests(wait, "Too many cart updates. Please wait a moment.");
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<CartApiResponse>(
      {
        ok: false,
        code: "INVALID_REQUEST",
        cart: emptyCart(null),
        message: "Invalid JSON payload.",
      },
      { status: 400 }
    );
  }

  const parsed = addCartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json<CartApiResponse>(
      {
        ok: false,
        code: "INVALID_REQUEST",
        cart: emptyCart(null),
        message: "Invalid product or quantity.",
      },
      { status: 400 }
    );
  }

  const cartKey = await getCartKeyFromCookie();
  const result = await addCoCartItem(cartKey, parsed.data);
  return buildCartJsonResponse(result);
}
