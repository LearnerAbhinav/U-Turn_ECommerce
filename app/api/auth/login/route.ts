import { NextResponse } from "next/server";
import { z } from "zod";
import { wpUturn } from "@/lib/auth/wp";
import { sessionCookie } from "@/lib/auth/session";
import { loginMergeCart } from "@/lib/cocart/client";
import { getCartKeyFromCookie } from "@/lib/cocart/route-helpers";
import { CART_COOKIE_NAME } from "@/lib/cocart/client";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";

const schema = z.object({
  login: z.string().trim().min(1).max(200),
  password: z.string().min(1).max(200),
});

export async function POST(request: Request) {
  // Max 10 login tries per 10 minutes per IP: stops password guessing.
  const wait = rateLimit("login", clientIp(request), 10, 10 * 60 * 1000);
  if (wait) return tooManyRequests(wait);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Enter your email and password." }, { status: 400 });
  }
  const result = await wpUturn("/auth/login", { method: "POST", body: parsed.data });
  if (!result.ok || !result.data?.token) {
    return NextResponse.json({ ok: false, message: result.message }, { status: result.status || 401 });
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
