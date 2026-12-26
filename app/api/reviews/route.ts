import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { getSessionToken } from "@/lib/auth/session";
import { wpUturn } from "@/lib/auth/wp";
import { getServerEnv } from "@/lib/env";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";

const reviewSchema = z.object({
  productId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  text: z.string().trim().min(5, "Please write at least a few words.").max(1000),
});

function wc(path: string, init: RequestInit = {}) {
  const env = getServerEnv();
  const base = env.WC_BASE_URL.replace(/\/+$/, "");
  const auth = "Basic " + Buffer.from(`${env.WC_CONSUMER_KEY}:${env.WC_CONSUMER_SECRET}`).toString("base64");
  return fetch(`${base}/wp-json/wc/v3${path}`, {
    ...init,
    headers: { Authorization: auth, Accept: "application/json", "Content-Type": "application/json", ...(init.headers ?? {}) },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
}

/**
 * Logged-in customers rate a product (1-5 stars + a short review).
 * Customers who bought it are published straight away (marked "Verified buyer");
 * others wait for approval in WP Admin → Products → Reviews.
 */
export async function POST(request: Request) {
  const wait = rateLimit("review", clientIp(request), 6, 60 * 60 * 1000);
  if (wait) return tooManyRequests(wait, "Too many reviews. Please try again later.");

  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "Please check your review." },
      { status: 400 }
    );
  }
  const { productId, rating, text } = parsed.data;

  const token = await getSessionToken();
  if (!token) return NextResponse.json({ ok: false, code: "LOGIN_REQUIRED", message: "Please log in to rate this product." }, { status: 401 });
  const me = await wpUturn("/auth/me", { token });
  const user = me.data?.user;
  if (!me.ok || !user?.id || !user.email) {
    return NextResponse.json({ ok: false, code: "LOGIN_REQUIRED", message: "Please log in again to rate this product." }, { status: 401 });
  }

  try {
    // One review per customer per product.
    const existing = await wc(
      `/products/reviews?product=${productId}&reviewer_email=${encodeURIComponent(user.email)}&status=all&per_page=1&_fields=id`
    );
    if (existing.ok && ((await existing.json()) as unknown[]).length > 0) {
      return NextResponse.json({ ok: false, message: "You have already rated this product. Thank you!" }, { status: 409 });
    }

    // Bought it? (any order of theirs with this product that is not cancelled/failed)
    const orders = await wc(`/orders?customer=${user.id}&product=${productId}&per_page=10&_fields=id,status`);
    const list = orders.ok ? ((await orders.json()) as { status: string }[]) : [];
    const verified = list.some((o) => ["completed", "processing", "on-hold"].includes(o.status));

    const res = await wc("/products/reviews", {
      method: "POST",
      body: JSON.stringify({
        product_id: productId,
        review: text,
        reviewer: user.name || "Customer",
        reviewer_email: user.email,
        rating,
        status: verified ? "approved" : "hold",
      }),
    });
    if (!res.ok) {
      console.warn("[reviews] create failed:", res.status);
      return NextResponse.json(
        { ok: false, message: "Could not save your review right now. Please try again later." },
        { status: 502 }
      );
    }
    if (verified) revalidateTag(`reviews-${productId}`, "max");
    return NextResponse.json({
      ok: true,
      published: verified,
      message: verified
        ? "Thank you! Your review is live."
        : "Thank you! Your review will appear after a quick check.",
    });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Our store server is busy right now. Please try again in a minute." },
      { status: 503 }
    );
  }
}
