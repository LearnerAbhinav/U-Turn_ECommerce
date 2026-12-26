"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus, TrendingUp } from "lucide-react";
import { formatInr } from "@/lib/format";
import { useCart } from "@/components/cart/CartProvider";
import { SafeImage } from "@/components/visual/SafeImage";
import { PantryPack, packKindFor } from "@/components/visual/PantryPack";
import { Stars } from "@/components/visual/Stars";
import type { QuickAddItem } from "@/app/api/products/suggest/route";

let cache: QuickAddItem[] | null = null;

/** Three hand-picked bestsellers (WP Admin → Products → ⭐ Featured). */
export function TopSellers({ memberPrices }: { memberPrices: boolean }) {
  const { cart, addItem, isMutating } = useCart();
  const [items, setItems] = useState<QuickAddItem[]>(cache ?? []);
  const [adding, setAdding] = useState<number | null>(null);

  useEffect(() => {
    if (cache) return;
    let alive = true;
    fetch("/api/products/essentials")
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

  if (items.length === 0) return null;
  const inCart = new Map(cart.items.map((i) => [i.productId, i.quantity]));
  const priceOf = (i: QuickAddItem) => (memberPrices && i.memberPrice ? i.memberPrice : i.price);

  return (
    <section className="overflow-hidden rounded-3xl bg-forest p-5 text-cream sm:p-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-turmeric">
            <TrendingUp className="h-4 w-4" aria-hidden="true" /> Top selling
          </p>
          <h2 className="mt-1 font-heading text-2xl font-light">Kitchen essentials everyone loves</h2>
        </div>
        <Link href="/shop" className="hidden shrink-0 text-sm font-semibold text-turmeric underline-offset-4 hover:underline sm:block">
          Shop all
        </Link>
      </div>
      <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {items.slice(0, 3).map((item) => {
          const qty = inCart.get(item.id) ?? 0;
          return (
            <li key={item.id} className="flex gap-3 rounded-2xl bg-cream p-3 text-earth sm:flex-col">
              <Link
                href={item.slug ? `/product/${item.slug}` : "/shop"}
                className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-cream-deep sm:aspect-square sm:h-auto sm:w-full"
              >
                {item.image ? (
                  <SafeImage
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="(max-width: 640px) 96px, 220px"
                    className="object-cover transition-transform duration-500 hover:scale-105"
                    fallback={<PantryPack kind={packKindFor(item.name)} className="h-full w-full p-3" />}
                  />
                ) : (
                  <PantryPack kind={packKindFor(item.name)} className="h-full w-full p-3" />
                )}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="line-clamp-2 text-sm font-semibold leading-snug">{item.name}</p>
                {item.ratingCount ? (
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-earth-muted">
                    <Stars value={item.rating ?? 0} size="h-3.5 w-3.5" /> ({item.ratingCount})
                  </p>
                ) : null}
                <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                  <span className="font-bold text-forest">{formatInr(priceOf(item))}</span>
                  <button
                    type="button"
                    disabled={isMutating || adding !== null}
                    onClick={async () => {
                      setAdding(item.id);
                      await addItem({ id: item.id, quantity: 1, openDrawer: false });
                      setAdding(null);
                    }}
                    className="inline-flex h-9 items-center gap-1 rounded-lg bg-forest px-3 text-xs font-semibold text-cream hover:bg-forest-hover disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {adding === item.id ? "..." : qty > 0 ? `Add (${qty})` : "Add"}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
