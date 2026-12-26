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
export function QuickAdd({ shortfall, memberPrices }: { shortfall: number; memberPrices: boolean }) {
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
  const show = pool.slice(0, 3);
  if (show.length === 0) return null;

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
              onClick={async () => {
                setAdding(item.id);
                await addItem({ id: item.id, quantity: 1, openDrawer: false });
                setAdding(null);
              }}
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
