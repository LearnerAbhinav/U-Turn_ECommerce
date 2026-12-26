"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Leaf } from "lucide-react";
import { formatInr } from "@/lib/format";
import { memberMinimumShortfall, summarizeCartPricing } from "@/lib/cart-pricing";
import { useAuth } from "@/components/auth/AuthProvider";
import { useCart } from "@/components/cart/CartProvider";
import { useMembershipConfig } from "./useMembershipConfig";

const OPT_OUT_KEY = "ut_gm_optout";

function readOptOut(): boolean {
  try {
    return window.sessionStorage.getItem(OPT_OUT_KEY) === "1";
  } catch {
    return false;
  }
}

function writeOptOut(value: boolean) {
  try {
    if (value) window.sessionStorage.setItem(OPT_OUT_KEY, "1");
    else window.sessionStorage.removeItem(OPT_OUT_KEY);
  } catch {
    /* storage unavailable: choice lasts for this page only */
  }
}

/**
 * Optional Green Member offer shown in the cart and at checkout.
 * Shoppers choose "Yes" (adds the ₹99 membership, member prices apply) or
 * "No thanks" (nothing changes). Nobody is pushed into it.
 */
export function GreenMemberOptIn({ compact = false }: { compact?: boolean }) {
  const { cart, addItem, removeItem, isMutating } = useCart();
  const { isMember, isLoading } = useAuth();
  const config = useMembershipConfig();
  const pricing = summarizeCartPricing(cart, isMember, config.productId);
  // Safe to read on first render: the card renders nothing until auth has loaded on the client.
  const [optedOut, setOptedOut] = useState(() => typeof window !== "undefined" && readOptOut());

  if (isLoading || !config.productId || pricing.productCount === 0) return null;

  // Green Member orders need the minimum (at member prices).
  const shortfall = memberMinimumShortfall(
    summarizeCartPricing(cart, true, config.productId),
    config.basketMin
  );
  const progress = Math.min(100, (pricing.payableSubtotal / config.basketMin) * 100);
  const minimumNote = (tone: "dark" | "light") =>
    shortfall > 0 ? (
      <div className="mt-3">
        <div className={`h-1.5 overflow-hidden rounded-full ${tone === "dark" ? "bg-forest/15" : "bg-cream-deep"}`}>
          <div className="h-full rounded-full bg-leaf" style={{ width: `${progress}%` }} />
        </div>
        <p className={`mt-1.5 text-xs font-semibold ${tone === "dark" ? "text-forest" : "text-earth"}`}>
          Green Member orders start at {formatInr(config.basketMin)}. Add {formatInr(shortfall)} more.{" "}
          <Link href="/basket" className="underline underline-offset-2">
            Plan your basket
          </Link>
        </p>
      </div>
    ) : null;

  // Existing members: only the minimum matters.
  if (isMember) {
    return shortfall > 0 ? (
      <div className={`rounded-2xl border border-turmeric/40 bg-turmeric-soft ${compact ? "p-3.5" : "p-4"}`}>
        <p className="text-sm font-semibold text-earth">Member prices need a {formatInr(config.basketMin)} order</p>
        {minimumNote("light")}
      </div>
    ) : null;
  }

  const refundText = config.creditSchedule.map((c) => formatInr(c)).join(" + ");
  const orders = config.creditSchedule.length;

  // Opted in: confirm and allow undo.
  if (pricing.membershipItem) {
    const item = pricing.membershipItem;
    return (
      <div className={`rounded-2xl border border-forest/30 bg-forest-soft ${compact ? "p-3.5" : "p-5"}`}>
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest text-cream">
            <Check className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 text-sm text-forest">
            <p className="font-semibold">Green Member added ({formatInr(item.lineTotal || config.fee)})</p>
            <p className={`mt-1 leading-relaxed text-forest/85 ${compact ? "text-xs" : ""}`}>
              {pricing.greenSaving > 0 && <>Member prices applied: you save {formatInr(pricing.greenSaving)} today. </>}
              Your {formatInr(config.fee)} comes back as {refundText} off your next {orders} orders.
            </p>
            {minimumNote("dark")}
            <button
              type="button"
              disabled={isMutating}
              onClick={() => void removeItem(item.itemKey)}
              className="mt-2 text-xs font-semibold text-forest underline underline-offset-2 hover:text-forest-hover disabled:opacity-50"
            >
              Remove membership
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Said "No thanks": keep a quiet way back.
  if (optedOut) {
    return (
      <p className="text-xs text-earth-muted">
        Shopping without membership.{" "}
        <button
          type="button"
          onClick={() => {
            writeOptOut(false);
            setOptedOut(false);
          }}
          className="font-semibold text-forest underline underline-offset-2"
        >
          Become a Green Member for {formatInr(config.fee)}
        </button>
      </p>
    );
  }

  return (
    <div className={`rounded-2xl border border-forest/25 bg-surface shadow-2xs ${compact ? "p-3.5" : "p-5"}`}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest-soft text-forest">
          <Leaf className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={`font-heading font-semibold text-earth ${compact ? "text-base" : "text-lg"}`}>
            Become a Green Member for {formatInr(config.fee)}?
          </p>
          <ul className={`mt-2 space-y-1 text-earth-muted ${compact ? "text-xs" : "text-sm"}`}>
            {pricing.greenSaving > 0 && (
              <li>
                · Save <span className="font-semibold text-forest">{formatInr(pricing.greenSaving)}</span> on this order with member prices
              </li>
            )}
            <li>· Your own monthly basket (from {formatInr(config.basketMin)}), delivered on the date you choose</li>
            <li>
              · Get your {formatInr(config.fee)} back: {refundText} off your next {orders} orders
            </li>
          </ul>
          {minimumNote("light")}
          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              disabled={isMutating}
              onClick={() => void addItem({ id: config.productId as number, quantity: 1, openDrawer: false })}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-forest px-4 text-sm font-semibold text-cream hover:bg-forest-hover disabled:opacity-50"
            >
              Yes, make me a Green Member
            </button>
            <button
              type="button"
              onClick={() => {
                writeOptOut(true);
                setOptedOut(true);
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-border-soft px-4 text-sm font-semibold text-earth hover:bg-cream-deep"
            >
              No thanks, continue
            </button>
          </div>
          <Link
            href="/green-member"
            className="mt-2.5 inline-block text-xs font-semibold text-forest underline underline-offset-2"
          >
            See all Green Member benefits
          </Link>
        </div>
      </div>
    </div>
  );
}
