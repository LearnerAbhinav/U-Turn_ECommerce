import { GreenMemberStrip } from "./GreenMemberStrip";
import Link from "next/link";
import { formatInr, stripHtml } from "@/lib/format";
import type { StoreProduct } from "@/lib/woocommerce/types";
import { AddToCartButton } from "./AddToCartButton";
import { Tilt3D } from "@/components/visual/Tilt3D";
import { Stars } from "@/components/visual/Stars";
import { WishlistButton } from "@/components/wishlist/WishlistButton";
import { SafeImage } from "@/components/visual/SafeImage";
import { PantryPack, packKindFor, packLabel } from "@/components/visual/PantryPack";

interface ProductCardProps {
  product: StoreProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const primaryImage = product.images[0];
  const categoryName = product.categories[0]?.name ?? "Pantry Staple";
  const excerpt = stripHtml(product.shortDescription);
  const isVariable =
    product.type === "variable" || product.variationIds.length > 0;
  const isOutOfStock = product.stockStatus === "outofstock";

  const variantAttribute = product.attributes.find(
    (attr) => attr.variation && attr.options.length > 0
  );
  const packChip =
    product.weight ||
    (variantAttribute
      ? variantAttribute.options.slice(0, 3).join(" / ")
      : "");

  const stockLabel =
    product.stockStatus === "outofstock"
      ? "Out of stock"
      : product.stockStatus === "onbackorder"
        ? "Backorder"
        : "In stock";

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-border-soft bg-surface p-3 transition-colors duration-200 hover:border-forest/40 sm:p-4">
      <Tilt3D className="relative rounded-xl">
        <Link
          href={`/product/${product.slug}`}
          className="relative block aspect-square w-full overflow-hidden rounded-xl bg-cream-deep"
        >
          {primaryImage ? (
            <SafeImage
              src={primaryImage.src}
              alt={primaryImage.alt || product.name}
              fill
              sizes="(max-width: 640px) 78vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              fallback={
            <span className="absolute inset-0 flex items-end justify-center pb-[6%]">
              <PantryPack
                kind={packKindFor(product.categories[0]?.slug ?? categoryName)}
                label={packLabel(product.name)}
                className="h-[82%] w-auto"
              />
            </span>
              }
            />
          ) : (
            <span className="absolute inset-0 flex items-end justify-center pb-[6%]">
              <PantryPack
                kind={packKindFor(product.categories[0]?.slug ?? categoryName)}
                label={packLabel(product.name)}
                className="h-[82%] w-auto"
              />
            </span>
          )}

          <span className="absolute top-3 right-3 left-3 flex flex-wrap items-start justify-between gap-1.5">
            {product.regularPrice > product.price ? (
              <span className="rounded-full bg-blossom px-2.5 py-1 text-[11px] font-semibold text-white">
                {Math.round(((product.regularPrice - product.price) / product.regularPrice) * 100)}% off
              </span>
            ) : (
              <span />
            )}
            {isOutOfStock || product.stockStatus === "onbackorder" ? (
              <span className="rounded-full bg-earth/90 px-2.5 py-1 text-[11px] font-semibold text-cream">
                {stockLabel}
              </span>
            ) : null}
          </span>
        </Link>
        <WishlistButton
          item={{ id: product.id, slug: product.slug, name: product.name, image: primaryImage?.src ?? null, price: product.price }}
          className="absolute right-3 bottom-3 h-10 w-10 rounded-full bg-surface/95 shadow-sm backdrop-blur hover:bg-surface"
        />
      </Tilt3D>

      <div className="flex flex-1 flex-col px-1 pt-4 pb-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-forest/80">
            {categoryName}
          </span>
          {packChip && (
            <span className="rounded-lg border border-border-soft bg-cream px-2 py-0.5 text-[11px] font-medium text-earth">
              {packChip}
            </span>
          )}
        </div>

        <Link
          href={`/product/${product.slug}`}
          className="mt-1.5 font-heading text-lg font-normal leading-snug text-earth transition-colors group-hover:text-forest"
        >
          {product.name}
        </Link>

        {product.ratingCount ? (
          <p className="mt-1 flex items-center gap-1.5 text-xs text-earth-muted">
            <Stars value={product.averageRating ?? 0} size="h-3.5 w-3.5" />
            {(product.averageRating ?? 0).toFixed(1)} ({product.ratingCount})
          </p>
        ) : null}

        {excerpt && (
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-earth-muted">
            {excerpt}
          </p>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold text-forest">
              {formatInr(product.price)}
            </span>
            {product.regularPrice > product.price && (
              <>
                <span className="text-xs text-earth-muted line-through">
                  {formatInr(product.regularPrice)}
                </span>
              </>
            )}
          </div>

          {product.greenMemberPrice && product.greenMemberPrice > 0 && (
            <GreenMemberStrip
              greenPrice={product.greenMemberPrice}
              sellingPrice={product.price}
            />
          )}

          <div className="mt-3">
            {isVariable ? (
              <Link
                href={`/product/${product.slug}`}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-forest bg-forest-soft px-4 text-sm font-semibold text-forest transition-colors hover:bg-forest hover:text-cream"
              >
                Choose Pack
              </Link>
            ) : (
              <AddToCartButton
                productId={product.id}
                disabled={isOutOfStock || !product.purchasable}
                label="Add to cart"
              />
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
