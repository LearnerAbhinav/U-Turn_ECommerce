"use client";

import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { formatInr } from "@/lib/format";
import type { ProductAttribute, ProductVariation } from "@/lib/woocommerce/types";
import { AddToCartButton } from "./AddToCartButton";

interface VariantSelectorProps {
  productId: number;
  basePrice: number;
  baseRegularPrice: number;
  baseOnSale: boolean;
  baseStockStatus: "instock" | "outofstock" | "onbackorder";
  basePurchasable: boolean;
  attributes: ProductAttribute[];
  variations: ProductVariation[];
}

export function VariantSelector({
  productId,
  basePrice,
  baseRegularPrice,
  baseOnSale,
  baseStockStatus,
  basePurchasable,
  attributes,
  variations,
}: VariantSelectorProps) {
  const variationAttributes = useMemo(
    () => attributes.filter((attr) => attr.variation && attr.options.length > 0),
    [attributes]
  );

  const initialSelection = useMemo(() => {
    const map: Record<string, string> = {};
    const firstInStock =
      variations.find((v) => v.stockStatus !== "outofstock") ?? variations[0];
    if (firstInStock) {
      for (const [k, v] of Object.entries(firstInStock.attributes)) {
        map[k] = v;
      }
    }
    for (const attr of variationAttributes) {
      if (!map[attr.name] && attr.options[0]) {
        map[attr.name] = attr.options[0];
      }
    }
    return map;
  }, [variationAttributes, variations]);

  const [selected, setSelected] =
    useState<Record<string, string>>(initialSelection);
  const [quantity, setQuantity] = useState(1);

  const matchedVariation = useMemo(() => {
    if (variations.length === 0) return null;
    return (
      variations.find((variant) =>
        Object.entries(variant.attributes).every(
          ([key, value]) =>
            !value ||
            (selected[key] ?? "").toLowerCase() === value.toLowerCase()
        )
      ) ?? null
    );
  }, [variations, selected]);

  const activePrice = matchedVariation?.price ?? basePrice;
  const activeRegularPrice =
    matchedVariation?.regularPrice ?? baseRegularPrice;
  const activeOnSale = matchedVariation?.onSale ?? baseOnSale;
  const activeStockStatus = matchedVariation?.stockStatus ?? baseStockStatus;
  const activePurchasable = matchedVariation?.purchasable ?? basePurchasable;
  const isOutOfStock = activeStockStatus === "outofstock" || !activePurchasable;
  const targetId = matchedVariation?.id ?? productId;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="font-heading text-3xl font-semibold text-forest">
          {formatInr(activePrice)}
        </span>
        {activeOnSale && activeRegularPrice > activePrice && (
          <span className="text-base text-earth-muted line-through">
            {formatInr(activeRegularPrice)}
          </span>
        )}
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            isOutOfStock
              ? "bg-earth/10 text-earth"
              : "bg-forest-soft text-forest"
          }`}
        >
          {activeStockStatus === "outofstock"
            ? "Out of stock"
            : activeStockStatus === "onbackorder"
              ? "Available on backorder"
              : "In stock"}
        </span>
      </div>

      {variationAttributes.length > 0 && (
        <div className="space-y-4">
          {variationAttributes.map((attr) => (
            <div key={attr.name}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-earth-muted">
                {attr.name}:{" "}
                <span className="text-earth">{selected[attr.name]}</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {attr.options.map((option) => {
                  const isActive = selected[attr.name] === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() =>
                        setSelected((prev) => ({
                          ...prev,
                          [attr.name]: option,
                        }))
                      }
                      aria-pressed={isActive}
                      className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? "border-forest bg-forest text-cream"
                          : "border-border-soft bg-surface text-earth hover:border-forest/40 hover:bg-cream-deep"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex w-fit items-center rounded-xl border border-border-soft bg-surface">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-earth transition-colors hover:bg-cream-deep"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-[2.5rem] text-center text-sm font-semibold text-earth">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(99, q + 1))}
            aria-label="Increase quantity"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-earth transition-colors hover:bg-cream-deep"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1">
          <AddToCartButton
            productId={targetId}
            quantity={quantity}
            variation={matchedVariation ? selected : undefined}
            disabled={isOutOfStock}
            label="Add to Pantry Cart"
          />
        </div>
      </div>
    </div>
  );
}
