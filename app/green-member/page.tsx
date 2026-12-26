import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, ChevronDown, Leaf } from "lucide-react";
import { Tilt3D } from "@/components/visual/Tilt3D";
import { siteConfig } from "@/config/site";
import { formatInr } from "@/lib/format";

const gm = siteConfig.commerce.greenMember;
const fee = formatInr(gm.feeInr);
const refundParts = gm.creditScheduleInr.map((c) => formatInr(c)).join(" + ");
const refundOrders = gm.creditScheduleInr.length;

export const metadata: Metadata = {
  title: "Green Member",
  description: `Join for ${fee}: Green Member prices on every product, your own monthly basket, and your ${fee} back on your next ${refundOrders} orders. Optional.`,
};

const steps = [
  {
    title: `Say yes at checkout (${fee})`,
    body: `In your cart, choose “Yes, make me a Green Member” on an order of ${formatInr(gm.basketMinInr)} or more (at member prices). Member prices apply to that same order. Prefer not to? Just continue: nothing changes.`,
  },
  {
    title: "Plan your monthly basket",
    body: "Pick your staples and a delivery date. Change them anytime until 7 days before delivery.",
  },
  {
    title: `Get your ${fee} back`,
    body: `Once your joining order is delivered, ${refundParts} comes off your next ${refundOrders} orders automatically.`,
  },
];

const faqs = [
  [
    "Do I have to become a Green Member?",
    "No. Anyone can shop at the normal selling price. Green Member is only for people who want member prices and a monthly basket.",
  ],
  [
    `How do I get my ${fee} back?`,
    `As credit on your next ${refundOrders} orders: ${refundParts}. It starts after your joining order is delivered and shows on each order.`,
  ],
  [
    "Is there a minimum order?",
    `Yes. Every Green Member order, including your first order and your monthly basket, must be at least ${formatInr(gm.basketMinInr)} at member prices. Not a member? Then there is no minimum.`,
  ],
  [
    "When can I change my basket or delivery date?",
    "Anytime until 7 days before the delivery date. The first delivery can be 7 days from today at the earliest.",
  ],
  [
    "What if I cancel my joining order?",
    "Then the membership is cancelled too. If you cancel a later order that used your refund credit, that credit comes back to you.",
  ],
] as const;

export default function GreenMemberPage() {
  const minPayable = formatInr(gm.basketMinInr);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-forest text-cream">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 -top-24 h-[520px] w-[520px] rounded-full bg-forest-hover"
        />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-turmeric">
              <Leaf className="h-4 w-4" aria-hidden="true" /> U-Turn4Nature Green Member
            </p>
            <h1 className="mt-4 font-heading text-5xl font-light leading-[1.04] sm:text-7xl">
              Member prices.
              <br />
              Your monthly basket.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-cream/85 sm:text-lg">
              Join for {fee} and get the special Green Member price on every product, plus a monthly basket
              delivered on your date. Your {fee} comes back on your next {refundOrders} orders. Completely optional.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/shop"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-turmeric px-8 text-base font-bold text-earth hover:bg-[#e8b32e]"
              >
                Start shopping <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/basket"
                className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-cream/50 px-7 text-base font-semibold text-cream hover:bg-cream/10"
              >
                Plan a monthly basket
              </Link>
            </div>
          </div>

          {/* Membership card: decorative, tilts in 3D */}
          <div className="lg:col-span-5" aria-hidden="true">
            <Tilt3D className="mx-auto max-w-md rounded-3xl" max={10}>
              <div className="relative aspect-[1.6] overflow-hidden rounded-3xl bg-gradient-to-br from-[#2f5c42] via-forest to-[#11251a] p-7 ring-1 ring-cream/15">
                <div className="absolute -right-10 -bottom-16 h-56 w-56 rounded-full bg-turmeric/20 blur-2xl" />
                <svg viewBox="0 0 24 24" className="absolute right-6 top-6 h-12 w-12">
                  <path d="M12 3 C19 6 20 15 12 21 C4 15 5 6 12 3 Z" fill="#D9A21B" />
                  <path d="M12 6 L12 20" stroke="#1F3D2B" strokeWidth="1.2" />
                </svg>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-turmeric">Green Member</p>
                <p className="mt-2 font-heading text-3xl font-light text-cream">Member prices + monthly basket</p>
                <div className="absolute inset-x-7 bottom-7 flex items-end justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-widest text-cream/60">Join for</p>
                    <p className="font-heading text-2xl text-cream">{fee}, refunded</p>
                  </div>
                  <p className="font-heading text-lg text-cream/80">U-Turn4Nature</p>
                </div>
              </div>
            </Tilt3D>
          </div>
        </div>
      </section>

      {/* Three prices, real example */}
      <section className="bg-turmeric-soft">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest">Three prices on every product</p>
          <h2 className="mt-2 font-heading text-3xl font-light text-earth sm:text-5xl">
            Example: Besan Flour, 500 g
          </h2>
          <ol className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              ["MRP", formatInr(75), "The printed price.", "text-earth-muted line-through"],
              ["Selling price", formatInr(65), "What everyone pays.", "text-earth"],
              ["Green Member price", formatInr(55), "What Green Members pay.", "text-cream"],
            ].map(([label, price, note, cls], i) => (
              <li key={label} className={`rounded-3xl p-6 ${i === 2 ? "bg-forest text-cream" : "bg-surface"}`}>
                <p className={`text-xs font-semibold uppercase tracking-[0.14em] ${i === 2 ? "text-turmeric" : "text-forest"}`}>
                  {label}
                </p>
                <p className={`mt-2 font-heading text-6xl font-light ${cls}`}>
                  {price}
                </p>
                <p className={`mt-2 text-sm ${i === 2 ? "text-cream/85" : "text-earth-muted"}`}>{note}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs text-earth-muted">Prices as listed in the store today. They can change.</p>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8">
        <h2 className="font-heading text-4xl font-light text-earth sm:text-5xl lg:col-span-4">How it works</h2>
        <ol className="lg:col-span-8">
          {steps.map((step, i) => (
            <li key={step.title} className="flex gap-5 border-t border-border-soft py-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-sm font-bold text-cream">
                {i + 1}
              </span>
              <div>
                <h3 className="font-heading text-2xl text-earth">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-earth-muted sm:text-base">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Monthly basket */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start gap-6 rounded-3xl bg-cream-deep p-7 sm:flex-row sm:items-center sm:justify-between sm:p-10">
          <div className="flex gap-4">
            <CalendarDays className="mt-1 h-7 w-7 shrink-0 text-forest" aria-hidden="true" />
            <div>
              <h2 className="font-heading text-2xl text-earth sm:text-3xl">Members can set a monthly basket</h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-earth-muted sm:text-base">
                Pick a delivery day and your staples. Edit anytime until 7 days before delivery; the order is
                created then. Minimum {minPayable} at member prices.
              </p>
            </div>
          </div>
          <Link
            href="/basket"
            className="inline-flex min-h-[48px] shrink-0 items-center rounded-xl bg-forest px-6 text-sm font-semibold text-cream hover:bg-forest-hover"
          >
            Plan my basket
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <h2 className="font-heading text-3xl font-light text-earth sm:text-4xl">Good to know</h2>
        <div className="mt-6 divide-y divide-border-soft border-y border-border-soft">
          {faqs.map(([q, a], i) => (
            <details key={q} className="group py-2" open={i === 0}>
              <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-4 font-heading text-xl text-earth [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown className="h-5 w-5 shrink-0 text-forest transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <p className="pb-4 text-sm leading-relaxed text-earth-muted sm:text-base">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
