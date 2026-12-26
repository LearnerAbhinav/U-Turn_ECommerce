import { getServerEnv } from "@/lib/env";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

export interface MembershipInfo {
  is_member: boolean;
  /** When the member joined the ₹99 plan (ISO), if known. */
  since?: string | null;
  /** Only old 30-day memberships expire; the ₹99 plan has no end date. */
  expires_at: string | null;
  fee?: number;
  /** ₹99 refund still to come, one entry per upcoming order (e.g. [25, 25, 24]). */
  credits_left?: number[];
  credit_total?: number;
  /** Rupees that will come off the next order. */
  next_credit?: number;
  /** Joined, but the ₹99 refund starts after the joining order is delivered. */
  credit_pending?: boolean;
  /** Monthly basket minimum at member prices. */
  min_payable: number;
}

export interface WpAuthResult {
  ok: boolean;
  status: number;
  message?: string;
  data?: {
    token?: string;
    user: AuthUser;
    membership: MembershipInfo;
  };
  url?: string;
}

/** Calls the uturn/v1 endpoints exposed by the uturn-green-member plugin. */
export async function wpUturn(
  path: string,
  options: { method?: "GET" | "POST" | "PUT"; body?: unknown; token?: string | null } = {}
): Promise<WpAuthResult> {
  const base = getServerEnv().WC_BASE_URL.replace(/\/+$/, "");
  try {
    const res = await fetch(`${base}/wp-json/uturn/v1${path}`, {
      method: options.method ?? "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const json = (await res.json().catch(() => null)) as
      | (WpAuthResult["data"] & { message?: string; url?: string })
      | null;
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        message:
          json?.message ||
          (res.status >= 500
            ? "Our store server is busy right now. Please try again in a minute."
            : "Something went wrong. Please try again."),
      };
    }
    return { ok: true, status: res.status, data: json ?? undefined, url: json?.url };
  } catch {
    return {
      ok: false,
      status: 503,
      message: "Unable to reach the store right now. Please try again.",
    };
  }
}
