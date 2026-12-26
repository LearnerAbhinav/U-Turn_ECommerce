import { NextResponse } from "next/server";
import { getProducts } from "@/lib/woocommerce/client";

export interface QuickAddItem {
  id: number;
  name: string;
  image: string | null;
  price: number;
  memberPrice: number | null;
  size: string;
  slug?: string;
  rating?: number;
  ratingCount?: number;
}

const NOT_SUGGESTED = /green member|registration|subscription|wallet|recharge|sample/i;

/** Popular, in-stock single-size products for one-tap "quick add" at checkout. */
export async function GET() {
  const res = await getProducts({ perPage: 40, orderby: "popularity", order: "desc" });
  if (!res.ok) return NextResponse.json({ ok: false, items: [] satisfies QuickAddItem[] });
  const items: QuickAddItem[] = res.data
    .filter(
      (p) =>
        p.type !== "variable" &&
        p.purchasable !== false &&
        p.stockStatus !== "outofstock" &&
        p.price >= 20 && // skip placeholder prices like Rs 1
        !NOT_SUGGESTED.test(p.name)
    )
    .slice(0, 20)
    .map((p) => ({
      id: p.id,
      name: p.name,
      image: p.images[0]?.src ?? null,
      price: p.salePrice ?? p.price,
      memberPrice: p.greenMemberPrice ?? null,
      size: p.weight || "",
      slug: p.slug,
      rating: p.averageRating ?? 0,
      ratingCount: p.ratingCount ?? 0,
    }));
  return NextResponse.json({ ok: true, items });
}
