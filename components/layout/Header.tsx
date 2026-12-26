"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Heart, Leaf, Loader2, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { siteConfig } from "@/config/site";
import { formatInr } from "@/lib/format";
import { useCart } from "@/components/cart/CartProvider";
import { useAuth } from "@/components/auth/AuthProvider";
import type { SearchSuggestion } from "@/app/api/products/search/route";
import { BrandLogo } from "./BrandLogo";

export function Header() {
  const router = useRouter();
  const { cart, openCart, isLoading: cartLoading } = useCart();
  const { user, isMember, isLoading: authLoading } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const focusTimer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setIsSearching(true);
      setSearchFailed(false);
      try {
        const res = await fetch(
          `/api/products/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        const data = (await res.json()) as {
          ok: boolean;
          items: SearchSuggestion[];
        };
        if (!controller.signal.aborted) {
          setSuggestions(data.items ?? []);
          setSearchFailed(!data.ok);
        }
      } catch (err) {
        if ((err as { name?: string }).name !== "AbortError") {
          setSuggestions([]);
          setSearchFailed(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, searchOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : "/shop");
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-all duration-200 ${
          scrolled
            ? "border-b border-border-soft bg-cream/95 shadow-xs backdrop-blur-md"
            : "border-b border-transparent bg-cream/90 backdrop-blur-sm"
        }`}
      >
        <div
          className={`mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 transition-all duration-200 sm:px-6 lg:px-8 ${
            scrolled ? "py-1.5" : "py-3"
          }`}
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-earth transition-colors hover:bg-cream-deep md:hidden"
              aria-expanded={mobileMenuOpen}
              aria-label={
                mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
              }
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
            <BrandLogo compact={scrolled} />
          </div>

          <nav
            className="hidden items-center gap-1 md:flex"
            aria-label="Main navigation"
          >
            {siteConfig.nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-xl px-3 text-sm font-medium text-earth transition-colors hover:bg-cream-deep hover:text-forest"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open product search"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl text-earth transition-colors hover:bg-cream-deep hover:text-forest sm:px-3"
            >
              <Search className="h-5 w-5" />
              <span className="hidden text-sm font-medium xl:inline">Search</span>
            </button>

            <Link
              href="/wishlist"
              aria-label="My wishlist"
              className="hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-earth transition-colors hover:bg-cream-deep hover:text-blossom sm:inline-flex"
            >
              <Heart className="h-5 w-5" aria-hidden="true" />
            </Link>

            {!authLoading && (
              <Link
                href={user ? "/account" : "/login"}
                aria-label={user ? "My account" : "Log in"}
                className="hidden min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl text-earth transition-colors hover:bg-cream-deep hover:text-forest sm:inline-flex sm:px-3"
              >
                {isMember ? (
                  <Leaf className="h-5 w-5 text-forest" aria-hidden="true" />
                ) : (
                  <User className="h-5 w-5" aria-hidden="true" />
                )}
                <span className="hidden whitespace-nowrap text-sm font-medium xl:inline">
                  {user ? (isMember ? "Green Member" : user.name.split(" ")[0]) : "Log in"}
                </span>
              </Link>
            )}

            <button
              type="button"
              onClick={openCart}
              aria-label={`Open cart (${cartLoading ? "loading" : cart.itemCount} items)`}
              className="relative inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border-soft bg-surface px-3.5 text-sm font-semibold text-forest shadow-2xs transition-colors hover:border-forest/30 hover:bg-forest-soft"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-forest px-1.5 py-0.5 text-xs font-semibold text-cream">
                {cartLoading ? "–" : cart.itemCount}
              </span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            className="border-t border-border-soft bg-cream px-4 py-3 md:hidden"
            aria-label="Mobile navigation"
          >
            <ul className="flex flex-col gap-1">
              {siteConfig.nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-xl px-3 text-base font-medium text-earth transition-colors hover:bg-cream-deep hover:text-forest"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              {!authLoading && (
                <li>
                  <Link
                    href={user ? "/account" : "/login"}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-base font-semibold text-forest transition-colors hover:bg-cream-deep"
                  >
                    <User className="h-5 w-5" aria-hidden="true" />
                    {user ? "My account" : "Log in"}
                  </Link>
                </li>
              )}
              <li>
                <Link
                  href="/wishlist"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center gap-2 rounded-xl px-3 text-base font-medium text-earth transition-colors hover:bg-cream-deep"
                >
                  <Heart className="h-5 w-5 text-blossom" aria-hidden="true" />
                  My wishlist
                </Link>
              </li>
            </ul>
          </nav>
        )}
      </header>

      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-24"
          role="dialog"
          aria-modal="true"
          aria-label="Search pantry products"
        >
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search overlay"
            className="fixed inset-0 bg-earth/45 backdrop-blur-xs"
          />

          <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-3xl border border-border-soft bg-cream shadow-2xl">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-2 border-b border-border-soft bg-surface px-4 py-3 sm:px-5"
            >
              <Search
                className="h-5 w-5 shrink-0 text-forest"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => {
                  const next = e.target.value;
                  setQuery(next);
                  if (next.trim().length < 2) {
                    setSuggestions([]);
                    setIsSearching(false);
                    setSearchFailed(false);
                  }
                }}
                placeholder="Search chakki atta, mustard oil, A2 ghee, gur..."
                aria-label="Search pantry products"
                className="min-h-[44px] flex-1 bg-transparent text-sm text-earth placeholder:text-earth-muted/75 focus:outline-none sm:text-base"
              />
              {isSearching && (
                <Loader2
                  className="h-4 w-4 shrink-0 animate-spin text-forest"
                  aria-hidden="true"
                />
              )}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-earth-muted hover:bg-cream-deep hover:text-earth"
              >
                <X className="h-5 w-5" />
              </button>
            </form>

            <div className="max-h-[65vh] overflow-y-auto p-4 sm:p-5">
              {query.trim().length < 2 ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-earth-muted">
                    Popular Pantry Aisles
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {siteConfig.stapleCategories.slice(0, 8).map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/shop?category=${cat.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="inline-flex min-h-[44px] items-center rounded-xl border border-border-soft bg-surface px-3.5 text-xs font-semibold text-earth transition-colors hover:border-forest/40 hover:bg-forest-soft"
                      >
                        {cat.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : searchFailed ? (
                <p className="py-4 text-sm text-earth-muted">
                  Live suggestions are temporarily unavailable. Press Enter to
                  browse the full catalog.
                </p>
              ) : isSearching ? (
                <p className="py-4 text-sm text-earth-muted">
                  Searching our pantry...
                </p>
              ) : suggestions.length === 0 ? (
                <div className="py-4 text-sm text-earth-muted">
                  <p>
                    No live items matched &ldquo;{query.trim()}&rdquo; right now.
                  </p>
                  <Link
                    href={`/shop?q=${encodeURIComponent(query.trim())}`}
                    onClick={() => setSearchOpen(false)}
                    className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-forest hover:underline"
                  >
                    <span>Browse full pantry</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  <ul className="divide-y divide-border-soft rounded-2xl border border-border-soft bg-surface">
                    {suggestions.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/product/${item.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex min-h-[64px] items-center gap-3.5 px-4 py-2.5 transition-colors hover:bg-cream-deep/60"
                        >
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border-soft bg-cream-deep">
                            <Image
                              src={item.image || "/images/category-placeholder.svg"}
                              alt={item.name}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-earth">
                              {item.name}
                            </p>
                            <p className="text-xs text-earth-muted">
                              {item.category}
                              {item.weight ? ` · ${item.weight}` : ""}
                            </p>
                          </div>
                          <span className="text-sm font-semibold text-forest">
                            {formatInr(item.price)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-2">
                    <Link
                      href={`/shop?q=${encodeURIComponent(query.trim())}`}
                      onClick={() => setSearchOpen(false)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-forest px-4 text-sm font-semibold text-cream transition-colors hover:bg-forest-hover"
                    >
                      <span>View all results for &ldquo;{query.trim()}&rdquo;</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
