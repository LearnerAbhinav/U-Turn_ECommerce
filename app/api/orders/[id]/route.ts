import { NextResponse } from "next/server";
import { requireCustomer, wcFetch } from "@/lib/server/wc";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";

interface WcOrder {
  id: number;
  number: string;
  status: string;
  customer_id: number;
  date_created: string;
  date_modified: string;
  date_completed: string | null;
  total: string;
  payment_method_title: string;
  shipping: { first_name?: string; last_name?: string; address_1?: string; city?: string; state?: string; postcode?: string; phone?: string };
  billing: { phone?: string };
  line_items: {
    id: number;
    name: string;
    product_id: number;
    variation_id: number;
    quantity: number;
    total: string;
    price: number;
    image?: { src?: string };
    meta_data?: { key: string; value: unknown; display_key?: string; display_value?: unknown }[];
  }[];
  fee_lines: { name: string; total: string }[];
}

/** Customers can cancel until the order is shipped. */
const CANCELLABLE = ["pending", "processing", "on-hold"];

async function loadOwnOrder(id: string, userId: number): Promise<WcOrder | NextResponse> {
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ ok: false, message: "Order not found." }, { status: 404 });
  const res = await wcFetch(`/orders/${id}`);
  if (res.status === 404) return NextResponse.json({ ok: false, message: "Order not found." }, { status: 404 });
  if (!res.ok) return NextResponse.json({ ok: false, message: "Could not load this order right now." }, { status: 502 });
  const order = (await res.json()) as WcOrder;
  // Only the customer who placed the order may see it.
  if (order.customer_id !== userId) return NextResponse.json({ ok: false, message: "Order not found." }, { status: 404 });
  return order;
}

function present(o: WcOrder) {
  const a = o.shipping;
  return {
    id: o.id,
    number: o.number,
    status: o.status,
    dateCreated: o.date_created,
    dateCompleted: o.date_completed,
    total: Number(o.total),
    paymentMethod: o.payment_method_title,
    canCancel: CANCELLABLE.includes(o.status),
    address: [`${a.first_name ?? ""} ${a.last_name ?? ""}`.trim(), a.address_1, a.city, a.state, a.postcode].filter(Boolean).join(", "),
    phone: a.phone || o.billing.phone || "",
    items: o.line_items.map((li) => ({
      id: li.id,
      name: li.name,
      productId: li.product_id,
      variationId: li.variation_id,
      quantity: li.quantity,
      total: Number(li.total),
      image: li.image?.src || null,
      size: (li.meta_data ?? [])
        .filter((m) => !String(m.key).startsWith("_"))
        .map((m) => String(m.display_value ?? m.value))
        .join(" · "),
    })),
    fees: o.fee_lines.map((f) => ({ name: f.name, total: Number(f.total) })),
  };
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const who = await requireCustomer();
  if (!who.ok) return who.response;
  const { id } = await ctx.params;
  try {
    const order = await loadOwnOrder(id, who.userId);
    if (order instanceof NextResponse) return order;
    return NextResponse.json({ ok: true, order: present(order) });
  } catch {
    return NextResponse.json({ ok: false, message: "Our store server is busy right now. Please try again." }, { status: 503 });
  }
}

/** Cancel own order (only before it ships). */
export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const wait = rateLimit("order-cancel", clientIp(request), 10, 10 * 60 * 1000);
  if (wait) return tooManyRequests(wait);
  const who = await requireCustomer();
  if (!who.ok) return who.response;
  const { id } = await ctx.params;
  try {
    const order = await loadOwnOrder(id, who.userId);
    if (order instanceof NextResponse) return order;
    if (!CANCELLABLE.includes(order.status)) {
      return NextResponse.json(
        { ok: false, message: "This order has already been shipped or closed, so it cannot be cancelled here. Please contact us." },
        { status: 409 }
      );
    }
    const res = await wcFetch(`/orders/${order.id}`, { method: "PUT", body: JSON.stringify({ status: "cancelled" }) });
    if (!res.ok) return NextResponse.json({ ok: false, message: "Could not cancel right now. Please try again." }, { status: 502 });
    await wcFetch(`/orders/${order.id}/notes`, {
      method: "POST",
      body: JSON.stringify({ note: "Cancelled by the customer from the website.", customer_note: false }),
    }).catch(() => undefined);
    const updated = (await res.json()) as WcOrder;
    return NextResponse.json({ ok: true, order: present(updated) });
  } catch {
    return NextResponse.json({ ok: false, message: "Our store server is busy right now. Please try again." }, { status: 503 });
  }
}
