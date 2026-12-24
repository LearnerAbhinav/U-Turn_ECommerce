import { NextResponse } from "next/server";
import { z } from "zod";
import { wpUturn } from "@/lib/auth/wp";
import { sessionCookie } from "@/lib/auth/session";
import { CART_COOKIE_NAME, loginMergeCart } from "@/lib/cocart/client";
import { getCartKeyFromCookie } from "@/lib/cocart/route-helpers";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().email().max(200),
  password: z.string().min(8).max(200),
});

export async function POST(request: Request) {
  // Max 5 new accounts per hour per IP: stops fake sign-up floods.
  const wait = rateLimit("register", clientIp(request), 5, 60 * 60 * 1000);
  if (wait) return tooManyRequests(wait);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: "Enter your name, a valid email and a password of at least 8 characters." },
      { status: 400 }
    );
  }
  const result = await wpUturn("/auth/register", { method: "POST", body: parsed.data });
  if (!result.ok || !result.data?.token) {
    return NextResponse.json({ ok: false, message: result.message }, { status: result.status || 400 });
  }
  const guestKey = await getCartKeyFromCookie();
  const merged = await loginMergeCart(guestKey, result.data.token);

  const response = NextResponse.json({
    ok: true,
    user: result.data.user,
    membership: result.data.membership,
  });
  response.cookies.set(sessionCookie(result.data.token));
  if (merged.cartKey) {
    response.cookies.set({
      name: CART_COOKIE_NAME,
      value: merged.cartKey,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}
