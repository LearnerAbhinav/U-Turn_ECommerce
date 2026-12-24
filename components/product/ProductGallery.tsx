"use client";

import { useState } from "react";
import type { ProductImage } from "@/lib/woocommerce/types";
import { Tilt3D } from "@/components/visual/Tilt3D";
import { SafeImage } from "@/components/visual/SafeImage";
import { PantryPack, packLabel, type PackKind } from "@/components/visual/PantryPack";

interface ProductGalleryProps {
  images: ProductImage[];
  productName: string;
  /** Pack illustration shown when the product has no photos yet. */
  packKind?: PackKind;
}

export function ProductGallery({ images, productName, packKind = "pouch" }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const safeImages = images.length > 0 ? images : [];
  const active = safeImages[activeIndex] ?? safeImages[0];

  return (
    <div className="space-y-3">
      <Tilt3D className="mx-auto w-full max-w-[560px] rounded-3xl lg:mx-0" max={5}>
      <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-cream-deep">
        {active ? (
          <SafeImage
            key={active.src}
            src={active.src}
            alt={active.alt || productName}
            fill
            preload
            loading="eager"
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
            fallback={
              <div className="flex h-full w-full items-end justify-center pb-[7%]">
                <PantryPack kind={packKind} label={packLabel(productName)} className="h-[78%] w-auto" />
              </div>
            }
          />
        ) : (
          <div className="flex h-full w-full items-end justify-center pb-[7%]">
            <PantryPack
              kind={packKind}
              label={packLabel(productName)}
              className="pack-float h-[78%] w-auto"
            />
          </div>
        )}
      </div>
      </Tilt3D>

      {safeImages.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {safeImages.map((img, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={`${img.id}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`View image ${idx + 1} of ${productName}`}
                aria-pressed={isSelected}
                className={`relative h-16 w-16 min-h-[44px] min-w-[44px] shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                  isSelected
                    ? "border-forest ring-2 ring-forest/20"
                    : "border-border-soft opacity-75 hover:opacity-100"
                }`}
              >
                <SafeImage
                  src={img.src}
                  alt={img.alt || `${productName} view ${idx + 1}`}
                  fill
                  sizes="64px"
                  className="object-cover"
                  fallback={<PantryPack kind={packKind} className="h-full w-full p-1.5" shadow={false} />}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
