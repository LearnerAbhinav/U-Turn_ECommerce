"use client";

import { useEffect, useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import { formatInr } from "@/lib/format";
import { useCart } from "@/components/cart/CartProvider";
import { SafeImage } from "@/components/visual/SafeImage";
import { PantryPack, packKindFor } from "@/components/visual/PantryPack";
import type { QuickAddItem } from "@/app/api/products/suggest/route";

let cache: QuickAddItem[] | null = null;

/**
 * One-tap suggestions in the order summary. When a Green Member order is short
 * of the minimum, it picks items that close the gap first.
 */
export function QuickAdd({
  shortfall,
  memberPrices,
  layout = "list",
}: {
  shortfall: number;
  memberPrices: boolean;
  /** "list": compact rows (order summary). "grid": product cards (cart page). */
  layout?: "list" | "grid";
}) {
  const { cart, addItem, isMutating } = useCart();
  const [items, setItems] = useState<QuickAddItem[]>(cache ?? []);
  const [adding, setAdding] = useState<number | null>(null);

  useEffect(() => {
    if (cache) return;
    let alive = true;
    fetch("/api/products/suggest")
      .then((r) => r.json())
      .then((d: { items?: QuickAddItem[] }) => {
        cache = d.items ?? [];
        if (alive) setItems(cache);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const inCart = new Set(cart.items.map((i) => i.productId));
  const priceOf = (i: QuickAddItem) => (memberPrices && i.memberPrice ? i.memberPrice : i.price);
  let pool = items.filter((i) => !inCart.has(i.id));
  if (shortfall > 0) {
    // Items that close the gap on their own first (cheapest such), then the biggest helpers.
    const closing = pool.filter((i) => priceOf(i) >= shortfall).sort((a, b) => priceOf(a) - priceOf(b));
    const helpers = pool.filter((i) => priceOf(i) < shortfall).sort((a, b) => priceOf(b) - priceOf(a));
    pool = [...closing, ...helpers];
  }
  const show = pool.slice(0, layout === "grid" ? 4 : 3);
  if (show.length === 0) return null;

  const add = async (id: number) => {
    setAdding(id);
    await addItem({ id, quantity: 1, openDrawer: false });
    setAdding(null);
  };

  if (layout === "grid") {
    return (
      <section className="rounded-3xl border border-border-soft bg-surface p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-heading text-xl text-earth sm:text-2xl">
          <Sparkles className="h-5 w-5 text-blossom" aria-hidden="true" />
          {shortfall > 0 ? `Add ${formatInr(shortfall)} more for your Green Member order` : "You may also like"}
        </h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {show.map((item) => (
            <li key={item.id} className="flex flex-col overflow-hidden rounded-2xl border border-border-soft bg-cream">
              <div className="relative aspect-square bg-cream-deep">
                {item.image ? (
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(max-width: 640px) 50vw, 200px"
                    className="object-cover"
                    fallback={<PantryPack kind={packKindFor(item.name)} className="h-full w-full p-4" />}
                  />
                ) : (
                  <PantryPack kind={packKindFor(item.name)} className="h-full w-full p-4" />
                )}
              </div>
              <div className="flex flex-1 flex-col p-3">
                <p className="line-clamp-2 text-sm font-semibold leading-snug text-earth">{item.name}</p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                  <span className="text-sm font-bold text-forest">{formatInr(priceOf(item))}</span>
                  <button
                    type="button"
                    disabled={isMutating || adding !== null}
                    onClick={() => void add(item.id)}
                    aria-label={`Add ${item.name}`}
                    className="inline-flex h-9 items-center gap-1 rounded-lg bg-forest px-2.5 text-xs font-semibold text-cream hover:bg-forest-hover disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {adding === item.id ? "..." : "Add"}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <div className="rounded-2xl border border-border-soft bg-cream p-4">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-earth">
        <Sparkles className="h-4 w-4 text-blossom" aria-hidden="true" />
        {shortfall > 0 ? "Quick add to reach the minimum" : "Often added together"}
      </p>
      <ul className="mt-3 space-y-2.5">
        {show.map((item) => (
          <li key={item.id} className="flex items-center gap-3">
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border-soft bg-cream-deep">
              {item.image ? (
                <SafeImage
                  src={item.image}
                  alt=""
                  fill
                  sizes="44px"
                  className="object-cover"
                  fallback={<PantryPack kind={packKindFor(item.name)} className="h-full w-full p-1" shadow={false} />}
                />
              ) : (
                <PantryPack kind={packKindFor(item.name)} className="h-full w-full p-1" shadow={false} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-earth">{item.name}</p>
              <p className="text-xs text-earth-muted">
                {item.size ? `${item.size} · ` : ""}
                <span className="font-semibold text-forest">{formatInr(priceOf(item))}</span>
              </p>
            </div>
            <button
              type="button"
              disabled={isMutating || adding !== null}
              onClick={() => void add(item.id)}
              aria-label={`Add ${item.name}`}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-lg border border-forest/40 bg-surface px-3 text-xs font-semibold text-forest hover:bg-forest-soft disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {adding === item.id ? "Adding" : "Add"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
