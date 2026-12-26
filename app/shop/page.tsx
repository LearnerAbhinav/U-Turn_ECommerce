import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";
import { getCategories, getProducts } from "@/lib/woocommerce/client";
import { smartSearch } from "@/lib/search/catalog";
import { CatalogFallback } from "@/components/product/CatalogFallback";
import { ProductCard } from "@/components/product/ProductCard";
import { ShopFilters } from "@/components/shop/ShopFilters";
import { formatInr } from "@/lib/format";
import { matchStapleCategories } from "@/lib/catalog-matching";
import type { ProductCategory } from "@/lib/woocommerce/types";

export const metadata: Metadata = {
  title: "Shop Pantry Staples",
  description:
    "Browse homemade Indian pantry staples — chakki atta, cold-pressed oils, A2 ghee, dals, spices, gur, millets, rice, pickles, snacks, and gifts.",
};

function mergeCategories(live: ProductCategory[]) {
  // Staple tiles first (matched to the real WooCommerce category), then any other live categories.
  const matched = matchStapleCategories(
    siteConfig.stapleCategories.map((c) => c.slug),
    live
  );
  const out: Array<{ slug: string; label: string; count: number }> = [];
  const used = new Set<string>();
  for (const staple of siteConfig.stapleCategories) {
    const m = matched.get(staple.slug);
    if (!m || used.has(m.slug)) continue;
    used.add(m.slug);
    out.push({ slug: m.slug, label: staple.label, count: m.count });
  }
  for (const cat of live) {
    if (used.has(cat.slug) || cat.count === 0 || cat.slug === "uncategorized") continue;
    used.add(cat.slug);
    out.push({ slug: cat.slug, label: cat.name, count: cat.count });
  }
  return out;
}

function mapSortToWoo(sort: string): {
  orderby: "date" | "price" | "title";
  order: "asc" | "desc";
} {
  switch (sort) {
    case "price-asc":
      return { orderby: "price", order: "asc" };
    case "price-desc":
      return { orderby: "price", order: "desc" };
    case "title":
      return { orderby: "title", order: "asc" };
    default:
      return { orderby: "date", order: "desc" };
  }
}

function buildPageHref(
  params: { category?: string; q?: string; sort?: string },
  page: number
): string {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);
  if (params.sort && params.sort !== "newest") sp.set("sort", params.sort);
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return qs ? `/shop?${qs}` : "/shop";
}

type ShopSearchParams = Promise<{
  category?: string | string[];
  q?: string | string[];
  sort?: string | string[];
  page?: string | string[];
}>;

async function ShopResults({
  searchParams,
}: {
  searchParams: ShopSearchParams;
}) {
  const resolved = await searchParams;
  const activeCategory =
    typeof resolved.category === "string" ? resolved.category.trim() : "";
  const activeSearch = typeof resolved.q === "string" ? resolved.q.trim() : "";
  const activeSort =
    typeof resolved.sort === "string" ? resolved.sort.trim() : "newest";
  const currentPage = Math.max(
    1,
    Number.parseInt(
      typeof resolved.page === "string" ? resolved.page : "1",
      10
    ) || 1
  );

  const categoriesResult = await getCategories();
  const mergedCategories = mergeCategories(
    categoriesResult.ok ? categoriesResult.data : []
  );

  const matchedCategory = activeCategory
    ? categoriesResult.data.find((c) => c.slug === activeCategory) ??
      matchStapleCategories([activeCategory], categoriesResult.data).get(activeCategory)
    : undefined;

  // If user filtered by a curated category slug that doesn't exist in WooCommerce yet,
  // avoid fetching unrelated products.
  // When the category request itself failed, report the catalog as unavailable instead of empty.
  const missingRemoteCategory = Boolean(activeCategory && !matchedCategory);

  const sortOptions = mapSortToWoo(activeSort);
  const productsResult = activeSearch
    ? await searchPage(activeSearch, matchedCategory?.id, currentPage, activeSort)
    : missingRemoteCategory
    ? {
        ok: categoriesResult.ok,
        data: [],
        total: 0,
        totalPages: 1,
        source: categoriesResult.source,
      }
    : await getProducts({
        page: currentPage,
        perPage: 12,
        categoryId: matchedCategory?.id,
        search: activeSearch || undefined,
        orderby: sortOptions.orderby,
        order: sortOptions.order,
      });

  const activeCategoryLabel =
    mergedCategories.find((c) => c.slug === (matchedCategory?.slug ?? activeCategory))?.label ??
    matchedCategory?.name ??
    activeCategory;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <aside className="lg:col-span-3" aria-label="Filters">
        <ShopFilters
          categories={mergedCategories}
          activeCategory={matchedCategory?.slug ?? activeCategory}
          activeSearch={activeSearch}
          activeSort={activeSort}
        />
      </aside>

      <div className="space-y-6 lg:col-span-9">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-earth-muted">
        <p>
          {activeCategoryLabel
            ? `Showing ${activeCategoryLabel}`
            : "All Pantry Staples"}
          {activeSearch ? ` matching "${activeSearch}"` : ""}
        </p>
        {productsResult.ok && (
          <p className="font-medium text-earth">
            {productsResult.total}{" "}
            {productsResult.total === 1 ? "product" : "products"}
          </p>
        )}
      </div>

      {!productsResult.ok ? (
        <CatalogFallback mode="unavailable" showShopReset />
      ) : productsResult.data.length === 0 ? (
        <CatalogFallback
          mode="empty"
          showShopReset={Boolean(activeCategory || activeSearch)}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3">
            {productsResult.data.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {productsResult.totalPages > 1 && (
            <nav
              aria-label="Catalog pagination"
              className="flex items-center justify-center gap-2 pt-4"
            >
              {currentPage > 1 && (
                <Link
                  href={buildPageHref(
                    {
                      category: activeCategory || undefined,
                      q: activeSearch || undefined,
                      sort: activeSort,
                    },
                    currentPage - 1
                  )}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-border-soft bg-surface px-4 text-sm font-semibold text-earth hover:bg-cream-deep"
                >
                  Previous
                </Link>
              )}

              <span className="px-3 text-sm font-medium text-earth-muted">
                Page {currentPage} of {productsResult.totalPages}
              </span>

              {currentPage < productsResult.totalPages && (
                <Link
                  href={buildPageHref(
                    {
                      category: activeCategory || undefined,
                      q: activeSearch || undefined,
                      sort: activeSort,
                    },
                    currentPage + 1
                  )}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-border-soft bg-surface px-4 text-sm font-semibold text-earth hover:bg-cream-deep"
                >
                  Next
                </Link>
              )}
            </nav>
          )}
        </>
      )}
      </div>
    </div>
  );
}

function ShopLoadingSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-24 animate-pulse rounded-2xl border border-border-soft bg-surface" />
      <div className="grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-[360px] animate-pulse rounded-2xl border border-border-soft bg-surface"
          />
        ))}
      </div>
    </div>
  );
}

export default function ShopPage({
  searchParams,
}: {
  searchParams: ShopSearchParams;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <nav aria-label="Breadcrumb" className="text-sm text-earth-muted">
            <Link href="/" className="hover:text-forest">Home</Link> <span aria-hidden="true">/</span>{" "}
            <span className="font-semibold text-earth">Shop All</span>
          </nav>
          <h1 className="mt-2 font-heading text-5xl font-light text-earth sm:text-7xl">The Pantry</h1>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-earth-muted sm:text-base">
          Homemade staples from village self-help groups. Green Members get member prices on every product.
          Join for {formatInr(siteConfig.commerce.greenMember.feeInr)}, and the fee comes back on your next 4 orders.
        </p>
      </div>

      <Suspense fallback={<ShopLoadingSkeleton />}>
        <ShopResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}


/** Shop search: forgiving matches ranked by relevance (or by the chosen sort), 12 per page. */
async function searchPage(query: string, categoryId: number | undefined, page: number, sort: string | undefined) {
  const found = await smartSearch(query, 200);
  let data = categoryId ? found.data.filter((p) => p.categories.some((c) => c.id === categoryId)) : found.data;
  if (sort === "price-asc") data = [...data].sort((a, b) => a.price - b.price);
  else if (sort === "price-desc") data = [...data].sort((a, b) => b.price - a.price);
  else if (sort === "title") data = [...data].sort((a, b) => a.name.localeCompare(b.name));
  const perPage = 12;
  return {
    ok: found.ok,
    data: data.slice((page - 1) * perPage, page * perPage),
    total: data.length,
    totalPages: Math.max(1, Math.ceil(data.length / perPage)),
    source: "wc-v3" as const,
  };
}
