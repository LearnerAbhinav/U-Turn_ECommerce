import { NextResponse } from "next/server";
import { connection } from "next/server";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";

interface PinResult {
  ok: boolean;
  city?: string;
  state?: string;
  areas?: string[];
}

const memo = new Map<string, PinResult>();

/** Pincode → city and state (India Post data), for auto-filling address forms. */
export async function GET(request: Request) {
  await connection();
  const wait = rateLimit("pincode", clientIp(request), 40, 10 * 60 * 1000);
  if (wait) return tooManyRequests(wait);
  const pin = new URL(request.url).searchParams.get("pin") ?? "";
  if (!/^[1-9]\d{5}$/.test(pin)) return NextResponse.json({ ok: false }, { status: 400 });

  const hit = memo.get(pin);
  if (hit) return NextResponse.json(hit);

  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    const json = (await res.json()) as {
      Status: string;
      PostOffice: { Name: string; District: string; State: string }[] | null;
    }[];
    const offices = json?.[0]?.Status === "Success" ? json[0].PostOffice ?? [] : [];
    const result: PinResult = offices.length
      ? {
          ok: true,
          city: offices[0].District,
          state: offices[0].State,
          areas: offices.slice(0, 8).map((o) => o.Name),
        }
      : { ok: false };
    if (memo.size > 2000) memo.clear();
    memo.set(pin, result);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ ok: false });
  }
}
