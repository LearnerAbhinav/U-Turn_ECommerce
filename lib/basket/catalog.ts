import { getProducts, getProductVariations } from "@/lib/woocommerce/client";
import type { StoreProduct } from "@/lib/woocommerce/types";

/** One thing a member can put in the monthly basket: a simple product or one pack size. */
export interface BasketCatalogItem {
  /** WooCommerce id to order: the product id, or the variation id for a pack size. */
  productId: number;
  /** Parent product id (same as productId for simple products). */
  parentId: number;
  name: string;
  /** Pack size, e.g. "5 kg". Empty for simple products. */
  size: string;
  image: string | null;
  category: string;
  /** Normal selling price. */
  price: number;
  /** MRP, when higher than the selling price. */
  mrp: number | null;
  /** Green Member price, or null when the product has none (then the selling price applies). */
  memberPrice: number | null;
}

export interface BasketCatalog {
  ok: boolean;
  items: BasketCatalogItem[];
  categories: string[];
}

const NOT_FOR_BASKET = /green member|registration|subscription|wallet|recharge|gift card/i;

function sellingPrice(p: { salePrice: number | null; regularPrice: number; price: number }) {
  return p.salePrice ?? (p.price || p.regularPrice);
}

async function inBatches<T, R>(items: T[], size: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(...(await Promise.all(items.slice(i, i + size).map(fn))));
  }
  return out;
}

/**
 * Everything that can go into a monthly basket, with photos, categories and
 * every pack size of variable products. Reads go through the cached catalog
 * functions, so this is cheap after the first visit.
 */
export async function getBasketCatalog(): Promise<BasketCatalog> {
  const products: StoreProduct[] = [];
  let ok = false;
  for (let page = 1; page <= 4; page++) {
    const res = await getProducts({ perPage: 100, page, orderby: "title", order: "asc" });
    if (!res.ok) break;
    ok = true;
    products.push(...res.data);
    if (page >= res.totalPages) break;
  }

  const usable = products.filter(
    (p) => p.purchasable !== false && p.stockStatus !== "outofstock" && !NOT_FOR_BASKET.test(p.name)
  );

  const variable = usable.filter((p) => p.type === "variable" && p.variationIds.length > 0);
  const variationsByParent = new Map<number, Awaited<ReturnType<typeof getProductVariations>>>();
  await inBatches(variable, 6, async (p) => {
    variationsByParent.set(p.id, await getProductVariations(p.id));
  });

  const items: BasketCatalogItem[] = [];
  for (const p of usable) {
    const category = p.categories.find((c) => c.slug !== "uncategorized")?.name ?? "Other";
    const image = p.images[0]?.src ?? null;
    if (p.type === "variable") {
      for (const v of variationsByParent.get(p.id) ?? []) {
        if (!v.purchasable || v.stockStatus === "outofstock") continue;
        const price = sellingPrice(v);
        if (!price) continue;
        items.push({
          productId: v.id,
          parentId: p.id,
          name: p.name,
          size: Object.values(v.attributes).filter(Boolean).join(" · "),
          image: v.image?.src ?? image,
          category,
          price,
          mrp: v.regularPrice > price ? v.regularPrice : null,
          memberPrice: v.greenMemberPrice && v.greenMemberPrice < price ? v.greenMemberPrice : null,
        });
      }
      continue;
    }
    const price = sellingPrice(p);
    if (!price) continue;
    items.push({
      productId: p.id,
      parentId: p.id,
      name: p.name,
      size: p.weight || "",
      image,
      category,
      price,
      mrp: p.regularPrice > price ? p.regularPrice : null,
      memberPrice: p.greenMemberPrice && p.greenMemberPrice < price ? p.greenMemberPrice : null,
    });
  }

  const categories = Array.from(new Set(items.map((i) => i.category))).sort((a, b) => a.localeCompare(b));
  return { ok, items, categories };
}
