import { NextResponse } from "next/server";
import { getSessionToken } from "@/lib/auth/session";
import { wpUturn, type AuthUser } from "@/lib/auth/wp";

/** Server-only call to the WooCommerce REST API (v3) with the store keys. */
export function wcFetch(path: string, init: RequestInit = {}) {
  const base = (process.env.WC_BASE_URL ?? "").replace(/\/+$/, "");
  const key = process.env.WC_CONSUMER_KEY ?? "";
  const secret = process.env.WC_CONSUMER_SECRET ?? "";
  return fetch(`${base}/wp-json/wc/v3${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}`,
      ...(init.headers ?? {}),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
}

/** The logged-in customer, or a ready 401 response. */
export async function requireCustomer(): Promise<
  { ok: true; userId: number; user: AuthUser; token: string } | { ok: false; response: NextResponse }
> {
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, response: NextResponse.json({ ok: false, code: "LOGIN_REQUIRED", message: "Please log in." }, { status: 401 }) };
  }
  const me = await wpUturn("/auth/me", { token });
  const user = me.data?.user;
  if (!me.ok || !user?.id) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, code: "LOGIN_REQUIRED", message: "Session expired. Please log in again." }, { status: 401 }),
    };
  }
  return { ok: true, userId: user.id, user, token };
}
