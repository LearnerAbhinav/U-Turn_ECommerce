"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, X } from "lucide-react";

interface FilterCategory {
  slug: string;
  label: string;
  count?: number;
}

interface ShopFiltersProps {
  categories: FilterCategory[];
  activeCategory: string;
  activeSearch: string;
  activeSort: string;
}

export function ShopFilters({
  categories,
  activeCategory,
  activeSearch,
  activeSort,
}: ShopFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = useState(activeSearch);
  const [isPending, startTransition] = useTransition();

  const navigateWithParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (!value) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    params.delete("page");
    const qs = params.toString();
    startTransition(() => {
      router.push(qs ? `/shop?${qs}` : "/shop");
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateWithParams({ q: searchValue.trim() || null });
  };

  return (
    <div className="space-y-5 lg:sticky lg:top-28 lg:rounded-2xl lg:border lg:border-border-soft lg:bg-surface lg:p-5">
      <form onSubmit={handleSearchSubmit} role="search" className="space-y-2">
        <label htmlFor="shop-search" className="hidden text-sm font-semibold text-earth lg:block">
          Search
        </label>
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-earth-muted"
            aria-hidden="true"
          />
          <input
            id="shop-search"
            type="search"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            placeholder="Search the pantry"
            aria-label="Search pantry products"
            className="min-h-[48px] w-full rounded-xl border border-border-soft bg-cream pr-10 pl-10 text-base text-earth placeholder:text-earth-muted/80 focus:border-forest focus:ring-4 focus:ring-forest/15 focus:outline-none lg:text-sm"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => {
                setSearchValue("");
                navigateWithParams({ q: null });
              }}
              aria-label="Clear search query"
              className="absolute top-1/2 right-1 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-lg text-earth-muted hover:text-earth"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <button type="submit" disabled={isPending} className="sr-only">
          Search
        </button>
      </form>

      <div className="flex items-center gap-2">
        <label htmlFor="shop-sort" className="shrink-0 text-sm font-semibold text-earth">
          Sort
        </label>
        <select
          id="shop-sort"
          value={activeSort}
          disabled={isPending}
          onChange={(e) =>
            navigateWithParams({
              sort: e.target.value === "newest" ? null : e.target.value,
            })
          }
          className="min-h-[44px] w-full rounded-xl border border-border-soft bg-cream px-3 text-sm font-medium text-earth focus:border-forest focus:outline-none"
        >
          <option value="newest">Newest</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
          <option value="title">Name: A to Z</option>
        </select>
      </div>

      <div>
        <p className="mb-2 hidden text-sm font-semibold text-earth lg:block">Category</p>
        <div
          id="categories"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0"
        >
          {[{ slug: "", label: "All products", count: undefined as number | undefined }, ...categories].map((cat) => {
            const isActive = cat.slug ? activeCategory === cat.slug : !activeCategory;
            return (
              <button
                key={cat.slug || "all"}
                type="button"
                onClick={() =>
                  navigateWithParams({ category: !cat.slug || isActive ? null : cat.slug })
                }
                aria-pressed={isActive}
                className={`inline-flex min-h-[44px] shrink-0 items-center justify-between gap-2 rounded-full border px-4 text-sm font-semibold whitespace-nowrap transition-colors lg:w-full lg:rounded-xl lg:border-transparent lg:px-3 lg:font-medium ${
                  isActive
                    ? "border-forest bg-forest text-cream lg:bg-forest-soft lg:text-forest lg:font-semibold"
                    : "border-border-soft bg-surface text-earth hover:border-forest/40 lg:bg-transparent lg:hover:bg-cream-deep"
                }`}
              >
                <span>{cat.label}</span>
                {typeof cat.count === "number" && cat.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                      isActive ? "bg-cream/20 text-cream lg:bg-surface lg:text-forest" : "bg-cream-deep text-earth-muted"
                    }`}
                  >
                    {cat.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      {isPending && <p className="text-xs text-earth-muted" role="status">Updating…</p>}
    </div>
  );
}
