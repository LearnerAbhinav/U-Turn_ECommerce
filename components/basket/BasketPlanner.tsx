"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarDays, Check, Leaf, Lock, Minus, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { formatInr } from "@/lib/format";
import { BASKET_CUTOFF_DAYS, MEMBER_MIN_PAYABLE_INR, type BasketLine } from "@/lib/basket/rules";

interface CatalogItem {
  productId: number;
  name: string;
  unitPrice: number;
}

interface BasketPayload {
  member: boolean;
  min_payable: number;
  basket: { delivery_date: string; lines: { product_id: number; quantity: number }[] } | null;
  next_delivery: string | null;
  editable: boolean;
}

interface BasketPlannerProps {
  catalog: CatalogItem[];
}

export function BasketPlanner({ catalog }: BasketPlannerProps) {
  const { user, isMember, isLoading: authLoading } = useAuth();
  const [lines, setLines] = useState<BasketLine[]>([]);
  const [deliveryDate, setDeliveryDate] = useState("");
  const [nextDelivery, setNextDelivery] = useState<string | null>(null);
  const [editable, setEditable] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const catalogById = new Map(catalog.map((c) => [c.productId, c]));

  const applyPayload = (data: BasketPayload) => {
    setNextDelivery(data.next_delivery);
    setEditable(data.editable);
    if (data.basket) {
      setDeliveryDate(data.basket.delivery_date);
      setLines(
        data.basket.lines.map((l) => {
          const c = catalogById.get(l.product_id);
          return {
            productId: l.product_id,
            name: c?.name ?? `Product #${l.product_id}`,
            unitPrice: c?.unitPrice ?? 0,
            quantity: l.quantity,
          };
        })
      );
    }
  };

  useEffect(() => {
    if (!user || !isMember) return;
    let active = true;
    fetch("/api/basket", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: BasketPayload & { ok: boolean; message?: string }) => {
        if (!active) return;
        if (!data.ok) setError(data.message ?? "Could not load your basket.");
        else applyPayload(data);
      })
      .catch(() => active && setError("Could not load your basket."))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // catalog is stable for the page lifetime
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isMember]);

  const total = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const minOk = total >= MEMBER_MIN_PAYABLE_INR;

  const setQty = (productId: number, qty: number) => {
    setMessage(null);
    setLines((prev) =>
      prev
        .map((l) => (l.productId === productId ? { ...l, quantity: Math.max(0, qty) } : l))
        .filter((l) => l.quantity > 0)
    );
  };

  const addItem = (item: CatalogItem) => {
    setMessage(null);
    setLines((prev) => {
      const exists = prev.find((l) => l.productId === item.productId);
      if (exists) return prev.map((l) => (l.productId === item.productId ? { ...l, quantity: l.quantity + 1 } : l));
      return [...prev, { productId: item.productId, name: item.name, unitPrice: item.unitPrice, quantity: 1 }];
    });
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/basket", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          delivery_date: deliveryDate,
          lines: lines.map((l) => ({ product_id: l.productId, quantity: l.quantity })),
        }),
      });
      const data = (await res.json()) as BasketPayload & { ok: boolean; message?: string };
      if (!data.ok) {
        setError(data.message ?? "Could not save your basket.");
      } else {
        applyPayload(data);
        setMessage("Basket saved.");
      }
    } catch {
      setError("Could not save your basket. Try again.");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) return <div className="h-64 animate-pulse rounded-3xl bg-cream-deep" />;

  if (!user || !isMember) {
    return (
      <div className="flex flex-col items-start gap-5 rounded-3xl bg-forest p-7 text-cream sm:flex-row sm:items-center sm:justify-between sm:p-10">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-turmeric">
            <Leaf className="h-4 w-4" aria-hidden="true" /> Green Members only
          </p>
          <p className="mt-2 max-w-xl font-heading text-2xl font-light sm:text-3xl">
            {!user
              ? "Log in to plan your monthly basket."
              : "Monthly basket is for Green Members. Join for Rs 99 at checkout (your Rs 99 comes back on your next 4 orders)."}
          </p>
        </div>
        <Link
          href={!user ? "/login?next=/basket" : "/green-member"}
          className="inline-flex min-h-[48px] shrink-0 items-center rounded-xl bg-turmeric px-6 text-sm font-bold text-earth hover:bg-[#e8b32e]"
        >
          {!user ? "Log in" : "How it works"}
        </Link>
      </div>
    );
  }

  if (loading) return <div className="h-64 animate-pulse rounded-3xl bg-cream-deep" />;

  const dateMin = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  })();

  const fmtDate = (iso: string | null) => {
    if (!iso) return null;
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? iso
      : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };
  const editUntil = (() => {
    if (!nextDelivery) return null;
    const d = new Date(nextDelivery);
    if (Number.isNaN(d.getTime())) return null;
    d.setDate(d.getDate() - BASKET_CUTOFF_DAYS);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  })();
  const dayOfMonth = deliveryDate ? Number(deliveryDate.slice(8, 10)) : null;
  const canSave = !saving && editable && Boolean(deliveryDate) && lines.length > 0;
  const stepBtn =
    "inline-flex h-11 w-11 items-center justify-center rounded-lg text-earth hover:bg-cream-deep disabled:opacity-40";

  return (
    <div className="grid gap-8 pb-24 lg:grid-cols-12 lg:pb-0">
      <section className="space-y-6 lg:col-span-7">
        {/* Cycle status */}
        <dl className="grid grid-cols-1 gap-4 rounded-3xl bg-forest p-6 text-cream sm:grid-cols-3">
          {[
            ["Next delivery", fmtDate(nextDelivery) ?? "Not set"],
            ["Edit until", editable ? editUntil ?? "—" : "Locked"],
            ["Repeats", dayOfMonth ? `Monthly on day ${dayOfMonth}` : "—"],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-3 sm:block">
              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-turmeric">{k}</dt>
              <dd className="font-heading text-lg sm:mt-1 sm:text-2xl">{v}</dd>
            </div>
          ))}
        </dl>

        {!editable && (
          <p className="flex items-start gap-3 rounded-2xl bg-cream-deep px-5 py-4 text-sm text-earth">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
            Your basket is locked for this cycle. The order for this delivery is ready to pay at checkout.
          </p>
        )}

        <div className="rounded-3xl border border-border-soft bg-surface p-5 sm:p-7">
          <h2 className="flex items-center gap-2 font-heading text-2xl text-earth">
            <CalendarDays className="h-5 w-5 text-forest" aria-hidden="true" />
            <label htmlFor="basket-date">Delivery date</label>
          </h2>
          <p className="mt-1 text-sm text-earth-muted">
            Pick a day at least 7 days from today. Your basket arrives on that day every month.
          </p>
          <input
            id="basket-date"
            type="date"
            min={dateMin}
            value={deliveryDate}
            disabled={!editable}
            onChange={(e) => setDeliveryDate(e.target.value)}
            className="mt-4 min-h-[50px] w-full rounded-xl border border-border-soft bg-cream px-4 text-base text-earth focus:border-forest focus:ring-4 focus:ring-forest/15 focus:outline-none disabled:opacity-60 sm:w-auto"
          />
        </div>

        <div className="rounded-3xl border border-border-soft bg-surface p-5 sm:p-7">
          <h2 className="font-heading text-2xl text-earth">In your basket</h2>
          {lines.length === 0 ? (
            <p className="mt-2 text-sm text-earth-muted">No items yet. Add products below.</p>
          ) : (
            <ul className="mt-4 divide-y divide-border-soft">
              {lines.map((line) => (
                <li key={line.productId} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-earth sm:text-base">{line.name}</p>
                    <p className="text-xs text-earth-muted">{formatInr(line.unitPrice)} member price</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center rounded-xl border border-border-soft bg-cream">
                      <button type="button" disabled={!editable} onClick={() => setQty(line.productId, line.quantity - 1)} aria-label={`Decrease ${line.name}`} className={stepBtn}>
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold" aria-live="polite">{line.quantity}</span>
                      <button type="button" disabled={!editable} onClick={() => setQty(line.productId, line.quantity + 1)} aria-label={`Increase ${line.name}`} className={stepBtn}>
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <span className="w-20 text-right text-sm font-bold text-forest">{formatInr(line.unitPrice * line.quantity)}</span>
                    <button type="button" disabled={!editable} onClick={() => setQty(line.productId, 0)} aria-label={`Remove ${line.name}`} className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-earth-muted hover:bg-cream-deep hover:text-earth disabled:opacity-40">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-3xl border border-border-soft bg-surface p-5 sm:p-7">
          <h2 className="font-heading text-2xl text-earth">Add from the pantry</h2>
          {catalog.length === 0 ? (
            <p className="mt-2 text-sm text-earth-muted">Products could not be loaded right now. Please try again shortly.</p>
          ) : (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {catalog.map((item) => (
                <li key={item.productId}>
                  <button type="button" disabled={!editable} onClick={() => addItem(item)} className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border border-border-soft bg-cream px-4 py-3 text-left text-sm transition-colors hover:border-forest/50 hover:bg-forest-soft disabled:opacity-50">
                    <span className="font-medium text-earth">{item.name}</span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-forest">
                      {formatInr(item.unitPrice)} <Plus className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <aside className="lg:col-span-5">
        <div className="space-y-4 rounded-3xl border border-border-soft bg-surface p-6 sm:p-7 lg:sticky lg:top-28">
          <h2 className="font-heading text-2xl text-earth">Monthly total</h2>
          <p className="font-heading text-5xl font-light text-forest">{formatInr(total)}</p>
          <p
            className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
              minOk ? "bg-forest-soft text-forest" : "bg-turmeric-soft text-earth"
            }`}
          >
            {minOk && <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
            {minOk
              ? `Above the ${formatInr(MEMBER_MIN_PAYABLE_INR)} minimum at member prices`
              : `Add ${formatInr(Math.max(0, MEMBER_MIN_PAYABLE_INR - total))} more to reach the ${formatInr(MEMBER_MIN_PAYABLE_INR)} minimum.`}
          </p>
          <ul className="space-y-2.5 text-sm text-earth-muted">
            {[
              "Delivery date must be at least 7 days ahead.",
              "You can edit the basket until 7 days before delivery.",
              "The order is created 7 days before delivery. You pay at checkout. No auto-debit.",
            ].map((t) => (
              <li key={t} className="flex gap-2.5">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-turmeric" aria-hidden="true" />
                {t}
              </li>
            ))}
          </ul>
          <button type="button" onClick={save} disabled={!canSave} className="hidden min-h-[52px] w-full items-center justify-center rounded-xl bg-forest px-5 text-base font-semibold text-cream hover:bg-forest-hover disabled:opacity-50 lg:inline-flex">
            {saving ? "Saving..." : "Save basket"}
          </button>
          <div aria-live="polite">
            {message && <p className="text-sm font-semibold text-forest">{message}</p>}
            {error && <p role="alert" className="text-sm font-semibold text-[#a8321f]">{error}</p>}
          </div>
        </div>
      </aside>

      {/* Mobile / tablet sticky save bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-border-soft bg-surface px-4 py-3 shadow-[0_-6px_16px_rgba(43,33,24,0.08)] lg:hidden">
        <div className="shrink-0">
          <p className="text-xs text-earth-muted">Monthly total</p>
          <p className="text-lg font-bold text-forest">{formatInr(total)}</p>
        </div>
        <button type="button" onClick={save} disabled={!canSave} className="inline-flex min-h-[50px] flex-1 items-center justify-center rounded-xl bg-forest px-4 text-base font-semibold text-cream disabled:opacity-50">
          {saving ? "Saving..." : "Save basket"}
        </button>
      </div>
    </div>
  );
}
