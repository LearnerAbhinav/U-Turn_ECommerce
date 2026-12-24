import { NextResponse, type NextRequest } from "next/server";

/**
 * Blocks cross-site requests to the store's API.
 *
 * Any request that changes something (POST, PUT, PATCH, DELETE) must come from
 * this website itself. A browser always sends an Origin header with these, so a
 * page on another site cannot use a visitor's login to add to cart, place an
 * order or change their basket. WooCommerce webhooks are server-to-server and
 * are checked by their signature instead, so they are skipped here.
 */
export function proxy(request: NextRequest) {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/webhooks/")) return NextResponse.next();

  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return forbidden();

  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return forbidden();
  }
  if (originHost !== host) return forbidden();

  // Bodies for this store are small; refuse very large payloads early.
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > 64 * 1024) {
    return NextResponse.json({ ok: false, message: "Request too large." }, { status: 413 });
  }
  return NextResponse.next();
}

function forbidden() {
  return NextResponse.json({ ok: false, message: "Request blocked." }, { status: 403 });
}

export const config = {
  matcher: "/api/:path*",
};
