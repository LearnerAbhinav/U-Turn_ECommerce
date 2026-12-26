import dns from "node:dns";
import { cacheLife, cacheTag } from "next/cache";
import { siteConfig } from "@/config/site";
import { getServerEnv, isWooRestConfigured } from "@/lib/env";
import { decodeHtmlEntities, minorUnitsToRupees } from "@/lib/format";
import type {
  CatalogResult,
  ProductCategory,
  ProductImage,
  ProductVariation,
  StoreProduct,
  WcStoreCategory,
  WcStoreProduct,
  WcV3Category,
  WcV3MetaData,
  WcV3Product,
  WcV3ProductVariation,
} from "./types";
import {
  categoriesFromSnapshot,
  productBySlugFromSnapshot,
  productsFromSnapshot,
  rememberCategories,
  rememberProducts,
} from "./snapshot";

if (typeof dns.setDefaultResultOrder === "function") {
  dns.setDefaultResultOrder("ipv4first");
}

const REQUEST_TIMEOUT_MS = 15000;
const CONFIRMED_MUSTARD_OIL_FSSAI = "22721442000233";

function parsePrice(value: string | null | undefined): number {
  if (!value) return 0;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Adds the unit to a WooCommerce weight, which the API returns as a bare number.
 * Must match WooCommerce > Settings > Products > Weight unit.
 */
const STORE_WEIGHT_UNIT = "kg";

function formatWeight(value: string | null | undefined): string {
  const trimmed = value?.trim() ?? "";
  const numeric = Number(trimmed);
  return trimmed && numeric > 0 ? `${numeric} ${STORE_WEIGHT_UNIT}` : "";
}

function normalizeStockStatus(
  status: string | undefined
): "instock" | "outofstock" | "onbackorder" {
  if (status === "outofstock") return "outofstock";
  if (status === "onbackorder") return "onbackorder";
  return "instock";
}

function extractFssaiLicense(
  metaData: WcV3MetaData[] | undefined,
  productName: string,
  productSlug: string
): string | null {
  if (metaData && metaData.length > 0) {
    for (const meta of metaData) {
      if (
        siteConfig.legal.fssaiMetaKeys.includes(
          meta.key.toLowerCase() as (typeof siteConfig.legal.fssaiMetaKeys)[number]
        ) &&
        typeof meta.value === "string" &&
        meta.value.trim().length > 0
      ) {
        return meta.value.trim();
      }
    }
  }

  // Confirmed per-product FSSAI license for Mustard Oil only.
  const isMustardOil =
    /\bmustard\b.*\boil\b/i.test(productName) ||
    productSlug.toLowerCase().includes("mustard-oil");

  return isMustardOil ? CONFIRMED_MUSTARD_OIL_FSSAI : null;
}

function normalizeV3Images(images: WcV3Product["images"]): ProductImage[] {
  if (!Array.isArray(images)) return [];
  return images
    .filter((img) => Boolean(img?.src))
    .map((img) => ({
      id: img.id,
      src: img.src,
      alt: img.alt || img.name || "",
    }));
}

function normalizeV3Product(
  raw: WcV3Product,
  variations: ProductVariation[] = []
): StoreProduct {
  const price = parsePrice(raw.price);
  const regularPrice = parsePrice(raw.regular_price) || price;
  const salePrice = raw.sale_price ? parsePrice(raw.sale_price) : null;

  return {
    id: raw.id,
    name: decodeHtmlEntities(raw.name),
    slug: raw.slug,
    type: raw.type,
    shortDescription: raw.short_description || "",
    description: raw.description || "",
    sku: raw.sku || "",
    price,
    regularPrice,
    salePrice,
    onSale: Boolean(raw.on_sale),
    purchasable: Boolean(raw.purchasable),
    stockStatus: normalizeStockStatus(raw.stock_status),
    stockQuantity: raw.stock_quantity ?? null,
    weight: formatWeight(raw.weight),
    categories: Array.isArray(raw.categories)
      ? raw.categories.map((cat) => ({
          ...cat,
          name: decodeHtmlEntities(cat.name),
        }))
      : [],
    images: normalizeV3Images(raw.images),
    attributes: Array.isArray(raw.attributes)
      ? raw.attributes.map((attr) => ({
          id: attr.id,
          name: attr.name,
          variation: Boolean(attr.variation),
          options: Array.isArray(attr.options) ? attr.options : [],
        }))
      : [],
    variationIds: Array.isArray(raw.variations) ? raw.variations : [],
    variations,
    relatedIds: Array.isArray(raw.related_ids) ? raw.related_ids : [],
    fssaiLicense: extractFssaiLicense(raw.meta_data, raw.name, raw.slug),
    greenMemberPrice: extractGreenMemberPrice(raw),
    averageRating: Number(raw.average_rating) || 0,
    ratingCount: Number(raw.rating_count) || 0,
  };
}

function extractGreenMemberPrice(raw: WcV3Product): number | null {
  // Set by the uturn-green-member plugin via woocommerce_rest_prepare_product_object.
  const value = Number(
    (raw as unknown as { ut_green_member_price?: unknown }).ut_green_member_price
  );
  return Number.isFinite(value) && value > 0 ? value : null;
}

function normalizeV3Variation(raw: WcV3ProductVariation): ProductVariation {
  const green = Number((raw as unknown as { ut_green_member_price?: unknown }).ut_green_member_price);
  const price = parsePrice(raw.price);
  const regularPrice = parsePrice(raw.regular_price) || price;
  const salePrice = raw.sale_price ? parsePrice(raw.sale_price) : null;
  const attributes: Record<string, string> = {};

  for (const attr of raw.attributes ?? []) {
    if (attr.name) {
      attributes[attr.name] = attr.option;
    }
  }

  return {
    id: raw.id,
    sku: raw.sku || "",
    price,
    regularPrice,
    salePrice,
    onSale: Boolean(raw.on_sale),
    purchasable: Boolean(raw.purchasable),
    stockStatus: normalizeStockStatus(raw.stock_status),
    stockQuantity: raw.stock_quantity ?? null,
    weight: formatWeight(raw.weight),
    image: raw.image?.src
      ? {
          id: raw.image.id,
          src: raw.image.src,
          alt: raw.image.alt || raw.image.name || "",
        }
      : null,
    attributes,
    greenMemberPrice: Number.isFinite(green) && green > 0 ? green : null,
  };
}

function normalizeStoreProduct(raw: WcStoreProduct): StoreProduct {
  const minorUnit = raw.prices?.currency_minor_unit ?? 2;
  const price = minorUnitsToRupees(raw.prices?.price, minorUnit);
  const regularPrice =
    minorUnitsToRupees(raw.prices?.regular_price, minorUnit) || price;
  const salePrice =
    raw.on_sale && raw.prices?.sale_price
      ? minorUnitsToRupees(raw.prices.sale_price, minorUnit)
      : null;

  return {
    id: raw.id,
    name: decodeHtmlEntities(raw.name),
    slug: raw.slug,
    type: raw.type,
    shortDescription: raw.short_description || "",
    description: raw.description || "",
    sku: raw.sku || "",
    price,
    regularPrice,
    salePrice,
    onSale: Boolean(raw.on_sale),
    purchasable: Boolean(raw.is_purchasable),
    stockStatus: raw.is_on_backorder
      ? "onbackorder"
      : raw.is_in_stock
        ? "instock"
        : "outofstock",
    stockQuantity: null,
    weight: "",
    categories: Array.isArray(raw.categories)
      ? raw.categories.map((cat) => ({
          ...cat,
          name: decodeHtmlEntities(cat.name),
        }))
      : [],
    images: Array.isArray(raw.images)
      ? raw.images
          .filter((img) => Boolean(img?.src))
          .map((img) => ({
            id: img.id,
            src: img.src,
            alt: img.alt || img.name || "",
          }))
      : [],
    attributes: Array.isArray(raw.attributes)
      ? raw.attributes.map((attr) => ({
          id: attr.id,
          name: attr.name,
          variation: Boolean(attr.has_variations),
          options: Array.isArray(attr.terms)
            ? attr.terms.map((t) => t.name)
            : [],
        }))
      : [],
    variationIds: Array.isArray(raw.variations)
      ? raw.variations.map((v) => v.id)
      : [],
    variations: [],
    relatedIds: [],
    fssaiLicense: extractFssaiLicense(undefined, raw.name, raw.slug),
    greenMemberPrice: null,
    averageRating: Number((raw as unknown as { average_rating?: string }).average_rating) || 0,
    ratingCount: Number((raw as unknown as { review_count?: number }).review_count) || 0,
  };
}

function buildBasicAuthHeader(key: string, secret: string): string {
  const token = Buffer.from(`${key}:${secret}`, "utf8").toString("base64");
  return `Basic ${token}`;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  retries = 1
): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await fetch(url, {
        ...init,
        signal: controller.signal,
      });
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        continue;
      }
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastError;
}

export interface ProductQueryOptions {
  page?: number;
  perPage?: number;
  categoryId?: number;
  search?: string;
  orderby?: "date" | "price" | "popularity" | "title";
  order?: "asc" | "desc";
  featured?: boolean;
  includeIds?: number[];
  sku?: string;
}

/** The ₹99 Green Member product is sold only through the opt-in, never listed in the shop. */
export function isMembershipProduct(p: { sku?: string | null; name?: string }): boolean {
  if (p.sku && p.sku === siteConfig.commerce.greenMember.membershipSku) return true;
  return /green member (registration|membership)/i.test(p.name ?? "");
}

async function fetchProductsCached(
  baseUrl: string,
  consumerKey: string,
  consumerSecret: string,
  options: ProductQueryOptions
): Promise<CatalogResult<StoreProduct[]>> {
  // Shared across all server instances (Vercel), so the store is not asked again on every cold start.
  "use cache: remote";
  cacheLife("minutes");
  cacheTag("products");

  const useV3 = Boolean(consumerKey && consumerSecret);
  const page = options.page ?? 1;
  const perPage = options.perPage ?? 24;

  const params = new URLSearchParams({
    page: String(page),
    per_page: String(perPage),
  });

  if (options.search) params.set("search", options.search);
  if (options.categoryId) params.set("category", String(options.categoryId));
  if (options.orderby) params.set("orderby", options.orderby);
  if (options.order) params.set("order", options.order);
  if (options.featured !== undefined) {
    params.set("featured", String(options.featured));
  }
  if (options.includeIds && options.includeIds.length > 0) {
    params.set("include", options.includeIds.join(","));
  }
  if (options.sku) params.set("sku", options.sku);

  if (useV3) {
    params.set("status", "publish");
    // Lists never show the long description: ask only for the fields we use (much smaller and faster).
    params.set(
      "_fields",
      "id,name,slug,type,price,regular_price,sale_price,on_sale,purchasable,stock_status,stock_quantity,weight,categories,images,attributes,variations,related_ids,short_description,sku,meta_data,ut_green_member_price,average_rating,rating_count,featured"
    );
    const url = `${baseUrl.replace(/\/+$/, "")}/wp-json/wc/v3/products?${params.toString()}`;
    const res = await fetchWithTimeout(url, {
      headers: {
        Authorization: buildBasicAuthHeader(consumerKey, consumerSecret),
        Accept: "application/json",
      },
    });
    if (!res.ok) {
      throw new Error(`WooCommerce v3 products error: ${res.status}`);
    }
    const raw = (await res.json()) as WcV3Product[];
    const total = Number.parseInt(res.headers.get("X-WP-Total") ?? "", 10);
    const totalPages = Number.parseInt(
      res.headers.get("X-WP-TotalPages") ?? "",
      10
    );

    return {
      ok: true,
      data: raw.map((item) => normalizeV3Product(item)),
      total: Number.isFinite(total) ? total : raw.length,
      totalPages: Number.isFinite(totalPages) ? totalPages : 1,
      source: "wc-v3",
    };
  }

  // Public Store API fallback when consumer keys are not yet configured
  const url = `${baseUrl.replace(/\/+$/, "")}/wp-json/wc/store/v1/products?${params.toString()}`;
  const res = await fetchWithTimeout(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`WooCommerce Store API products error: ${res.status}`);
  }
  const raw = (await res.json()) as WcStoreProduct[];
  const total = Number.parseInt(res.headers.get("X-WP-Total") ?? "", 10);
  const totalPages = Number.parseInt(
    res.headers.get("X-WP-TotalPages") ?? "",
    10
  );

  return {
    ok: true,
    data: raw.map(normalizeStoreProduct),
    total: Number.isFinite(total) ? total : raw.length,
    totalPages: Number.isFinite(totalPages) ? totalPages : 1,
    source: "wc-store",
  };
}

export async function getProducts(
  options: ProductQueryOptions = {}
): Promise<CatalogResult<StoreProduct[]>> {
  try {
    const env = getServerEnv();
    const result = await fetchProductsCached(
      env.WC_BASE_URL,
      env.WC_CONSUMER_KEY,
      env.WC_CONSUMER_SECRET,
      options
    );
    if (result.ok) void rememberProducts(result.data);
    // Hide the membership product from shop lists, search and bestsellers.
    if (result.ok && !options.sku && !options.includeIds?.length) {
      const visible = result.data.filter((p) => !isMembershipProduct(p));
      const hidden = result.data.length - visible.length;
      return hidden ? { ...result, data: visible, total: Math.max(0, result.total - hidden) } : result;
    }
    return result;
  } catch (error) {
    console.warn("[woocommerce] getProducts failed:", error);
    const snap = await productsFromSnapshot(options);
    if (snap) {
      console.warn("[woocommerce] serving products from last-known-good snapshot");
      const data = options.sku
        ? snap.data.filter((p) => p.sku === options.sku)
        : snap.data.filter((p) => options.includeIds?.length || !isMembershipProduct(p));
      return { ok: true, ...snap, data, source: "unavailable", stale: true };
    }
    return {
      ok: false,
      data: [],
      total: 0,
      totalPages: 1,
      source: "unavailable",
      errorMessage:
        error instanceof Error ? error.message : "Catalog request failed",
    };
  }
}

async function fetchCategoriesCached(
  baseUrl: string,
  consumerKey: string,
  consumerSecret: string
): Promise<CatalogResult<ProductCategory[]>> {
  // Shared across all server instances (Vercel), so the store is not asked again on every cold start.
  "use cache: remote";
  cacheLife("hours");
  cacheTag("categories");

  const useV3 = Boolean(consumerKey && consumerSecret);
  const cleanBase = baseUrl.replace(/\/+$/, "");

  if (useV3) {
    const url = `${cleanBase}/wp-json/wc/v3/products/categories?per_page=100&hide_empty=false`;
    const res = await fetchWithTimeout(url, {
      headers: {
        Authorization: buildBasicAuthHeader(consumerKey, consumerSecret),
        Accept: "application/json",
      },
    });
    if (!res.ok) {
      throw new Error(`WooCommerce v3 categories error: ${res.status}`);
    }
    const raw = (await res.json()) as WcV3Category[];
    const categories: ProductCategory[] = raw
      .filter((c) => c.slug !== "uncategorized")
      .map((c) => ({
        id: c.id,
        name: decodeHtmlEntities(c.name),
        slug: c.slug,
        parent: c.parent,
        description: c.description || "",
        count: c.count,
        imageSrc: c.image?.src ?? null,
        imageAlt: c.image?.alt || c.name,
      }));
    return {
      ok: true,
      data: categories,
      total: categories.length,
      totalPages: 1,
      source: "wc-v3",
    };
  }

  const url = `${cleanBase}/wp-json/wc/store/v1/products/categories?per_page=100`;
  const res = await fetchWithTimeout(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`WooCommerce Store API categories error: ${res.status}`);
  }
  const raw = (await res.json()) as WcStoreCategory[];
  const categories: ProductCategory[] = raw
    .filter((c) => c.slug !== "uncategorized")
    .map((c) => ({
      id: c.id,
      name: decodeHtmlEntities(c.name),
      slug: c.slug,
      parent: c.parent,
      description: c.description || "",
      count: c.count,
      imageSrc: c.image?.src ?? null,
      imageAlt: c.image?.alt || c.name,
    }));

  return {
    ok: true,
    data: categories,
    total: categories.length,
    totalPages: 1,
    source: "wc-store",
  };
}

export async function getCategories(): Promise<
  CatalogResult<ProductCategory[]>
> {
  try {
    const env = getServerEnv();
    const result = await fetchCategoriesCached(
      env.WC_BASE_URL,
      env.WC_CONSUMER_KEY,
      env.WC_CONSUMER_SECRET
    );
    if (result.ok) void rememberCategories(result.data);
    return result;
  } catch (error) {
    console.warn("[woocommerce] getCategories failed:", error);
    const snap = await categoriesFromSnapshot();
    if (snap) {
      return { ok: true, data: snap, total: snap.length, totalPages: 1, source: "unavailable", stale: true };
    }
    return {
      ok: false,
      data: [],
      total: 0,
      totalPages: 1,
      source: "unavailable",
      errorMessage:
        error instanceof Error ? error.message : "Categories request failed",
    };
  }
}

async function fetchProductBySlugCached(
  baseUrl: string,
  consumerKey: string,
  consumerSecret: string,
  slug: string
): Promise<CatalogResult<StoreProduct | null>> {
  // Shared across all server instances (Vercel), so the store is not asked again on every cold start.
  "use cache: remote";
  cacheLife("minutes");
  cacheTag("products", `product-${slug}`);

  const cleanBase = baseUrl.replace(/\/+$/, "");
  const useV3 = Boolean(consumerKey && consumerSecret);

  if (useV3) {
    const authHeader = buildBasicAuthHeader(consumerKey, consumerSecret);
    const url = `${cleanBase}/wp-json/wc/v3/products?slug=${encodeURIComponent(slug)}&status=publish`;
    const res = await fetchWithTimeout(url, {
      headers: {
        Authorization: authHeader,
        Accept: "application/json",
      },
    });
    if (!res.ok) {
      throw new Error(`WooCommerce v3 product detail error: ${res.status}`);
    }
    const list = (await res.json()) as WcV3Product[];
    const item = list[0];
    if (!item) {
      return {
        ok: true,
        data: null,
        total: 0,
        totalPages: 1,
        source: "wc-v3",
      };
    }

    let variations: ProductVariation[] = [];
    if (item.type === "variable" && item.variations.length > 0) {
      const varUrl = `${cleanBase}/wp-json/wc/v3/products/${item.id}/variations?per_page=100`;
      const varRes = await fetchWithTimeout(varUrl, {
        headers: {
          Authorization: authHeader,
          Accept: "application/json",
        },
      });
      if (varRes.ok) {
        const rawVariations = (await varRes.json()) as WcV3ProductVariation[];
        variations = rawVariations.map(normalizeV3Variation);
      }
    }

    return {
      ok: true,
      data: normalizeV3Product(item, variations),
      total: 1,
      totalPages: 1,
      source: "wc-v3",
    };
  }

  const url = `${cleanBase}/wp-json/wc/store/v1/products?slug=${encodeURIComponent(slug)}`;
  const res = await fetchWithTimeout(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`WooCommerce Store API product detail error: ${res.status}`);
  }
  const list = (await res.json()) as WcStoreProduct[];
  const item = list[0];
  return {
    ok: true,
    data: item ? normalizeStoreProduct(item) : null,
    total: item ? 1 : 0,
    totalPages: 1,
    source: "wc-store",
  };
}

export async function getProductBySlug(
  slug: string
): Promise<CatalogResult<StoreProduct | null>> {
  try {
    const env = getServerEnv();
    const result = await fetchProductBySlugCached(
      env.WC_BASE_URL,
      env.WC_CONSUMER_KEY,
      env.WC_CONSUMER_SECRET,
      slug
    );
    if (result.ok && result.data) void rememberProducts([result.data]);
    return result;
  } catch (error) {
    console.warn("[woocommerce] getProductBySlug failed:", error);
    const snap = await productBySlugFromSnapshot(slug);
    if (snap) {
      return { ok: true, data: snap, total: 1, totalPages: 1, source: "unavailable", stale: true };
    }
    return {
      ok: false,
      data: null,
      total: 0,
      totalPages: 1,
      source: "unavailable",
      errorMessage:
        error instanceof Error ? error.message : "Product request failed",
    };
  }
}

export function getWooDiagnostics(): { restConfigured: boolean } {
  try {
    const env = getServerEnv();
    return { restConfigured: isWooRestConfigured(env) };
  } catch {
    return { restConfigured: false };
  }
}


async function fetchVariationsCached(
  baseUrl: string,
  consumerKey: string,
  consumerSecret: string,
  productId: number
): Promise<ProductVariation[]> {
  // Shared across all server instances (Vercel), so the store is not asked again on every cold start.
  "use cache: remote";
  cacheLife("hours");
  cacheTag("products");
  const url = `${baseUrl.replace(/\/+$/, "")}/wp-json/wc/v3/products/${productId}/variations?per_page=100&status=publish`;
  const res = await fetchWithTimeout(url, {
    headers: { Authorization: buildBasicAuthHeader(consumerKey, consumerSecret), Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`WooCommerce variations error: ${res.status}`);
  const raw = (await res.json()) as WcV3ProductVariation[];
  return raw.map(normalizeV3Variation);
}

/** Pack sizes of a variable product (with Green Member prices). Empty list on error. */
export async function getProductVariations(productId: number): Promise<ProductVariation[]> {
  try {
    const env = getServerEnv();
    if (!env.WC_CONSUMER_KEY || !env.WC_CONSUMER_SECRET) return [];
    return await fetchVariationsCached(env.WC_BASE_URL, env.WC_CONSUMER_KEY, env.WC_CONSUMER_SECRET, productId);
  } catch (error) {
    console.warn("[woocommerce] getProductVariations failed:", error);
    return [];
  }
}


/* ---------- Product reviews (WooCommerce) ---------- */

export interface ProductReview {
  id: number;
  reviewer: string;
  rating: number;
  text: string;
  date: string;
  verified: boolean;
}

interface WcV3Review {
  id: number;
  date_created: string;
  reviewer: string;
  review: string;
  rating: number;
  verified: boolean;
}

async function fetchReviewsCached(
  baseUrl: string,
  consumerKey: string,
  consumerSecret: string,
  productId: number
): Promise<ProductReview[]> {
  // Shared across all server instances (Vercel), so the store is not asked again on every cold start.
  "use cache: remote";
  cacheLife("minutes");
  cacheTag(`reviews-${productId}`);
  const url = `${baseUrl.replace(/\/+$/, "")}/wp-json/wc/v3/products/reviews?product=${productId}&status=approved&per_page=50&orderby=date_gmt&order=desc&_fields=id,date_created,reviewer,review,rating,verified`;
  const res = await fetchWithTimeout(url, {
    headers: { Authorization: buildBasicAuthHeader(consumerKey, consumerSecret), Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`WooCommerce reviews error: ${res.status}`);
  const raw = (await res.json()) as WcV3Review[];
  return raw.map((r) => ({
    id: r.id,
    // Show first name + initial only, for privacy.
    reviewer: (() => {
      const parts = (r.reviewer || "Customer").trim().split(/\s+/);
      return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
    })(),
    rating: Math.max(0, Math.min(5, Number(r.rating) || 0)),
    text: r.review.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim(),
    date: r.date_created,
    verified: Boolean(r.verified),
  }));
}

/** Approved reviews for a product, newest first. Empty list on error. */
export async function getProductReviews(productId: number): Promise<ProductReview[]> {
  try {
    const env = getServerEnv();
    if (!env.WC_CONSUMER_KEY || !env.WC_CONSUMER_SECRET) return [];
    return await fetchReviewsCached(env.WC_BASE_URL, env.WC_CONSUMER_KEY, env.WC_CONSUMER_SECRET, productId);
  } catch (error) {
    console.warn("[woocommerce] getProductReviews failed:", error);
    return [];
  }
}
