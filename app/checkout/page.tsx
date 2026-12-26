"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Check, Lock } from "lucide-react";
import { formatInr } from "@/lib/format";
import { useCart } from "@/components/cart/CartProvider";
import { useAuth } from "@/components/auth/AuthProvider";
import { GreenMemberOptIn } from "@/components/membership/GreenMemberOptIn";
import { useMembershipConfig } from "@/components/membership/useMembershipConfig";

type Done = { orderNumber: string };

const inputCls =
  "w-full min-h-[50px] rounded-xl border border-border-soft bg-surface px-4 py-3 text-base text-earth placeholder:text-earth-muted/80 focus:border-forest focus:outline-none focus:ring-4 focus:ring-forest/15";

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold text-earth">
        {label}
      </label>
      {children}
    </div>
  );
}

function Steps({ current }: { current: 1 | 2 }) {
  const steps = ["Cart", "Delivery", "Done"];
  return (
    <ol className="flex items-center gap-3 text-sm" aria-label="Checkout progress">
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={s} className="flex items-center gap-2">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full border border-forest text-xs font-bold ${
                done || active ? "bg-forest text-cream" : "bg-surface text-forest"
              }`}
            >
              {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : i + 1}
            </span>
            <span className={active ? "font-bold text-earth" : "font-medium text-earth-muted"} aria-current={active ? "step" : undefined}>
              {s}
            </span>
            {i < steps.length - 1 && <span className="h-px w-8 bg-forest/40" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}

export default function CheckoutPage() {
  const { cart, isLoading: cartLoading } = useCart();
  const { user, isLoading: authLoading, isMember, membership } = useAuth();
  const membershipConfig = useMembershipConfig();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form.entries());
    try {
      const res = await fetch("/api/checkout/place", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.code === "LOGIN_REQUIRED") {
          router.push("/login?next=/checkout");
          return;
        }
        setError(data.message || "Order could not be placed.");
        return;
      }
      setDone({ orderNumber: data.orderNumber });
      window.scrollTo({ top: 0 });
    } catch {
      setError("Network issue. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14 text-center sm:px-6 sm:py-20">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-forest text-cream shadow-sm">
          <Check className="h-10 w-10" aria-hidden="true" />
        </div>
        <h1 className="mt-6 font-heading text-5xl font-light text-earth sm:text-6xl">Order placed</h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-earth-muted" role="status">
          Your order <strong className="text-earth">#{done.orderNumber}</strong> is confirmed. You will pay in cash on delivery.
        </p>
        <ol className="mt-10 grid grid-cols-1 gap-4 text-left sm:grid-cols-3">
          {[
            ["We confirm", "You get an order confirmation."],
            ["Packed with care", "Your staples are packed for dispatch."],
            ["Delivered", "Pay in cash when it arrives."],
          ].map(([t, b], i) => (
            <li key={t} className="rounded-2xl bg-cream-deep p-5">
              <span className="font-heading text-4xl font-light text-forest">{i + 1}</span>
              <p className="mt-1 font-semibold text-earth">{t}</p>
              <p className="mt-1 text-sm text-earth-muted">{b}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/shop" className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-forest px-6 text-sm font-semibold text-cream hover:bg-forest-hover">
            Continue shopping
          </Link>
          <Link href="/account" className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-forest px-6 text-sm font-semibold text-forest hover:bg-forest-soft">
            View my orders
          </Link>
        </div>
      </div>
    );
  }

  // Wait for the cart (and login) to load before deciding anything, so the page never flashes "empty".
  if ((cartLoading && cart.items.length === 0) || (authLoading && cart.items.length > 0)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center text-earth-muted" role="status">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-forest/20 border-t-forest" aria-hidden="true" />
        <p className="mt-4 text-sm">Loading checkout…</p>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-heading text-4xl font-light text-earth">Your cart is empty</h1>
        <Link href="/shop" className="mt-6 inline-flex min-h-[48px] items-center rounded-xl bg-forest px-6 text-sm font-semibold text-cream hover:bg-forest-hover">
          Go to shop
        </Link>
      </div>
    );
  }

  if (authLoading) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center text-earth-muted" role="status">
        Loading checkout…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14 sm:py-20">
        <div className="rounded-3xl bg-cream-deep p-8 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-forest text-cream">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-heading text-4xl font-light text-earth">Log in to place your order</h1>
          <p className="mt-3 text-base leading-relaxed text-earth-muted">
            Your cart is saved. Log in or create a free account so you can track your orders and get Green Member prices.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/login?next=/checkout"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-forest px-6 text-sm font-semibold text-cream hover:bg-forest-hover"
            >
              Log in
            </Link>
            <Link
              href="/login?mode=register&next=/checkout"
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-forest px-6 text-sm font-semibold text-forest hover:bg-forest-soft"
            >
              Create account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const hasMembershipInCart = cart.items.some((i) => i.productId === membershipConfig.productId);
  // ₹99 refund credit: worked out by the store when the order is placed; shown here as an estimate.
  const credit = isMember && !hasMembershipInCart ? Math.min(membership?.next_credit ?? 0, cart.total || cart.subtotal) : 0;
  const creditIndex = (membershipConfig.creditSchedule.length - (membership?.credits_left?.length ?? 0)) + 1;
  const total = Math.max(0, (cart.total || cart.subtotal) - credit);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-8 pb-32 sm:px-6 lg:px-8 lg:pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Steps current={1} />
        <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest">
          <Lock className="h-4 w-4" aria-hidden="true" /> Secure checkout
        </p>
      </div>
      <h1 className="mt-6 font-heading text-4xl font-light text-earth sm:text-5xl">Delivery details</h1>

      <form onSubmit={onSubmit} className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12" noValidate={false}>
        <div className="space-y-5 rounded-3xl border border-border-soft bg-surface p-5 sm:p-8 lg:col-span-7">
          <Field id="co-name" label="Full name">
            <input id="co-name" name="name" required autoComplete="name" className={inputCls} />
          </Field>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field id="co-phone" label="Mobile number">
              <input id="co-phone" name="phone" required inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{9}" title="10-digit mobile number" placeholder="10-digit mobile" className={inputCls} />
            </Field>
            <Field id="co-email" label="Email (optional)">
              <input id="co-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" defaultValue={user.email} className={inputCls} />
            </Field>
          </div>
          <Field id="co-address" label="Address (house, street, area)">
            <textarea id="co-address" name="address1" required rows={3} autoComplete="street-address" className={inputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <Field id="co-city" label="City">
              <input id="co-city" name="city" required autoComplete="address-level2" className={inputCls} />
            </Field>
            <Field id="co-state" label="State">
              <input id="co-state" name="state" required autoComplete="address-level1" className={inputCls} />
            </Field>
            <div className="col-span-2 sm:col-span-1">
              <Field id="co-pin" label="Pincode">
                <input id="co-pin" name="pincode" required inputMode="numeric" autoComplete="postal-code" pattern="[0-9]{6}" title="6-digit pincode" className={inputCls} />
              </Field>
            </div>
          </div>

          <fieldset className="space-y-3 pt-2">
            <legend className="font-heading text-2xl text-earth">Payment</legend>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-forest bg-forest-soft p-4">
              <input type="radio" name="payment" value="cod" defaultChecked className="mt-1 h-5 w-5 accent-[#1f3d2b]" />
              <span>
                <span className="block font-semibold text-earth">Cash on Delivery</span>
                <span className="block text-sm text-earth-muted">Pay in cash when your order arrives.</span>
              </span>
            </label>
            <label className="flex cursor-not-allowed items-start gap-3 rounded-2xl border border-border-soft bg-surface p-4 opacity-60">
              <input type="radio" name="payment" value="online" disabled className="mt-1 h-5 w-5" />
              <span>
                <span className="block font-semibold text-earth">Pay online (UPI, cards, netbanking)</span>
                <span className="block text-sm text-earth-muted">Coming soon with Razorpay.</span>
              </span>
            </label>
          </fieldset>

          {error && (
            <p role="alert" className="rounded-xl border border-[#a8321f]/40 bg-[#a8321f]/5 px-4 py-3 text-sm font-semibold text-[#a8321f]">
              {error}
            </p>
          )}
        </div>

        <aside className="h-fit space-y-4 rounded-3xl border border-border-soft bg-surface p-5 sm:p-7 lg:sticky lg:top-28 lg:col-span-5">
          <h2 className="font-heading text-2xl text-earth">Order summary</h2>
          <GreenMemberOptIn compact />
          <ul className="space-y-2.5 text-sm">
            {cart.items.map((item) => (
              <li key={item.itemKey} className="flex justify-between gap-3">
                <span className="text-earth">
                  {item.productId === membershipConfig.productId ? "Green Member joining fee" : item.name}{" "}
                  <span className="text-earth-muted">× {item.quantity}</span>
                </span>
                <span className="font-semibold text-earth">{formatInr(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-border-soft pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-earth-muted">Subtotal</dt><dd className="font-semibold">{formatInr(cart.subtotal)}</dd></div>
            {credit > 0 && (
              <div className="flex justify-between text-forest">
                <dt>Green Member {formatInr(membership?.fee ?? membershipConfig.fee)} refund ({creditIndex} of {membershipConfig.creditSchedule.length})</dt>
                <dd className="font-semibold">-{formatInr(credit)}</dd>
              </div>
            )}
            <div className="flex justify-between"><dt className="text-earth-muted">Shipping &amp; GST</dt><dd className="text-earth-muted">As per order</dd></div>
          </dl>
          <div className="flex items-baseline justify-between border-t border-border-soft pt-4">
            <span className="font-semibold text-earth">Total (COD)</span>
            <span className="font-heading text-3xl text-forest">{formatInr(total)}</span>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="hidden min-h-[52px] w-full items-center justify-center rounded-xl bg-forest px-5 text-base font-semibold text-cream hover:bg-forest-hover disabled:opacity-60 lg:inline-flex"
          >
            {submitting ? "Placing order..." : "Place order (Cash on Delivery)"}
          </button>
          <p className="text-xs leading-relaxed text-earth-muted">
            By placing this order you agree to our{" "}
            <Link href="/policies/terms" className="underline">Terms</Link> and{" "}
            <Link href="/policies/refund" className="underline">Refund Policy</Link>.
          </p>
        </aside>

        {/* Mobile / tablet sticky action bar */}
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-border-soft bg-surface px-4 py-3 shadow-[0_-6px_16px_rgba(43,33,24,0.08)] lg:hidden">
          <div className="shrink-0">
            <p className="text-xs text-earth-muted">Total (COD)</p>
            <p className="text-lg font-bold text-forest">{formatInr(total)}</p>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[50px] flex-1 items-center justify-center rounded-xl bg-forest px-4 text-base font-semibold text-cream disabled:opacity-60"
          >
            {submitting ? "Placing order..." : "Place order"}
          </button>
        </div>
      </form>
    </div>
  );
}
