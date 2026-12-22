import { NextResponse } from "next/server";
import { z } from "zod";
import {
  emptyCart,
  removeCoCartItem,
  updateCoCartItem,
} from "@/lib/cocart/client";
import {
  buildCartJsonResponse,
  getCartKeyFromCookie,
} from "@/lib/cocart/route-helpers";
import type { CartApiResponse } from "@/lib/cocart/types";

const updateSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(99),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ key: string }> }
) {
  const { key } = await context.params;
  const cartKey = await getCartKeyFromCookie();

  if (!cartKey) {
    return NextResponse.json<CartApiResponse>(
      {
        ok: false,
        code: "CART_ERROR",
        cart: emptyCart(null),
        message: "No active cart session.",
      },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json<CartApiResponse>(
      {
        ok: false,
        code: "INVALID_REQUEST",
        cart: emptyCart(cartKey),
        message: "Invalid JSON payload.",
      },
      { status: 400 }
    );
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json<CartApiResponse>(
      {
        ok: false,
        code: "INVALID_REQUEST",
        cart: emptyCart(cartKey),
        message: "Quantity must be between 0 and 99.",
      },
      { status: 400 }
    );
  }

  const result =
    parsed.data.quantity === 0
      ? await removeCoCartItem(cartKey, key)
      : await updateCoCartItem(cartKey, key, parsed.data.quantity);

  return buildCartJsonResponse(result);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ key: string }> }
) {
  const { key } = await context.params;
  const cartKey = await getCartKeyFromCookie();

  if (!cartKey) {
    return NextResponse.json<CartApiResponse>({
      ok: true,
      code: "OK",
      cart: emptyCart(null),
    });
  }

  const result = await removeCoCartItem(cartKey, key);
  return buildCartJsonResponse(result);
}
