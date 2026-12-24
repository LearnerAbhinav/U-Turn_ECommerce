/**
 * Matches the storefront's 12 staple categories (config/site.ts) to the real
 * WooCommerce categories, even when WordPress uses different names or slugs
 * (e.g. "Gur and Khand" / "gur-and-khand" for the "Gur & Sweeteners" tile).
 * Pure functions: no I/O.
 */
import type { ProductCategory, StoreProduct } from "@/lib/woocommerce/types";

/** Words that identify each staple in a WooCommerce category name or slug. */
const STAPLE_KEYWORDS: Record<string, string[]> = {
  "chakki-atta": ["atta", "flour"],
  "cold-pressed-oil": ["oil"],
  "a2-ghee": ["ghee"],
  "dal-pulses": ["dal", "daal", "pulse"],
  spices: ["spice", "masala"],
  "gur-khand": ["gur", "jaggery", "khand", "sweetener"],
  millets: ["millet"],
  rice: ["rice"],
  "pickles-papad": ["pickle", "papad", "achar"],
  "snacks-cookies": ["snack", "cookie", "biscuit"],
  gifts: ["gift", "hamper"],
  handicraft: ["handicraft", "craft"],
};

function tokens(cat: Pick<ProductCategory, "name" | "slug">): string {
  return `${cat.slug} ${cat.name}`.toLowerCase();
}

/**
 * Returns stapleSlug -> best matching live category.
 * Exact slug match wins; otherwise the keyword match with the most products.
 */
export function matchStapleCategories(
  stapleSlugs: string[],
  live: ProductCategory[]
): Map<string, ProductCategory> {
  const out = new Map<string, ProductCategory>();
  for (const slug of stapleSlugs) {
    const exact = live.find((c) => c.slug === slug);
    if (exact && exact.count > 0) {
      out.set(slug, exact);
      continue;
    }
    const words = STAPLE_KEYWORDS[slug] ?? [slug];
    const candidates = live
      .filter((c) => words.some((w) => new RegExp(`(^|[^a-z])${w}`).test(tokens(c))))
      .sort((a, b) => b.count - a.count);
    const best = candidates[0] ?? exact;
    if (best) out.set(slug, best);
  }
  return out;
}

/** Shoopy/plan items that are not real pantry products: never used as showcase photos. */
const NOT_A_PRODUCT = /green member|registration|subscription|wallet|recharge|sample/i;
const isShowcaseable = (p: StoreProduct) => !NOT_A_PRODUCT.test(p.name) && Boolean(p.images[0]?.src);

/** First in-stock product photo per category id (falls back to any product with a photo). */
export function photoByCategory(products: StoreProduct[]): Map<number, { src: string; alt: string }> {
  const out = new Map<number, { src: string; alt: string }>();
  const ordered = products.filter(isShowcaseable).sort(
    (a, b) => Number(b.stockStatus === "instock") - Number(a.stockStatus === "instock")
  );
  for (const p of ordered) {
    const img = p.images[0];
    if (!img?.src) continue;
    for (const c of p.categories) {
      if (!out.has(c.id)) out.set(c.id, { src: img.src, alt: img.alt || p.name });
    }
  }
  return out;
}

export interface HeroPhoto {
  src: string;
  alt: string;
  name: string;
  slug: string;
}

/** Picks up to 3 products with photos for the homepage hero: atta, mustard oil, ghee first. */
export function pickHeroPhotos(products: StoreProduct[]): HeroPhoto[] {
  const withPhoto = products.filter((p) => isShowcaseable(p) && p.stockStatus !== "outofstock");
  const wanted = [/chakki.*atta|atta/i, /mustard.*oil|oil/i, /ghee/i];
  const picked: StoreProduct[] = [];
  for (const re of wanted) {
    const hit = withPhoto.find((p) => re.test(p.name) && !picked.includes(p));
    if (hit) picked.push(hit);
  }
  for (const p of withPhoto) {
    if (picked.length >= 3) break;
    if (!picked.includes(p)) picked.push(p);
  }
  return picked.slice(0, 3).map((p) => ({
    src: p.images[0].src,
    alt: p.images[0].alt || p.name,
    name: p.name,
    slug: p.slug,
  }));
}
