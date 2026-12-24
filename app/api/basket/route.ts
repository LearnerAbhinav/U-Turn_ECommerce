import { NextResponse } from "next/server";
import { getSessionToken } from "@/lib/auth/session";
import { wpUturn } from "@/lib/auth/wp";
import { getProducts } from "@/lib/woocommerce/client";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";

/** Proxies the member's monthly basket to the uturn-green-member v0.3 REST API. */
export async function GET() {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json({ ok: false, message: "Please log in." }, { status: 401 });
  }
  const r = await wpUturn("/basket", { token });
  if (!r.ok) {
    return NextResponse.json({ ok: false, message: r.message }, { status: r.status || 400 });
  }
  const payload = r.data as unknown as {
    member: boolean;
    min_payable: number;
    basket: { delivery_date: string; lines: { product_id: number; quantity: number }[] } | null;
    next_delivery: string | null;
    editable: boolean;
  };
  let lines: { product_id: number; quantity: number; name: string; unit_price: number }[] = [];
  if (payload.basket?.lines?.length) {
    const ids = payload.basket.lines.map((l) => l.product_id);
    const catalog = await getProducts({ includeIds: ids, perPage: Math.min(100, ids.length) });
    const byId = new Map(catalog.ok ? catalog.data.map((p) => [p.id, p]) : []);
    lines = payload.basket.lines.map((l) => {
      const p = byId.get(l.product_id);
      return {
        product_id: l.product_id,
        quantity: l.quantity,
        name: p?.name ?? `Product #${l.product_id}`,
        unit_price: p ? (p.greenMemberPrice ?? p.price) : 0,
      };
    });
  }
  return NextResponse.json({
    ok: true,
    ...payload,
    basket: payload.basket ? { delivery_date: payload.basket.delivery_date, lines } : null,
  });
}

export async function PUT(request: Request) {
  const wait = rateLimit("basket", clientIp(request), 30, 10 * 60 * 1000);
  if (wait) return tooManyRequests(wait);
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json({ ok: false, message: "Please log in." }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }
  const r = await wpUturn("/basket", { method: "PUT", token, body });
  if (!r.ok) {
    return NextResponse.json({ ok: false, message: r.message }, { status: r.status || 400 });
  }
  return NextResponse.json({ ok: true, ...(r.data as object) });
}
