"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { lookupPincode } from "@/lib/pincode/lookup";
import { Check, Leaf, Lock, Minus, Plus, ShieldCheck, Trash2, Truck } from "lucide-react";
import { QuickAdd } from "@/components/checkout/QuickAdd";
import { SafeImage } from "@/components/visual/SafeImage";
import { PantryPack, packKindFor } from "@/components/visual/PantryPack";
import { formatInr } from "@/lib/format";
import { siteConfig } from "@/config/site";
import { memberMinimumShortfall, summarizeCartPricing } from "@/lib/cart-pricing";
import { useCart } from "@/components/cart/CartProvider";
import { useAuth } from "@/components/auth/AuthProvider";
import { GreenMemberOptIn } from "@/components/membership/GreenMemberOptIn";
import { useMembershipConfig } from "@/components/membership/useMembershipConfig";

type Done = { orderNumber: string; joined: boolean };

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

function SectionTitle({ n, title, hint }: { n: number; title: string; hint?: string }) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-sm font-bold text-cream">{n}</span>
      <div>
        <h2 className="font-heading text-xl leading-tight text-earth sm:text-2xl">{title}</h2>
        {hint && <p className="text-xs text-earth-muted">{hint}</p>}
      </div>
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

interface SavedAddress {
  name: string;
  phone: string;
  address1: string;
  city: string;
  state: string;
  pincode: string;
}

export default function CheckoutPage() {
  const { cart, isLoading: cartLoading, refreshCart, errorMessage: cartError, updateItemQuantity, removeItem, isMutating } = useCart();
  const { user, isLoading: authLoading, isMember, membership, refresh: refreshAuth } = useAuth();
  const [slow, setSlow] = useState(false);
  const waiting = (cartLoading && cart.items.length === 0) || (authLoading && cart.items.length > 0);
  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(t);
  }, [waiting]);
  const membershipConfig = useMembershipConfig();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  // Saved address: fill the form from the customer's last order / profile.
  const formRef = useRef<HTMLFormElement>(null);
  const applied = useRef(false);
  const autoFilled = useRef({ city: "", state: "" });
  const [saved, setSaved] = useState<SavedAddress | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  const [pinNote, setPinNote] = useState<string | null>(null);
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    fetch("/api/account", { cache: "no-store", signal: AbortSignal.timeout(15000) })
      .then((r) => r.json())
      .then((d) => {
        if (active && d?.ok && d.profile?.addressParts) setSaved(d.profile.addressParts as SavedAddress);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [userId]);
  useEffect(() => {
    const f = formRef.current;
    if (!f || !saved || applied.current) return;
    applied.current = true;
    const values: Record<string, string> = {
      name: saved.name,
      phone: saved.phone,
      address1: saved.address1,
      city: saved.city,
      state: saved.state,
      pincode: saved.pincode,
    };
    let any = false;
    for (const [name, value] of Object.entries(values)) {
      const el = f.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null;
      if (el && !el.value && value) {
        el.value = value;
        any = true;
      }
    }
    if (any && saved.address1) setPrefilled(true);
    // Runs again once the form appears (it waits for the cart and login).
  }, [saved, waiting, cart.items.length]);

  async function onPincode(pin: string) {
    const f = formRef.current;
    if (!f || pin.length !== 6) {
      setPinNote(null);
      return;
    }
    const hit = await lookupPincode(pin);
    if (!hit) {
      setPinNote("We couldn't find this pincode. Please check it, or fill city and state yourself.");
      return;
    }
    setPinNote(null);
    for (const key of ["city", "state"] as const) {
      const el = f.elements.namedItem(key) as HTMLInputElement | null;
      // Don't overwrite what the customer typed themselves.
      if (el && (!el.value || el.value === autoFilled.current[key])) {
        el.value = hit[key];
        autoFilled.current[key] = hit[key];
      }
    }
  }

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
      setDone({ orderNumber: data.orderNumber, joined: cart.items.some((i) => i.productId === membershipConfig.productId) });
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
        {done.joined && (
          <div className="mt-10 rounded-3xl bg-forest p-6 text-left text-cream sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-turmeric">Welcome, Green Member</p>
              <p className="mt-1.5 font-heading text-2xl">Now set up your monthly basket</p>
              <p className="mt-1 text-sm text-cream/85">Pick your staples (from {formatInr(membershipConfig.basketMin)}) and a delivery date. It comes every month.</p>
            </div>
            <Link href="/basket" className="mt-4 inline-flex min-h-[48px] shrink-0 items-center rounded-xl bg-turmeric px-6 text-sm font-bold text-earth hover:bg-[#e8b32e] sm:mt-0">
              Set up my basket
            </Link>
          </div>
        )}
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
  if (waiting) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center text-earth-muted" role="status">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-forest/20 border-t-forest" aria-hidden="true" />
        <p className="mt-4 text-sm">Loading checkout…</p>
        {slow && <p className="mt-2 text-xs">Our store server is a little slow right now. This can take a few more seconds.</p>}
      </div>
    );
  }

  // The store did not answer: say so and offer a retry instead of an empty cart.
  if (cart.items.length === 0 && cartError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-heading text-3xl font-light text-earth sm:text-4xl">We could not load your cart</h1>
        <p className="mt-3 text-sm text-earth-muted">{cartError}</p>
        <button
          type="button"
          onClick={() => {
            setSlow(false);
            void refreshCart();
            void refreshAuth();
          }}
          className="mt-6 inline-flex min-h-[48px] items-center rounded-xl bg-forest px-6 text-sm font-semibold text-cream hover:bg-forest-hover"
        >
          Try again
        </button>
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
  const codFee = siteConfig.commerce.codFeeInr;
  const total = Math.max(0, (cart.total || cart.subtotal) - credit) + codFee;

  const products = cart.items.filter((i) => i.productId !== membershipConfig.productId);
  const shortfall = memberMinimumShortfall(
    summarizeCartPricing(cart, isMember, membershipConfig.productId),
    membershipConfig.basketMin
  );
  const blocked = submitting || shortfall > 0;
  const membershipLine = cart.items.find((i) => i.productId === membershipConfig.productId);
  const productCount = products.reduce((n, i) => n + i.quantity, 0);

  const card = "rounded-3xl border border-border-soft bg-surface p-5 shadow-2xs sm:p-7";

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 pb-32 sm:px-6 lg:px-8 lg:pb-16">
      {/* Centered header */}
      <div className="flex flex-col items-center text-center">
        <Steps current={1} />
        <h1 className="mt-6 font-heading text-4xl font-light text-earth sm:text-5xl">Checkout</h1>
        <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-forest">
          <Lock className="h-4 w-4" aria-hidden="true" /> Secure checkout · Cash on Delivery
        </p>
      </div>

      <form ref={formRef} onSubmit={onSubmit} className="mt-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:gap-8" noValidate={false}>
        {/* Left: details */}
        <div className="space-y-6">
          <section className={card} aria-labelledby="co-contact">
            <SectionTitle n={1} title="Contact" hint="We call this number to confirm delivery." />
            <div className="space-y-5">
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
            </div>
          </section>

          <section className={card}>
            <SectionTitle n={2} title="Delivery address" />
            {prefilled && (
              <p className="-mt-2 mb-4 flex items-center gap-2 rounded-xl bg-leaf-soft px-3 py-2 text-xs font-semibold text-leaf-ink">
                <Check className="h-4 w-4" aria-hidden="true" /> We filled your saved address. Change anything you need.
              </p>
            )}
            <div className="space-y-5">
              <Field id="co-address" label="Address (house, street, area)">
                <textarea id="co-address" name="address1" required rows={3} autoComplete="street-address" className={inputCls} />
              </Field>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <Field id="co-pin" label="Pincode">
                  <input
                    id="co-pin"
                    name="pincode"
                    required
                    inputMode="numeric"
                    maxLength={6}
                    autoComplete="postal-code"
                    pattern="[0-9]{6}"
                    title="6-digit pincode"
                    placeholder="6 digits"
                    onChange={(e) => {
                      const v = e.currentTarget.value.replace(/\D/g, "").slice(0, 6);
                      if (v !== e.currentTarget.value) e.currentTarget.value = v;
                      void onPincode(v);
                    }}
                    className={inputCls}
                  />
                </Field>
                <Field id="co-city" label="City">
                  <input id="co-city" name="city" required autoComplete="address-level2" className={inputCls} />
                </Field>
                <Field id="co-state" label="State">
                  <input id="co-state" name="state" required autoComplete="address-level1" className={inputCls} />
                </Field>
              </div>
              {pinNote ? (
                <p className="text-xs font-semibold text-turmeric">{pinNote}</p>
              ) : (
                <p className="text-xs text-earth-muted">Type your pincode and we fill city and state for you.</p>
              )}
            </div>
          </section>

          <section className={card}>
            <SectionTitle n={3} title="Payment" />
            <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <legend className="sr-only">Payment method</legend>
              <label className="flex h-full cursor-pointer items-start gap-3 rounded-2xl border-2 border-forest bg-forest-soft p-4">
                <input type="radio" name="payment" value="cod" defaultChecked className="mt-1 h-5 w-5 accent-[#1f3d2b]" />
                <span>
                  <span className="block font-semibold text-earth">Cash on Delivery</span>
                  <span className="block text-sm text-earth-muted">
                    Pay when your order arrives.{codFee > 0 ? ` + ${formatInr(codFee)} COD charges.` : ""}
                  </span>
                </span>
              </label>
              <label className="flex h-full cursor-not-allowed items-start gap-3 rounded-2xl border border-border-soft bg-cream p-4 opacity-60">
                <input type="radio" name="payment" value="online" disabled className="mt-1 h-5 w-5" />
                <span>
                  <span className="block font-semibold text-earth">Pay online</span>
                  <span className="block text-sm text-earth-muted">UPI and cards, coming soon.</span>
                </span>
              </label>
            </fieldset>
          </section>

          {error && (
            <p role="alert" className="rounded-xl border border-[#a8321f]/40 bg-[#a8321f]/5 px-4 py-3 text-sm font-semibold text-[#a8321f]">
              {error}
            </p>
          )}
        </div>

        {/* Right: summary */}
        <aside className={`${card} space-y-5 lg:sticky lg:top-28`}>
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl text-earth sm:text-2xl">Order summary</h2>
            <span className="rounded-full bg-cream-deep px-3 py-1 text-xs font-semibold text-earth-muted">
              {productCount} {productCount === 1 ? "item" : "items"}
            </span>
          </div>

          <ul className="divide-y divide-border-soft">
            {products.map((item) => {
              const size = Object.values(item.variation ?? {}).filter(Boolean).join(" · ");
              return (
                <li key={item.itemKey} className="flex items-start gap-4 py-3.5 first:pt-0">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-border-soft bg-cream-deep">
                    {item.image ? (
                      <SafeImage
                        src={item.image}
                        alt=""
                        fill
                        sizes="64px"
                        className="object-cover"
                        fallback={<PantryPack kind={packKindFor(item.name)} className="h-full w-full p-1.5" shadow={false} />}
                      />
                    ) : (
                      <PantryPack kind={packKindFor(item.name)} className="h-full w-full p-1.5" shadow={false} />
                    )}
                    <span className="absolute -top-0 right-0 flex h-5 min-w-5 items-center justify-center rounded-bl-lg bg-forest px-1 text-[11px] font-bold text-cream">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-semibold text-earth">{item.name}</p>
                    <p className="text-xs text-earth-muted">
                      {size ? `${size} · ` : ""}
                      {formatInr(item.unitPrice)} each
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="inline-flex items-center rounded-lg border border-border-soft bg-cream">
                        <button
                          type="button"
                          disabled={isMutating || item.quantity <= Math.max(1, item.minPurchase)}
                          onClick={() => void updateItemQuantity(item.itemKey, item.quantity - 1)}
                          aria-label={`Fewer ${item.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-earth disabled:opacity-35"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold text-earth" aria-live="polite">{item.quantity}</span>
                        <button
                          type="button"
                          disabled={isMutating || item.quantity >= item.maxPurchase}
                          onClick={() => void updateItemQuantity(item.itemKey, item.quantity + 1)}
                          aria-label={`More ${item.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center text-earth disabled:opacity-35"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={isMutating}
                        onClick={() => void removeItem(item.itemKey)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-earth-muted hover:bg-cream-deep hover:text-earth disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Remove
                      </button>
                    </div>
                  </div>
                  <p className="shrink-0 self-start pt-0.5 text-sm font-bold text-earth">{formatInr(item.lineTotal)}</p>
                </li>
              );
            })}
            {membershipLine && (
              <li className="flex items-center gap-4 py-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-leaf-soft text-leaf">
                  <Leaf className="h-7 w-7" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-earth">Green Member joining fee</p>
                  <p className="text-xs text-earth-muted">Comes back over your next {membershipConfig.creditSchedule.length} orders</p>
                </div>
                <p className="shrink-0 text-sm font-bold text-earth">{formatInr(membershipLine.lineTotal)}</p>
              </li>
            )}
          </ul>

          <GreenMemberOptIn compact />
          <QuickAdd shortfall={shortfall} memberPrices={isMember || Boolean(membershipLine)} />

          <dl className="space-y-2.5 border-t border-border-soft pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-earth-muted">Subtotal</dt><dd className="font-semibold text-earth">{formatInr(cart.subtotal)}</dd></div>
            {credit > 0 && (
              <div className="flex justify-between text-forest">
                <dt>Green Member {formatInr(membership?.fee ?? membershipConfig.fee)} refund ({creditIndex} of {membershipConfig.creditSchedule.length})</dt>
                <dd className="font-semibold">-{formatInr(credit)}</dd>
              </div>
            )}
            {codFee > 0 && (
              <div className="flex justify-between">
                <dt className="text-earth-muted">Cash on Delivery charges</dt>
                <dd className="font-semibold text-earth">{formatInr(codFee)}</dd>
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
            disabled={blocked}
            className="hidden min-h-[52px] w-full items-center justify-center rounded-xl bg-forest px-5 text-base font-semibold text-cream hover:bg-forest-hover disabled:opacity-60 lg:inline-flex"
          >
            {submitting ? "Placing order..." : shortfall > 0 ? `Add ${formatInr(shortfall)} more` : "Place order (Cash on Delivery)"}
          </button>
          <ul className="grid grid-cols-3 gap-2 text-center text-[11px] font-medium text-earth-muted">
            <li className="flex flex-col items-center gap-1 rounded-xl bg-cream px-2 py-2.5">
              <ShieldCheck className="h-4 w-4 text-leaf" aria-hidden="true" /> Secure checkout
            </li>
            <li className="flex flex-col items-center gap-1 rounded-xl bg-cream px-2 py-2.5">
              <Truck className="h-4 w-4 text-leaf" aria-hidden="true" /> Pay on delivery
            </li>
            <li className="flex flex-col items-center gap-1 rounded-xl bg-cream px-2 py-2.5">
              <Leaf className="h-4 w-4 text-leaf" aria-hidden="true" /> Made by SHG women
            </li>
          </ul>
          <p className="text-center text-xs leading-relaxed text-earth-muted">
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
            disabled={blocked}
            className="inline-flex min-h-[50px] flex-1 items-center justify-center rounded-xl bg-forest px-4 text-base font-semibold text-cream disabled:opacity-60"
          >
            {submitting ? "Placing order..." : shortfall > 0 ? `Add ${formatInr(shortfall)} more` : "Place order"}
          </button>
        </div>
      </form>
    </div>
  );
}
