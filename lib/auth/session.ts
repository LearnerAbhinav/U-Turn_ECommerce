import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { CART_COOKIE_NAME } from "@/lib/cocart/client";

export const SESSION_COOKIE_NAME = "uturn_session";
const THIRTY_DAYS_SECONDS = 60 * 60 * 24 * 30;

export async function getSessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE_NAME)?.value ?? null;
}

const baseCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export function sessionCookie(token: string) {
  return {
    name: SESSION_COOKIE_NAME,
    value: token,
    ...baseCookie,
    maxAge: THIRTY_DAYS_SECONDS,
  };
}

export function clearSessionCookies(response: NextResponse) {
  response.cookies.set({ name: SESSION_COOKIE_NAME, value: "", ...baseCookie, maxAge: 0 });
  response.cookies.set({ name: CART_COOKIE_NAME, value: "", ...baseCookie, maxAge: 0 });
}
