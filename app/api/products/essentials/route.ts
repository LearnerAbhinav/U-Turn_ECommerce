import { NextResponse } from "next/server";
import { getProducts } from "@/lib/woocommerce/client";
import type { StoreProduct } from "@/lib/woocommerce/types";
import type { QuickAddItem } from "@/app/api/products/suggest/route";

const NOT_SHOWN = /green member|registration|subscription|wallet|recharge|sample/i;
// Used when fewer than 3 products are starred "Featured" in WP Admin.
const FALLBACK_KEYWORDS = [/atta/i, /oil/i, /ghee/i];

const usable = (p: StoreProduct) =>
  p.type !== "variable" && p.purchasable !== false && p.stockStatus !== "outofstock" && p.price >= 20 && !NOT_SHOWN.test(p.name);

const toItem = (p: StoreProduct): QuickAddItem => ({
  id: p.id,
  name: p.name,
  image: p.images[0]?.src ?? null,
  price: p.salePrice ?? p.price,
  memberPrice: p.greenMemberPrice ?? null,
  size: p.weight || "",
  slug: p.slug,
  rating: p.averageRating ?? 0,
  ratingCount: p.ratingCount ?? 0,
});

/**
 * "Top selling essentials": the products starred as Featured in WP Admin
 * (first 3). Until 3 are starred, it fills in an atta, an oil and a ghee.
 */
export async function GET() {
  const picked: StoreProduct[] = [];
  const featured = await getProducts({ featured: true, perPage: 12, orderby: "popularity", order: "desc" });
  if (featured.ok) picked.push(...featured.data.filter(usable).slice(0, 3));

  if (picked.length < 3) {
    const all = await getProducts({ perPage: 100, orderby: "popularity", order: "desc" });
    if (all.ok) {
      for (const kw of FALLBACK_KEYWORDS) {
        if (picked.length >= 3) break;
        const p = all.data.find((x) => usable(x) && kw.test(x.name) && !picked.some((q) => q.id === x.id));
        if (p) picked.push(p);
      }
      for (const p of all.data) {
        if (picked.length >= 3) break;
        if (usable(p) && !picked.some((q) => q.id === p.id)) picked.push(p);
      }
    }
  }
  return NextResponse.json({ ok: picked.length > 0, items: picked.map(toItem) });
}
