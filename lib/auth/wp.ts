import { getServerEnv } from "@/lib/env";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

export interface MembershipInfo {
  is_member: boolean;
  expires_at: string | null;
  threshold: number;
  min_payable: number;
  duration_days: number;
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
