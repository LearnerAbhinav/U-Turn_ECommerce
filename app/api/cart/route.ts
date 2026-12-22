import { getCoCart } from "@/lib/cocart/client";
import {
  buildCartJsonResponse,
  getCartKeyFromCookie,
} from "@/lib/cocart/route-helpers";

export async function GET() {
  const cartKey = await getCartKeyFromCookie();
  const result = await getCoCart(cartKey);
  return buildCartJsonResponse(result);
}
