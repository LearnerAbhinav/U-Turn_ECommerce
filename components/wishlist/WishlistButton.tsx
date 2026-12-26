"use client";

import { Heart } from "lucide-react";
import { useWishlist, type WishItem } from "@/lib/wishlist/store";

/** Heart toggle: save a product for later. */
export function WishlistButton({ item, className = "", withLabel = false }: { item: WishItem; className?: string; withLabel?: boolean }) {
  const { has, toggle } = useWishlist();
  const saved = has(item.id);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(item);
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${item.name} from wishlist` : `Save ${item.name} to wishlist`}
      className={`inline-flex items-center justify-center gap-1.5 transition-transform active:scale-90 ${className}`}
    >
      <Heart className={`h-5 w-5 transition-colors ${saved ? "fill-blossom text-blossom" : "text-earth"}`} aria-hidden="true" />
      {withLabel && <span className="text-sm font-semibold">{saved ? "Saved" : "Save for later"}</span>}
    </button>
  );
}
