import { NextResponse } from "next/server";
import { getSessionToken } from "@/lib/auth/session";
import { wpUturn } from "@/lib/auth/wp";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";

/** Monthly basket: pause or resume all deliveries (plugin v0.4.2+). */
export async function POST(request: Request) {
  const wait = rateLimit("basket-pause", clientIp(request), 20, 10 * 60 * 1000);
  if (wait) return tooManyRequests(wait);
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ ok: false, message: "Please log in." }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { paused?: unknown };
  const r = await wpUturn("/basket/pause", { method: "POST", token, body: { paused: Boolean(body.paused) } });
  if (!r.ok) {
    const message =
      r.status === 404 && (!r.message || /no route/i.test(r.message))
        ? "Please update the Green Member plugin to v0.4.2 to use this."
        : r.message || "Could not update your basket.";
    return NextResponse.json({ ok: false, message }, { status: r.status || 502 });
  }
  return NextResponse.json({ ok: true, ...(r.data as object) });
}
