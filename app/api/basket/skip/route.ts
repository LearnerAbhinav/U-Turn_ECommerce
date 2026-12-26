import { NextResponse } from "next/server";
import { getSessionToken } from "@/lib/auth/session";
import { wpUturn } from "@/lib/auth/wp";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";

/** Monthly basket: skip or un-skip only the next delivery (plugin v0.4.2+). */
export async function POST(request: Request) {
  const wait = rateLimit("basket-skip", clientIp(request), 20, 10 * 60 * 1000);
  if (wait) return tooManyRequests(wait);
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ ok: false, message: "Please log in." }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { skip?: unknown };
  const r = await wpUturn("/basket/skip", { method: "POST", token, body: { skip: Boolean(body.skip) } });
  if (!r.ok) {
    const message =
      r.status === 404 && (!r.message || /no route/i.test(r.message))
        ? "Please update the Green Member plugin to v0.4.2 to use this."
        : r.message || "Could not update your basket.";
    return NextResponse.json({ ok: false, message }, { status: r.status || 502 });
  }
  return NextResponse.json({ ok: true, ...(r.data as object) });
}
