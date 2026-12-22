"use client";

import { useState } from "react";
import { Check, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";

interface AddToCartButtonProps {
  productId: number;
  disabled?: boolean;
  quantity?: number;
  variation?: Record<string, string>;
  label?: string;
  compact?: boolean;
}

export function AddToCartButton({
  productId,
  disabled = false,
  quantity = 1,
  variation,
  label = "Add to Cart",
  compact = false,
}: AddToCartButtonProps) {
  const { addItem, isMutating } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const handleClick = async () => {
    if (disabled || isMutating) return;
    const ok = await addItem({ id: productId, quantity, variation });
    if (ok) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1800);
    }
  };

  return (
    <button
      type="button"
      disabled={disabled || isMutating}
      onClick={() => void handleClick()}
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-50 ${
        compact ? "px-3.5 py-2 text-xs" : "w-full px-5 py-3 text-sm"
      } ${
        justAdded
          ? "bg-turmeric text-earth"
          : "bg-forest text-cream hover:bg-forest-hover"
      }`}
    >
      {justAdded ? (
        <>
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>Added</span>
        </>
      ) : (
        <>
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          <span>{disabled ? "Out of Stock" : label}</span>
        </>
      )}
    </button>
  );
}
