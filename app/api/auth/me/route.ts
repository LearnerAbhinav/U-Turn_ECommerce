import { NextResponse } from "next/server";
import { wpUturn } from "@/lib/auth/wp";
import { clearSessionCookies, getSessionToken } from "@/lib/auth/session";

export async function GET() {
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ ok: true, user: null, membership: null });

  const result = await wpUturn("/auth/me", { token });
  if (result.ok && result.data) {
    return NextResponse.json({ ok: true, user: result.data.user, membership: result.data.membership });
  }
  const response = NextResponse.json({ ok: true, user: null, membership: null });
  // Only drop the session when the token itself was rejected, not on a network blip.
  if (result.status === 401 || result.status === 403) clearSessionCookies(response);
  return response;
}
