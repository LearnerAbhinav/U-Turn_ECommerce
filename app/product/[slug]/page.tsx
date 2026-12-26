import { WishlistButton } from "@/components/wishlist/WishlistButton";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Check, ChevronRight, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/config/site";
import { sanitizeWooHtml, stripHtml } from "@/lib/format";
import { getProductBySlug, getProducts, isMembershipProduct } from "@/lib/woocommerce/client";
import { CatalogFallback } from "@/components/product/CatalogFallback";
import { GreenMemberStrip } from "@/components/product/GreenMemberStrip";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductGallery } from "@/components/product/ProductGallery";
import { VariantSelector } from "@/components/product/VariantSelector";
import { packKindFor } from "@/components/visual/PantryPack";
import { Stars } from "@/components/visual/Stars";
import { ProductReviews } from "@/components/reviews/ProductReviews";

type ProductPageParams = Promise<{ slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: ProductPageParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getProductBySlug(slug);
  if (!result.ok || !result.data) {
    return {
      title: "Product",
    };
  }
  const product = result.data;
  const description =
    stripHtml(product.shortDescription || product.description).slice(0, 155) ||
    siteConfig.brand.description;

  return {
    title: product.name,
    description,
    openGraph: {
      title: product.name,
      description,
      images: product.images[0]?.src ? [{ url: product.images[0].src }] : [],
    },
  };
}

async function ProductDetailContent({
  params,
}: {
  params: ProductPageParams;
}) {
  const { slug } = await params;
  const result = await getProductBySlug(slug);

  if (!result.ok) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <CatalogFallback mode="unavailable" showShopReset />
      </div>
    );
  }

  const product = result.data;
  if (!product) {
    notFound();
  }
  // The ₹99 membership is not a shop product: send people to the benefits page.
  if (isMembershipProduct(product)) {
    redirect("/green-member");
  }

  const relatedResult =
    product.relatedIds.length > 0
      ? await getProducts({
          includeIds: product.relatedIds.slice(0, 4),
          perPage: 4,
        })
      : null;

  const primaryCategory = product.categories[0];
  const shortHtml = sanitizeWooHtml(product.shortDescription);
  const fullHtml = sanitizeWooHtml(product.description);
  const nonVariationAttributes = product.attributes.filter(
    (attr) => !attr.variation && attr.options.length > 0
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-medium text-earth-muted"
      >
        <Link href="/" className="hover:text-forest">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <Link href="/shop" className="hover:text-forest">
          Shop
        </Link>
        {primaryCategory && (
          <>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <Link
              href={`/shop?category=${primaryCategory.slug}`}
              className="hover:text-forest"
            >
              {primaryCategory.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="text-earth">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6">
          <ProductGallery
            images={product.images}
            productName={product.name}
            packKind={packKindFor(primaryCategory?.slug ?? primaryCategory?.name)}
          />
        </div>

        <div className="space-y-6 lg:col-span-6">
          <div>
            {primaryCategory && (
              <Link
                href={`/shop?category=${primaryCategory.slug}`}
                className="inline-block text-xs font-semibold uppercase tracking-[0.18em] text-forest hover:underline"
              >
                {primaryCategory.name}
              </Link>
            )}
            <h1 className="mt-2 font-heading text-4xl font-light leading-[1.1] text-earth sm:text-5xl">
              {product.name}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              <a href="#reviews" className="inline-flex items-center gap-1.5 text-sm text-earth-muted hover:text-forest">
                <Stars value={product.averageRating ?? 0} />
                {product.ratingCount ? (
                  <span>
                    {(product.averageRating ?? 0).toFixed(1)} · {product.ratingCount}{" "}
                    {product.ratingCount === 1 ? "rating" : "ratings"}
                  </span>
                ) : (
                  <span>Be the first to rate</span>
                )}
              </a>
              {product.sku && <span className="text-xs text-earth-muted">SKU: {product.sku}</span>}
              <WishlistButton
                withLabel
                item={{ id: product.id, slug: product.slug, name: product.name, image: product.images[0]?.src ?? null, price: product.price }}
                className="min-h-[40px] rounded-lg px-2 text-earth hover:bg-cream-deep"
              />
            </div>
          </div>

          <VariantSelector
            productId={product.id}
            basePrice={product.price}
            baseRegularPrice={product.regularPrice}
            baseOnSale={product.onSale}
            baseStockStatus={product.stockStatus}
            basePurchasable={product.purchasable}
            attributes={product.attributes}
            variations={product.variations}
          />

          {product.greenMemberPrice && product.greenMemberPrice > 0 && (
            <GreenMemberStrip
              variant="detail"
              greenPrice={product.greenMemberPrice}
              sellingPrice={product.price}
            />
          )}

          {product.fssaiLicense && (
            <div className="flex items-start gap-3 rounded-2xl border border-forest/20 bg-forest-soft px-4 py-3.5 text-sm text-forest">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">
                  FSSAI License: {product.fssaiLicense}
                </p>
                <p className="mt-0.5 text-xs text-forest/85">
                  Product-specific FSSAI registration provided for this item.
                </p>
              </div>
            </div>
          )}

          {shortHtml && (
            <div
              className="woo-prose border-t border-border-soft pt-5 text-sm text-earth-muted sm:text-base"
              dangerouslySetInnerHTML={{ __html: shortHtml }}
            />
          )}

          {(product.weight || nonVariationAttributes.length > 0) && (
            <div className="rounded-2xl border border-border-soft bg-surface p-5">
              <h2 className="font-heading text-base font-semibold text-earth">
                Pack Details
              </h2>
              <dl className="mt-3 divide-y divide-border-soft text-sm">
                {product.weight && (
                  <div className="flex items-center justify-between py-2.5">
                    <dt className="text-earth-muted">Net Weight</dt>
                    <dd className="font-medium text-earth">{product.weight}</dd>
                  </div>
                )}
                {nonVariationAttributes.map((attr) => (
                  <div
                    key={attr.name}
                    className="flex items-center justify-between gap-4 py-2.5"
                  >
                    <dt className="text-earth-muted">{attr.name}</dt>
                    <dd className="text-right font-medium text-earth">
                      {attr.options.join(", ")}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <ul className="grid grid-cols-1 gap-2.5 text-sm text-earth sm:grid-cols-2">
            {siteConfig.trustStrip.map((item) => (
              <li key={item.id} className="flex items-center gap-2.5">
                <Check className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                {item.title}
              </li>
            ))}
          </ul>

          <p className="rounded-xl bg-cream-deep/65 px-4 py-3 text-xs leading-relaxed text-earth-muted">
            {siteConfig.commerce.checkoutNote}
          </p>
        </div>
      </div>

      {fullHtml && (
        <section className="mt-14 border-t border-border-soft pt-10">
          <h2 className="font-heading text-2xl font-semibold text-earth">
            Product Description
          </h2>
          <div
            className="woo-prose mt-4 max-w-3xl text-sm text-earth-muted sm:text-base"
            dangerouslySetInnerHTML={{ __html: fullHtml }}
          />
        </section>
      )}

      <Suspense fallback={<div className="mt-14 h-64 animate-pulse rounded-3xl bg-cream-deep" />}>
        <ProductReviews productId={product.id} productSlug={product.slug} />
      </Suspense>

      {relatedResult?.ok && relatedResult.data.length > 0 && (
        <section className="mt-14 border-t border-border-soft pt-10">
          <h2 className="mb-6 font-heading text-3xl font-light text-earth sm:text-4xl">
            You may also like
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedResult.data.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ProductDetailSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="aspect-square animate-pulse rounded-2xl bg-cream-deep lg:col-span-6" />
        <div className="space-y-4 lg:col-span-6">
          <div className="h-6 w-28 animate-pulse rounded-lg bg-cream-deep" />
          <div className="h-10 w-3/4 animate-pulse rounded-xl bg-cream-deep" />
          <div className="h-8 w-36 animate-pulse rounded-xl bg-cream-deep" />
          <div className="h-12 w-full animate-pulse rounded-xl bg-cream-deep" />
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: ProductPageParams;
}) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
