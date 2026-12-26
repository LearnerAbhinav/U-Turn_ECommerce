import { getProducts } from "@/lib/woocommerce/client";
import type { StoreProduct } from "@/lib/woocommerce/types";
import { fuzzySearch } from "./fuzzy";

/** Whole catalog (cached), for the forgiving search. */
export async function getAllProducts(): Promise<{ ok: boolean; data: StoreProduct[] }> {
  const data: StoreProduct[] = [];
  let ok = false;
  for (let page = 1; page <= 4; page++) {
    const res = await getProducts({ perPage: 100, page, orderby: "popularity", order: "desc" });
    if (!res.ok) break;
    ok = true;
    data.push(...res.data);
    if (page >= res.totalPages) break;
  }
  return { ok, data };
}

/** Search the catalog, tolerating spelling mistakes and Hindi/Hinglish words. */
export async function smartSearch(query: string, limit = 60) {
  const all = await getAllProducts();
  return { ok: all.ok, data: all.ok ? fuzzySearch(query, all.data, limit) : [] };
}
