"use client";

import Link from "next/link";
import { useState } from "react";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { formatInr } from "@/lib/format";
import { useWishlist } from "@/lib/wishlist/store";
import { useCart } from "@/components/cart/CartProvider";
import { SafeImage } from "@/components/visual/SafeImage";
import { PantryPack, packKindFor } from "@/components/visual/PantryPack";

export function WishlistView() {
  const { items, remove } = useWishlist();
  const { addItem, isMutating } = useCart();
  const [adding, setAdding] = useState<number | null>(null);

  if (items.length === 0) {
    return (
      <div className="rounded-3xl bg-cream-deep px-6 py-14 text-center">
        <Heart className="mx-auto h-10 w-10 text-blossom" aria-hidden="true" />
        <p className="mt-4 font-heading text-2xl text-earth">Your wishlist is empty</p>
        <p className="mt-1 text-sm text-earth-muted">Tap the heart on any product to save it here.</p>
        <Link href="/shop" className="mt-6 inline-flex min-h-[48px] items-center rounded-xl bg-forest px-6 text-sm font-semibold text-cream hover:bg-forest-hover">
          Browse the pantry
        </Link>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.id} className="flex gap-4 rounded-2xl border border-border-soft bg-surface p-4">
          <Link href={`/product/${item.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-cream-deep">
            {item.image ? (
              <SafeImage src={item.image} alt={item.name} fill sizes="96px" className="object-cover" fallback={<PantryPack kind={packKindFor(item.name)} className="h-full w-full p-2" />} />
            ) : (
              <PantryPack kind={packKindFor(item.name)} className="h-full w-full p-2" />
            )}
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <Link href={`/product/${item.slug}`} className="line-clamp-2 font-heading text-lg leading-snug text-earth hover:text-forest">
              {item.name}
            </Link>
            <p className="mt-1 font-bold text-forest">{formatInr(item.price)}</p>
            <div className="mt-auto flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={isMutating || adding !== null}
                onClick={async () => {
                  setAdding(item.id);
                  const ok = await addItem({ id: item.id, quantity: 1 });
                  setAdding(null);
                  if (ok) remove(item.id);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-forest px-3 text-xs font-semibold text-cream hover:bg-forest-hover disabled:opacity-50"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" /> {adding === item.id ? "Adding..." : "Move to cart"}
              </button>
              <button
                type="button"
                onClick={() => remove(item.id)}
                aria-label={`Remove ${item.name}`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-earth-muted hover:bg-cream-deep"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
