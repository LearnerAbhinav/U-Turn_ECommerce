import crypto from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";

function verifyWooSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!secret || !signatureHeader) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("base64");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signatureHeader.trim(), "utf8");

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export async function POST(request: Request) {
  const env = getServerEnv();
  const rawBody = await request.text();
  const signature = request.headers.get("x-wc-webhook-signature");
  const topic = request.headers.get("x-wc-webhook-topic") ?? "";

  // WooCommerce sends an initial ping when saving a webhook (e.g. "webhook_id=123")
  if (!signature && rawBody.startsWith("webhook_id=")) {
    return NextResponse.json({ ok: true, ping: true });
  }

  if (!env.WC_WEBHOOK_SECRET) {
    return NextResponse.json(
      { ok: false, error: "Webhook secret is not configured." },
      { status: 503 }
    );
  }

  if (!verifyWooSignature(rawBody, signature, env.WC_WEBHOOK_SECRET)) {
    return NextResponse.json(
      { ok: false, error: "Invalid webhook signature." },
      { status: 401 }
    );
  }

  let payload: { slug?: string } | null = null;
  try {
    payload = JSON.parse(rawBody) as { slug?: string };
  } catch {
    payload = null;
  }

  revalidateTag("products", "max");
  revalidateTag("categories", "max");
  if (payload?.slug) {
    revalidateTag(`product-${payload.slug}`, "max");
  }

  return NextResponse.json({
    ok: true,
    revalidated: true,
    topic: topic || "unknown",
  });
}
