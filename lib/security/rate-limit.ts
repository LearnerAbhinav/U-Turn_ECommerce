/**
 * Small in-memory rate limiter (per server instance).
 *
 * Stops simple brute-force and spam (password guessing, fake sign-ups,
 * order flooding). On a multi-instance host each instance counts on its own,
 * so this is a first line of defence; WordPress (Wordfence) is the second.
 */

type Bucket = { count: number; resetAt: number };

type GlobalWithBuckets = typeof globalThis & { __uturnRateBuckets?: Map<string, Bucket> };
const g = globalThis as GlobalWithBuckets;
const buckets: Map<string, Bucket> = g.__uturnRateBuckets ?? (g.__uturnRateBuckets = new Map());

/**
 * Client IP as set by the hosting platform. On Vercel, x-real-ip and
 * x-forwarded-for are written by Vercel itself, so visitors cannot fake them.
 */
export function clientIp(request: Request): string {
  const h = request.headers;
  const fwd = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return h.get("x-real-ip") || fwd || "unknown";
}

/**
 * Returns null when allowed, or the number of seconds to wait when blocked.
 * @param name   what is being limited, e.g. "login"
 * @param key    who is being limited, e.g. the client IP
 * @param limit  how many attempts are allowed in the window
 * @param windowMs  window length in milliseconds
 */
export function rateLimit(name: string, key: string, limit: number, windowMs: number): number | null {
  const now = Date.now();
  const id = `${name}:${key}`;
  const b = buckets.get(id);
  if (!b || b.resetAt <= now) {
    buckets.set(id, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 20000) sweep(now);
    return null;
  }
  b.count += 1;
  if (b.count > limit) return Math.max(1, Math.ceil((b.resetAt - now) / 1000));
  return null;
}

function sweep(now: number) {
  for (const [id, b] of buckets) if (b.resetAt <= now) buckets.delete(id);
}

/** Standard 429 JSON body + Retry-After header. */
export function tooManyRequests(retryAfterSec: number, message = "Too many attempts. Please wait a few minutes and try again.") {
  return new Response(JSON.stringify({ ok: false, code: "RATE_LIMITED", message }), {
    status: 429,
    headers: { "Content-Type": "application/json", "Retry-After": String(retryAfterSec) },
  });
}
