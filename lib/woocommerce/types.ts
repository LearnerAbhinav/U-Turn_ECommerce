/**
 * Raw WooCommerce REST API v3 and Store API v1 response types,
 * plus normalized Storefront domain models.
 */

export interface WcV3Image {
  id: number;
  src: string;
  name: string;
  alt: string;
  position?: number;
}

export interface WcV3CategoryRef {
  id: number;
  name: string;
  slug: string;
}

export interface WcV3Category {
  id: number;
  name: string;
  slug: string;
  parent: number;
  description: string;
  display: string;
  image: {
    id: number;
    src: string;
    name: string;
    alt: string;
  } | null;
  menu_order: number;
  count: number;
}

export interface WcV3Attribute {
  id: number;
  name: string;
  position: number;
  visible: boolean;
  variation: boolean;
  options: string[];
}

export interface WcV3MetaData {
  id: number;
  key: string;
  value: unknown;
}

export interface WcV3Product {
  id: number;
  average_rating?: string;
  rating_count?: number;
  name: string;
  slug: string;
  permalink: string;
  type: "simple" | "variable" | "grouped" | "external" | string;
  status: string;
  featured: boolean;
  description: string;
  short_description: string;
  sku: string;
  price: string;
  regular_price: string;
  sale_price: string;
  on_sale: boolean;
  purchasable: boolean;
  stock_status: "instock" | "outofstock" | "onbackorder" | string;
  stock_quantity: number | null;
  weight: string;
  categories: WcV3CategoryRef[];
  images: WcV3Image[];
  attributes: WcV3Attribute[];
  variations: number[];
  related_ids?: number[];
  meta_data?: WcV3MetaData[];
}

export interface WcV3VariationAttribute {
  id: number;
  name: string;
  option: string;
}

export interface WcV3ProductVariation {
  id: number;
  description: string;
  sku: string;
  price: string;
  regular_price: string;
  sale_price: string;
  on_sale: boolean;
  purchasable: boolean;
  stock_status: "instock" | "outofstock" | "onbackorder" | string;
  stock_quantity: number | null;
  weight: string;
  image: WcV3Image | null;
  attributes: WcV3VariationAttribute[];
}

/**
 * WooCommerce Public Store API v1 (/wp-json/wc/store/v1) types
 * Used as a read-only public fallback when WC REST v3 consumer keys are not yet set.
 */
export interface WcStoreImage {
  id: number;
  src: string;
  thumbnail: string;
  srcset?: string;
  sizes?: string;
  name: string;
  alt: string;
}

export interface WcStorePriceRange {
  min_amount: string;
  max_amount: string;
}

export interface WcStorePrices {
  price: string;
  regular_price: string;
  sale_price: string;
  price_range: WcStorePriceRange | null;
  currency_code: string;
  currency_symbol: string;
  currency_minor_unit: number;
}

export interface WcStoreAttributeTerm {
  id: number;
  name: string;
  slug: string;
}

export interface WcStoreAttribute {
  id: number;
  name: string;
  taxonomy: string;
  has_variations: boolean;
  terms: WcStoreAttributeTerm[];
}

export interface WcStoreVariation {
  id: number;
  attributes: Array<{ name: string; value: string }>;
}

export interface WcStoreProduct {
  id: number;
  name: string;
  slug: string;
  type: string;
  permalink: string;
  sku: string;
  short_description: string;
  description: string;
  on_sale: boolean;
  prices: WcStorePrices;
  images: WcStoreImage[];
  categories: WcV3CategoryRef[];
  attributes: WcStoreAttribute[];
  variations: WcStoreVariation[];
  is_purchasable: boolean;
  is_in_stock: boolean;
  is_on_backorder: boolean;
}

export interface WcStoreCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  parent: number;
  count: number;
  image: {
    id: number;
    src: string;
    name: string;
    alt: string;
  } | null;
}

/**
 * Normalized storefront domain models
 */
export interface ProductImage {
  id: number;
  src: string;
  alt: string;
}

export interface ProductCategory {
  id: number;
  name: string;
  slug: string;
  parent: number;
  description: string;
  count: number;
  imageSrc: string | null;
  imageAlt: string;
}

export interface ProductAttribute {
  id: number;
  name: string;
  variation: boolean;
  options: string[];
}

export interface ProductVariation {
  id: number;
  sku: string;
  price: number;
  regularPrice: number;
  salePrice: number | null;
  onSale: boolean;
  purchasable: boolean;
  stockStatus: "instock" | "outofstock" | "onbackorder";
  stockQuantity: number | null;
  weight: string;
  image: ProductImage | null;
  attributes: Record<string, string>;
  /** Green Member price for this pack size (plugin v0.4.1+). */
  greenMemberPrice?: number | null;
}

export interface StoreProduct {
  id: number;
  name: string;
  slug: string;
  type: string;
  shortDescription: string;
  description: string;
  sku: string;
  price: number;
  regularPrice: number;
  salePrice: number | null;
  onSale: boolean;
  purchasable: boolean;
  stockStatus: "instock" | "outofstock" | "onbackorder";
  stockQuantity: number | null;
  weight: string;
  categories: WcV3CategoryRef[];
  images: ProductImage[];
  attributes: ProductAttribute[];
  variationIds: number[];
  variations: ProductVariation[];
  relatedIds: number[];
  /**
   * Per-product FSSAI license string. Never global.
   * Confirmed 22721442000233 applies to mustard oil only unless overridden via WooCommerce meta_data.
   */
  fssaiLicense: string | null;
  /** Green Member price from plugin meta `_ut_green_price`. Null if not set. */
  greenMemberPrice?: number | null;
  /** Average customer rating (0-5) and number of ratings, from WooCommerce reviews. */
  averageRating?: number;
  ratingCount?: number;
}

export interface CatalogResult<T> {
  ok: boolean;
  data: T;
  total: number;
  totalPages: number;
  source: "wc-v3" | "wc-store" | "unavailable";
  errorMessage?: string;
  /** True when WooCommerce was unreachable and this came from the last-known-good snapshot. */
  stale?: boolean;
}
