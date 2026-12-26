import { NextResponse } from "next/server";
import { z } from "zod";
import { clearCoCart, getCoCart } from "@/lib/cocart/client";
import { getCartKeyFromCookie } from "@/lib/cocart/route-helpers";
import { getSessionToken } from "@/lib/auth/session";
import { wpUturn } from "@/lib/auth/wp";
import { getMembershipConfig } from "@/lib/membership/config";
import { siteConfig } from "@/config/site";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";

// One order at a time per cart: a double-click cannot create two orders.
type GlobalWithLocks = typeof globalThis & { __uturnCheckoutLocks?: Set<string> };
const gl = globalThis as GlobalWithLocks;
const checkoutLocks: Set<string> = gl.__uturnCheckoutLocks ?? (gl.__uturnCheckoutLocks = new Set());

const checkoutSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit mobile number"),
  email: z.string().trim().email("Please enter a valid email").or(z.literal("")).optional(),
  address1: z.string().trim().min(5, "Please enter your full address").max(200),
  city: z.string().trim().min(2, "Please enter your city").max(60),
  state: z.string().trim().min(2, "Please enter your state").max(60),
  pincode: z.string().trim().regex(/^\d{6}$/, "Please enter a valid 6-digit pincode"),
});

/**
 * Creates a COD order in WooCommerce via the REST API, server side.
 * The customer never leaves the website.
 */
export async function POST(request: Request) {
  // Max 8 order attempts per 10 minutes per IP: stops fake-order flooding.
  const wait = rateLimit("checkout", clientIp(request), 8, 10 * 60 * 1000);
  if (wait) return tooManyRequests(wait, "Too many order attempts. Please wait a few minutes.");
  const body = await request.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Please check your details" },
      { status: 400 }
    );
  }
  const d = parsed.data;

  // Orders need a customer account: no guest checkout.
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json(
      { ok: false, code: "LOGIN_REQUIRED", message: "Please log in or create an account to place your order." },
      { status: 401 }
    );
  }
  const me = await wpUturn("/auth/me", { token });
  const customerId = me.data?.user?.id;
  if (!me.ok || !customerId) {
    const expired = me.status === 401 || me.status === 403;
    return NextResponse.json(
      {
        ok: false,
        code: expired ? "LOGIN_REQUIRED" : "AUTH_UNAVAILABLE",
        message: expired
          ? "Your session has expired. Please log in again to place your order."
          : me.message || "Unable to reach the store right now. Please try again.",
      },
      { status: expired ? 401 : 503 }
    );
  }

  const cartKey = await getCartKeyFromCookie();
  if (!cartKey) {
    return NextResponse.json({ ok: false, message: "Your cart is empty" }, { status: 400 });
  }
  if (checkoutLocks.has(cartKey)) {
    return NextResponse.json(
      { ok: false, message: "Your order is already being placed. Please wait a moment." },
      { status: 409 }
    );
  }
  checkoutLocks.add(cartKey);
  try {
    return await placeOrder(d, cartKey, customerId, me.data?.user?.email ?? "", Boolean(me.data?.membership?.is_member));
  } finally {
    checkoutLocks.delete(cartKey);
  }
}

async function placeOrder(
  d: z.infer<typeof checkoutSchema>,
  cartKey: string,
  customerId: number,
  accountEmail: string,
  isMember: boolean
) {
  const cart = await getCoCart(cartKey);
  if (!cart.ok || cart.cart.items.length === 0) {
    return NextResponse.json({ ok: false, message: "Your cart is empty" }, { status: 400 });
  }

  // Green Member orders (member, or the ₹99 membership in this cart) must reach the minimum
  // at member prices. Prices and the ₹99 refund credit are worked out by the WordPress plugin.
  const membership = await getMembershipConfig();
  const hasMembership = membership.productId !== null && cart.cart.items.some((i) => i.productId === membership.productId);
  if (isMember || hasMembership) {
    const products = cart.cart.items
      .filter((i) => i.productId !== membership.productId)
      .reduce((sum, i) => sum + i.lineTotal, 0);
    if (products < membership.basketMin) {
      return NextResponse.json(
        {
          ok: false,
          code: "MEMBER_MINIMUM",
          message: `Green Member orders start at Rs ${membership.basketMin}. Please add Rs ${Math.ceil(membership.basketMin - products)} more.`,
        },
        { status: 400 }
      );
    }
  }

  const base = (process.env.WC_BASE_URL ?? "").replace(/\/+$/, "");
  const key = process.env.WC_CONSUMER_KEY ?? "";
  const secret = process.env.WC_CONSUMER_SECRET ?? "";
  if (!base || !key || !secret) {
    return NextResponse.json(
      { ok: false, message: "Order service is not configured. Please try again later." },
      { status: 503 }
    );
  }

  const [firstName, ...rest] = d.name.split(/\s+/);
  const address = {
    first_name: firstName,
    last_name: rest.join(" ") || "-",
    address_1: d.address1,
    city: d.city,
    state: d.state,
    postcode: d.pincode,
    country: "IN",
    phone: d.phone,
    email: d.email || accountEmail || "",
  };

  const orderPayload = {
    // Links the order to the customer's account, so it shows under "My orders".
    customer_id: customerId,
    status: "processing",
    payment_method: "cod",
    payment_method_title: "Cash on Delivery",
    set_paid: false,
    billing: address,
    shipping: address,
    line_items: cart.cart.items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
      // Pack size / variant shown on the order (e.g. "Pack size: 1 kg").
      meta_data: Object.entries(item.variation ?? {}).map(([k, v]) => ({
        key: k.replace(/^attribute_(pa_)?/, "").replace(/[-_]/g, " ").replace(/^\w/, (c) => c.toUpperCase()),
        value: String(v).slice(0, 100),
      })),
      // Uses cart-computed prices so Green Member pricing is kept.
      subtotal: item.lineSubtotal.toFixed(2),
      total: item.lineTotal.toFixed(2),
    })),
    // Cash on Delivery charge, shown as its own line on the order and invoice.
    fee_lines:
      siteConfig.commerce.codFeeInr > 0
        ? [{ name: "Cash on Delivery charges", total: siteConfig.commerce.codFeeInr.toFixed(2), tax_status: "none" }]
        : [],
    customer_note: "Website checkout (COD)",
  };

  let res: Response;
  try {
    res = await fetch(`${base}/wp-json/wc/v3/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}`,
      },
      body: JSON.stringify(orderPayload),
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Order could not be placed right now. Please try again." },
      { status: 502 }
    );
  }

  const order = (await res.json().catch(() => null)) as { id?: number; number?: string; message?: string } | null;
  if (!res.ok || !order?.id) {
    return NextResponse.json(
      { ok: false, message: order?.message || "Order could not be placed. Please try again." },
      { status: 502 }
    );
  }

  await clearCoCart(cartKey);

  // Remember this address for next time (best effort; the order is already placed).
  try {
    const { email: _email, ...shipping } = address;
    void _email;
    await fetch(`${base}/wp-json/wc/v3/customers/${customerId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}`,
      },
      body: JSON.stringify({ billing: address, shipping }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    /* ignore */
  }

  return NextResponse.json({ ok: true, orderId: order.id, orderNumber: order.number ?? String(order.id) });
}
