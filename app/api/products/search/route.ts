import { NextResponse } from "next/server";
import { getProducts } from "@/lib/woocommerce/client";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/security/rate-limit";

export interface SearchSuggestion {
  id: number;
  name: string;
  slug: string;
  price: number;
  image: string | null;
  category: string;
  weight: string;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 60);
  const wait = rateLimit("search", clientIp(request), 120, 60 * 1000);
  if (wait) return tooManyRequests(wait, "Too many searches. Please wait a moment.");

  if (q.length < 2) {
    return NextResponse.json({ ok: true, items: [] satisfies SearchSuggestion[] });
  }

  const result = await getProducts({
    search: q,
    perPage: 6,
    orderby: "title",
    order: "asc",
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        items: [] satisfies SearchSuggestion[],
        message: "Search is temporarily unavailable.",
      },
      { status: 200 }
    );
  }

  const items: SearchSuggestion[] = result.data.map((product) => ({
    id: product.id,
    name: product.name,
    slug: product.slug,
    price: product.price,
    image: product.images[0]?.src ?? null,
    category: product.categories[0]?.name ?? "Pantry Staple",
    weight: product.weight,
  }));

  return NextResponse.json({ ok: true, items });
}
