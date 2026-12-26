import { NextResponse } from "next/server";
import { getSessionToken } from "@/lib/auth/session";
import { wpUturn } from "@/lib/auth/wp";
import { z } from "zod";
import { requireCustomer, wcFetch } from "@/lib/server/wc";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";

interface WcAddress {
  first_name?: string;
  last_name?: string;
  address_1?: string;
  address_2?: string;
  city?: string;
  state?: string;
  postcode?: string;
  phone?: string;
}

function formatAddress(a?: WcAddress): string {
  if (!a || !a.address_1) return "";
  return [a.address_1, a.address_2, a.city, a.state, a.postcode].filter(Boolean).join(", ");
}

/** Logged-in member's profile and order history, read from WooCommerce for their own customer ID. */
export async function GET() {
  const token = await getSessionToken();
  if (!token) {
    return NextResponse.json({ ok: false, message: "Please log in." }, { status: 401 });
  }

  const me = await wpUturn("/auth/me", { token });
  const userId = me.data?.user?.id;
  if (!me.ok || !userId) {
    return NextResponse.json({ ok: false, message: "Session expired. Please log in again." }, { status: 401 });
  }

  const base = (process.env.WC_BASE_URL ?? "").replace(/\/+$/, "");
  const key = process.env.WC_CONSUMER_KEY ?? "";
  const secret = process.env.WC_CONSUMER_SECRET ?? "";
  if (!base || !key || !secret) {
    return NextResponse.json({ ok: false, message: "Account service is not configured." }, { status: 503 });
  }

  const headers = {
    Accept: "application/json",
    Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}`,
  };

  try {
    const [custRes, ordRes] = await Promise.all([
      fetch(`${base}/wp-json/wc/v3/customers/${userId}`, { headers, cache: "no-store" }),
      fetch(`${base}/wp-json/wc/v3/orders?customer=${userId}&per_page=20&orderby=date&order=desc`, {
        headers,
        cache: "no-store",
      }),
    ]);
    if (!custRes.ok || !ordRes.ok) {
      return NextResponse.json({ ok: false, message: "Could not load your account details right now." }, { status: 502 });
    }

    const cust = (await custRes.json()) as {
      first_name?: string;
      last_name?: string;
      email?: string;
      billing?: WcAddress;
      shipping?: WcAddress;
    };
    const orders = (await ordRes.json()) as Array<{
      id: number;
      number: string;
      date_created: string;
      status: string;
      total: string;
      line_items: Array<{ name: string; quantity: number }>;
    }>;

    const name = `${cust.first_name ?? ""} ${cust.last_name ?? ""}`.trim() || me.data?.user?.name || "";
    const address = cust.shipping?.address_1 ? cust.shipping : cust.billing;

    return NextResponse.json({
      ok: true,
      profile: {
        name,
        email: cust.email || me.data?.user?.email || "",
        phone: cust.billing?.phone || "",
        address: formatAddress(address),
        // Separate fields, to fill the checkout and the edit form.
        addressParts: {
          name: `${address?.first_name ?? ""} ${address?.last_name ?? ""}`.trim() || name,
          phone: cust.billing?.phone || address?.phone || "",
          address1: address?.address_1 ?? "",
          city: address?.city ?? "",
          state: address?.state ?? "",
          pincode: address?.postcode ?? "",
        },
      },
      orders: orders.map((o) => ({
        id: o.id,
        number: o.number,
        date_created: o.date_created,
        status: o.status,
        total: Number(o.total),
        items: o.line_items.map((li) => ({ name: li.name, quantity: li.quantity })),
      })),
    });
  } catch {
    return NextResponse.json({ ok: false, message: "Unable to reach the store right now." }, { status: 503 });
  }
}


const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  address1: z.string().trim().max(200).optional().default(""),
  city: z.string().trim().max(80).optional().default(""),
  state: z.string().trim().max(80).optional().default(""),
  pincode: z
    .string()
    .trim()
    .regex(/^(\d{6})?$/, "Enter a valid 6-digit pincode")
    .optional()
    .default(""),
});

/** Update the logged-in customer's name, phone and address (their own record only). */
export async function PATCH(request: Request) {
  const wait = rateLimit("profile", clientIp(request), 20, 10 * 60 * 1000);
  if (wait) return tooManyRequests(wait);
  const who = await requireCustomer();
  if (!who.ok) return who.response;

  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: parsed.error.issues[0]?.message ?? "Please check your details." }, { status: 400 });
  }
  const d = parsed.data;
  const [first, ...rest] = d.name.split(/\s+/);
  const last = rest.join(" ");
  const addr = { first_name: first, last_name: last, address_1: d.address1, city: d.city, state: d.state, postcode: d.pincode, country: "IN" };

  try {
    const res = await wcFetch(`/customers/${who.userId}`, {
      method: "PUT",
      body: JSON.stringify({
        first_name: first,
        last_name: last,
        billing: { ...addr, phone: d.phone },
        shipping: { ...addr, phone: d.phone },
      }),
    });
    if (!res.ok) {
      return NextResponse.json({ ok: false, message: "Could not save your details right now." }, { status: 502 });
    }
    return NextResponse.json({ ok: true, message: "Your details are saved." });
  } catch {
    return NextResponse.json({ ok: false, message: "Our store server is busy right now. Please try again." }, { status: 503 });
  }
}
