"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useCart } from "@/components/cart/CartProvider";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

export interface Membership {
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

interface AuthResult {
  ok: boolean;
  message?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  membership: Membership | null;
  isMember: boolean;
  isLoading: boolean;
  login: (login: string, password: string) => Promise<AuthResult>;
  register: (name: string, email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { refreshCart } = useCart();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const apply = (data: { user?: AuthUser | null; membership?: Membership | null }) => {
    setUser(data.user ?? null);
    setMembership(data.membership ?? null);
  };

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store", signal: AbortSignal.timeout(20000) });
      apply((await res.json()) as { user: AuthUser | null; membership: Membership | null });
    } catch {
      /* keep current state on network errors */
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store", signal: AbortSignal.timeout(20000) })
      .then((res) => res.json() as Promise<{ user: AuthUser | null; membership: Membership | null }>)
      .then((data) => {
        if (!active) return;
        setUser(data.user ?? null);
        setMembership(data.membership ?? null);
      })
      .catch(() => {
        /* stay logged-out in the UI on network errors */
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const submit = useCallback(
    async (url: string, body: Record<string, string>): Promise<AuthResult> => {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = (await res.json()) as {
          ok: boolean;
          message?: string;
          user?: AuthUser;
          membership?: Membership;
        };
        if (!res.ok || !data.ok) {
          return { ok: false, message: data.message || "Something went wrong." };
        }
        apply(data);
        await refreshCart();
        return { ok: true };
      } catch {
        return { ok: false, message: "Network error. Please try again." };
      }
    },
    [refreshCart]
  );

  const login = useCallback(
    (loginId: string, password: string) =>
      submit("/api/auth/login", { login: loginId, password }),
    [submit]
  );
  const register = useCallback(
    (name: string, email: string, password: string) =>
      submit("/api/auth/register", { name, email, password }),
    [submit]
  );
  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    apply({ user: null, membership: null });
    await refreshCart();
  }, [refreshCart]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      membership,
      isMember: Boolean(membership?.is_member),
      isLoading,
      login,
      register,
      logout,
      refresh,
    }),
    [user, membership, isLoading, login, register, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider.");
  return ctx;
}
