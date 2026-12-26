import { NextResponse, connection } from "next/server";
import { getMembershipConfig } from "@/lib/membership/config";

/** Public: what the Green Member opt-in card needs (fee, product id, refund plan). */
export async function GET() {
  await connection(); // always answer per request, never a build-time copy
  const config = await getMembershipConfig();
  return NextResponse.json({ ok: true, ...config });
}
