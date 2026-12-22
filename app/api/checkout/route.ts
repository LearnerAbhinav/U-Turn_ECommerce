import { NextResponse } from "next/server";

/** Old WooCommerce handoff ko band kiya: checkout ab website par hai. */
export async function GET(request: Request) {
  return NextResponse.redirect(new URL("/checkout", request.url));
}
