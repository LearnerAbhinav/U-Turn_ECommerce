/**
 * Last-known-good catalog snapshot.
 *
 * Every successful catalog read from WooCommerce is remembered here. When
 * WordPress is slow or down, the catalog functions in ./client.ts answer from
 * this snapshot instead of showing an empty shop, so the website stays up.
 * Prices and stock may then be a little old; checkout still goes to
 * WooCommerce, so no order is ever placed against stale data.
 *
 * Storage: in memory (fast) plus a JSON file in the OS temp folder, so a
 * server restart keeps the snapshot. The file layer is best-effort: on hosts
 * with a read-only disk it silently does nothing.
 */
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { ProductCategory, StoreProduct } from "./types";

interface SnapshotData {
  savedAt: number;
  products: Record<string, StoreProduct>; // by product id
  categories: ProductCategory[];
}

const FILE = path.join(os.tmpdir(), "uturn4nature-catalog-snapshot.json");
const MAX_PRODUCTS = 2000;

type GlobalWithSnapshot = typeof globalThis & {
  __uturnCatalogSnapshot?: SnapshotData;
  __uturnCatalogSnapshotLoaded?: Promise<void>;
  __uturnCatalogSnapshotWrite?: ReturnType<typeof setTimeout>;
};
const g = globalThis as GlobalWithSnapshot;

function emptySnapshot(): SnapshotData {
  return { savedAt: 0, products: {}, categories: [] };
}

async function load(): Promise<SnapshotData> {
  if (!g.__uturnCatalogSnapshotLoaded) {
    g.__uturnCatalogSnapshotLoaded = (async () => {
      try {
        const raw = await fs.readFile(FILE, "utf8");
        const parsed = JSON.parse(raw) as SnapshotData;
        if (parsed && typeof parsed === "object" && parsed.products) {
          // Memory may already hold newer data from this process; keep it on top.
          const mem = g.__uturnCatalogSnapshot;
          g.__uturnCatalogSnapshot = mem
            ? {
                savedAt: Math.max(mem.savedAt, parsed.savedAt),
                products: { ...parsed.products, ...mem.products },
                categories: mem.categories.length ? mem.categories : parsed.categories,
              }
            : parsed;
        }
      } catch {
        // No file yet, or the disk is not readable: start empty.
      }
    })();
  }
  await g.__uturnCatalogSnapshotLoaded;
  if (!g.__uturnCatalogSnapshot) g.__uturnCatalogSnapshot = emptySnapshot();
  return g.__uturnCatalogSnapshot;
}

function scheduleWrite() {
  if (g.__uturnCatalogSnapshotWrite) return;
  g.__uturnCatalogSnapshotWrite = setTimeout(async () => {
    g.__uturnCatalogSnapshotWrite = undefined;
    try {
      const data = g.__uturnCatalogSnapshot;
      if (!data) return;
      data.savedAt = Date.now();
      const tmp = `${FILE}.${process.pid}.tmp`;
      await fs.writeFile(tmp, JSON.stringify(data), "utf8");
      await fs.rename(tmp, FILE);
    } catch {
      // Read-only disk: memory snapshot still works.
    }
  }, 2000);
  // Never keep the process alive just to write the snapshot.
  g.__uturnCatalogSnapshotWrite.unref?.();
}

/** Remember products from a successful read. Never throws. */
export async function rememberProducts(products: StoreProduct[]): Promise<void> {
  try {
    if (!products.length) return;
    const snap = await load();
    for (const p of products) snap.products[String(p.id)] = p;
    const ids = Object.keys(snap.products);
    if (ids.length > MAX_PRODUCTS) {
      for (const id of ids.slice(0, ids.length - MAX_PRODUCTS)) delete snap.products[id];
    }
    snap.savedAt = (snap.savedAt || 0) + 1;
    scheduleWrite();
  } catch {
    /* never break a page because of the snapshot */
  }
}

/** Remember the category list from a successful read. Never throws. */
export async function rememberCategories(categories: ProductCategory[]): Promise<void> {
  try {
    if (!categories.length) return;
    const snap = await load();
    snap.categories = categories;
    snap.savedAt = (snap.savedAt || 0) + 1;
    scheduleWrite();
  } catch {
    /* ignore */
  }
}

export interface SnapshotProductQuery {
  page?: number;
  perPage?: number;
  categoryId?: number;
  search?: string;
  orderby?: "date" | "price" | "popularity" | "title";
  order?: "asc" | "desc";
  featured?: boolean;
  includeIds?: number[];
}

/**
 * Answer a product-list query from the snapshot.
 * Returns null when the snapshot has nothing useful.
 */
export async function productsFromSnapshot(
  q: SnapshotProductQuery
): Promise<{ data: StoreProduct[]; total: number; totalPages: number } | null> {
  try {
    const snap = await load();
    let list = Object.values(snap.products);
    if (!list.length) return null;

    if (q.includeIds?.length) {
      const wanted = new Set(q.includeIds);
      list = list.filter((p) => wanted.has(p.id));
    }
    if (q.categoryId) {
      list = list.filter((p) => p.categories.some((c) => c.id === q.categoryId));
    }
    if (q.search?.trim()) {
      const s = q.search.trim().toLowerCase();
      list = list.filter((p) => `${p.name} ${p.sku ?? ""}`.toLowerCase().includes(s));
    }
    // "featured" is not stored on StoreProduct; the full list is a fine stand-in.

    const dir = q.order === "asc" ? 1 : -1;
    if (q.orderby === "price") {
      list.sort((a, b) => ((a.salePrice ?? a.regularPrice ?? 0) - (b.salePrice ?? b.regularPrice ?? 0)) * dir);
    } else if (q.orderby === "title") {
      list.sort((a, b) => a.name.localeCompare(b.name) * (q.order === "desc" ? -1 : 1));
    } else {
      // date / popularity / default: newest id first is the closest stand-in.
      list.sort((a, b) => (b.id - a.id) * (q.order === "asc" ? -1 : 1));
    }

    const perPage = Math.max(1, q.perPage ?? 12);
    const page = Math.max(1, q.page ?? 1);
    const total = list.length;
    return {
      data: list.slice((page - 1) * perPage, page * perPage),
      total,
      totalPages: Math.max(1, Math.ceil(total / perPage)),
    };
  } catch {
    return null;
  }
}

export async function productBySlugFromSnapshot(slug: string): Promise<StoreProduct | null> {
  try {
    const snap = await load();
    return Object.values(snap.products).find((p) => p.slug === slug) ?? null;
  } catch {
    return null;
  }
}

export async function categoriesFromSnapshot(): Promise<ProductCategory[] | null> {
  try {
    const snap = await load();
    return snap.categories.length ? snap.categories : null;
  } catch {
    return null;
  }
}
