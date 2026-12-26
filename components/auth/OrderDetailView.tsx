"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Loader2, MessageCircle, Package, RotateCcw, Truck, X } from "lucide-react";
import { siteConfig } from "@/config/site";
import { formatInr } from "@/lib/format";
import { useCart } from "@/components/cart/CartProvider";
import { useMembershipConfig } from "@/components/membership/useMembershipConfig";
import { SafeImage } from "@/components/visual/SafeImage";
import { PantryPack, packKindFor } from "@/components/visual/PantryPack";

interface OrderItem {
  id: number;
  name: string;
  productId: number;
  variationId: number;
  quantity: number;
  total: number;
  image: string | null;
  size: string;
}
interface Order {
  id: number;
  number: string;
  status: string;
  dateCreated: string;
  dateCompleted: string | null;
  total: number;
  paymentMethod: string;
  canCancel: boolean;
  address: string;
  phone: string;
  items: OrderItem[];
  fees: { name: string; total: number }[];
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Payment pending",
  processing: "Order confirmed",
  "on-hold": "On hold",
  completed: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  failed: "Failed",
};

/** Steps shown in the timeline. "Packed & shipped" is reached when the store marks the order completed. */
const STEPS = [
  { key: "placed", label: "Order placed", icon: Package },
  { key: "confirmed", label: "Confirmed", icon: Check },
  { key: "shipped", label: "Packed & on the way", icon: Truck },
  { key: "delivered", label: "Delivered", icon: Check },
];

function stepIndex(status: string): number {
  if (status === "completed") return 3;
  if (status === "processing") return 1;
  return 0;
}

function fmt(iso: string) {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export function OrderDetailView({ id }: { id: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [buying, setBuying] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const { addItem, openCart } = useCart();
  const membership = useMembershipConfig();
  const router = useRouter();

  useEffect(() => {
    let active = true;
    fetch(`/api/orders/${encodeURIComponent(id)}`, { cache: "no-store", signal: AbortSignal.timeout(20000) })
      .then(async (r) => {
        if (r.status === 401) {
          router.replace(`/login?next=/account/orders/${encodeURIComponent(id)}`);
          return;
        }
        const d = await r.json();
        if (!active) return;
        if (d.ok) setOrder(d.order);
        else setError(d.message ?? "Could not load this order.");
      })
      .catch(() => active && setError("Could not load this order. Please try again."));
    return () => {
      active = false;
    };
  }, [id, router]);

  async function cancel() {
    setCancelling(true);
    setNote(null);
    try {
      const r = await fetch(`/api/orders/${encodeURIComponent(id)}`, { method: "POST", signal: AbortSignal.timeout(20000) });
      const d = await r.json();
      if (d.ok) {
        setOrder(d.order);
        setNote("Your order is cancelled.");
      } else setNote(d.message ?? "Could not cancel. Please try again.");
    } catch {
      setNote("Network issue. Please try again.");
    } finally {
      setCancelling(false);
      setConfirmCancel(false);
    }
  }

  async function buyAgain() {
    if (!order) return;
    setBuying(true);
    setNote(null);
    let added = 0;
    for (const it of order.items) {
      if (it.productId === membership.productId) continue; // membership is not re-bought
      const ok = await addItem({ id: it.variationId || it.productId, quantity: it.quantity, openDrawer: false });
      if (ok) added++;
    }
    setBuying(false);
    if (added > 0) openCart();
    else setNote("These products are not available right now.");
  }

  const back = (
    <Link href="/account" className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-forest hover:underline">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> My account
    </Link>
  );

  if (error) {
    return (
      <div>
        {back}
        <p className="mt-6 rounded-2xl bg-cream-deep p-6 text-sm text-earth">{error}</p>
      </div>
    );
  }
  if (!order) {
    return (
      <div>
        {back}
        <div className="mt-6 h-72 animate-pulse rounded-3xl border border-border-soft bg-surface" />
      </div>
    );
  }

  const closed = ["cancelled", "refunded", "failed"].includes(order.status);
  const current = stepIndex(order.status);
  const card = "rounded-3xl border border-border-soft bg-surface p-6 shadow-2xs sm:p-8";
  const itemsTotal = order.items.reduce((s, i) => s + i.total, 0);
  const help = encodeURIComponent(`Hi U-Turn4Nature, I need help with order #${order.number}.`);

  return (
    <div className="space-y-6">
      {back}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-4xl font-light text-earth">Order #{order.number}</h1>
          <p className="mt-1 text-sm text-earth-muted">Placed on {fmt(order.dateCreated)}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            closed ? "bg-blossom-soft text-blossom" : order.status === "completed" ? "bg-leaf-soft text-leaf-ink" : "bg-forest-soft text-forest"
          }`}
        >
          {STATUS_LABELS[order.status] ?? order.status}
        </span>
      </div>

      {/* Timeline */}
      <section className={card} aria-label="Order status">
        {closed ? (
          <div className="flex items-center gap-3 text-earth">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blossom-soft text-blossom">
              <X className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="font-semibold">This order was {STATUS_LABELS[order.status]?.toLowerCase() ?? order.status}.</p>
          </div>
        ) : (
          <ol className="grid grid-cols-4 gap-2">
            {STEPS.map((step, i) => {
              const reached = i <= current;
              const Icon = step.icon;
              return (
                <li key={step.key} className="relative flex flex-col items-center text-center">
                  {i > 0 && (
                    <span
                      aria-hidden="true"
                      className={`absolute top-5 right-1/2 h-0.5 w-full -translate-y-1/2 ${i <= current ? "bg-leaf" : "bg-border-soft"}`}
                    />
                  )}
                  <span
                    className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full ${
                      reached ? "bg-leaf text-white" : "border-2 border-border-soft bg-surface text-earth-muted"
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className={`mt-2 text-xs font-semibold sm:text-sm ${reached ? "text-earth" : "text-earth-muted"}`}>{step.label}</span>
                  {i === current && <span className="sr-only">(current step)</span>}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Items */}
      <section className={card}>
        <p className="text-xs font-semibold uppercase tracking-widest text-forest">Items</p>
        <ul className="mt-4 divide-y divide-border-soft">
          {order.items.map((it) => (
            <li key={it.id} className="flex items-center gap-4 py-3">
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-cream-deep">
                {it.image ? (
                  <SafeImage src={it.image} alt={it.name} fill sizes="64px" className="object-cover" fallback={<PantryPack kind={packKindFor(it.name)} className="h-full w-full p-1.5" />} />
                ) : (
                  <PantryPack kind={packKindFor(it.name)} className="h-full w-full p-1.5" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-earth">{it.name}</p>
                <p className="text-xs text-earth-muted">
                  {it.size ? `${it.size} · ` : ""}Qty {it.quantity}
                </p>
              </div>
              <p className="font-semibold text-earth">{formatInr(it.total)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1.5 border-t border-border-soft pt-4 text-sm">
          <div className="flex justify-between text-earth-muted">
            <dt>Items</dt>
            <dd>{formatInr(itemsTotal)}</dd>
          </div>
          {order.fees.map((f) => (
            <div key={f.name} className="flex justify-between text-earth-muted">
              <dt>{f.name}</dt>
              <dd>{formatInr(f.total)}</dd>
            </div>
          ))}
          <div className="flex justify-between text-base font-bold text-earth">
            <dt>Total</dt>
            <dd>{formatInr(order.total)}</dd>
          </div>
          <p className="text-xs text-earth-muted">Paid by {order.paymentMethod}</p>
        </dl>
      </section>

      <section className={card}>
        <p className="text-xs font-semibold uppercase tracking-widest text-forest">Delivery</p>
        <p className="mt-2 text-sm text-earth">{order.address || "—"}</p>
        {order.phone && <p className="mt-1 text-sm text-earth-muted">Phone: {order.phone}</p>}
      </section>

      {note && <p className="rounded-xl bg-cream-deep px-4 py-3 text-sm font-semibold text-earth">{note}</p>}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={buyAgain}
          disabled={buying}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-forest px-6 text-sm font-semibold text-cream hover:bg-forest-hover disabled:opacity-60"
        >
          {buying ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RotateCcw className="h-4 w-4" aria-hidden="true" />} Buy again
        </button>
        <a
          href={`${siteConfig.contact.whatsappUrl}?text=${help}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-border-soft px-6 text-sm font-semibold text-earth hover:bg-cream-deep"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" /> Need help?
        </a>
        {order.canCancel &&
          (confirmCancel ? (
            <span className="inline-flex flex-wrap items-center gap-2 rounded-xl bg-blossom-soft px-3 py-2">
              <span className="text-sm font-semibold text-earth">Cancel this order?</span>
              <button type="button" onClick={cancel} disabled={cancelling} className="min-h-[40px] rounded-lg bg-blossom px-4 text-sm font-semibold text-white disabled:opacity-60">
                {cancelling ? "Cancelling..." : "Yes, cancel"}
              </button>
              <button type="button" onClick={() => setConfirmCancel(false)} className="min-h-[40px] rounded-lg px-3 text-sm font-semibold text-earth">
                Keep it
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmCancel(true)}
              className="inline-flex min-h-[48px] items-center rounded-xl px-4 text-sm font-semibold text-blossom hover:bg-blossom-soft"
            >
              Cancel order
            </button>
          ))}
      </div>
    </div>
  );
}
