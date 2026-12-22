/**
 * CoCart v2 REST API types and normalized Cart models.
 * Reference: CoCart v2 /wp-json/cocart/v2/cart
 */

export interface CoCartRawItem {
  item_key: string;
  id: number;
  name: string;
  title?: string;
  price: string;
  quantity:
    | {
        value: number;
        min_purchase?: number;
        max_purchase?: number;
      }
    | number;
  totals?: {
    subtotal?: string;
    subtotal_tax?: string;
    total?: string | number;
    tax?: string;
  };
  slug?: string;
  meta?: {
    product_type?: string;
    sku?: string;
    variation?: Record<string, string>;
    weight?: string;
  };
  featured_image?: string;
}

export interface CoCartRawTotals {
  subtotal?: string;
  subtotal_tax?: string;
  fee_total?: string;
  fee_tax?: string;
  discount_total?: string;
  discount_tax?: string;
  shipping_total?: string;
  shipping_tax?: string;
  total?: string;
  total_tax?: string;
}

export interface CoCartRawResponse {
  cart_hash?: string;
  cart_key?: string;
  currency?:
    | string
    | {
        currency_code?: string;
        currency_symbol?: string;
        currency_minor_unit?: number;
      };
  items?: Record<string, CoCartRawItem> | CoCartRawItem[];
  item_count?: number;
  items_weight?: number;
  needs_payment?: boolean;
  needs_shipping?: boolean;
  totals?: CoCartRawTotals;
  notices?: unknown;
}

export interface CartLineItem {
  itemKey: string;
  productId: number;
  name: string;
  slug: string;
  unitPrice: number;
  quantity: number;
  minPurchase: number;
  maxPurchase: number;
  lineSubtotal: number;
  lineTotal: number;
  image: string | null;
  variation: Record<string, string>;
  /** MRP (regular price). Filled server-side from the product catalog. */
  regularPrice?: number;
  /** Normal selling price (never the green price). */
  sellingPrice?: number;
  /** Green Member price if the product has one. */
  greenPrice?: number | null;
}

export interface CartState {
  cartKey: string | null;
  items: CartLineItem[];
  itemCount: number;
  subtotal: number;
  shippingTotal: number;
  discountTotal: number;
  total: number;
  checkoutUrl: string | null;
}

export type CartApiCode =
  | "OK"
  | "COCART_NOT_ACTIVE"
  | "INVALID_REQUEST"
  | "CART_ERROR";

export interface CartApiResponse {
  ok: boolean;
  code: CartApiCode;
  cart: CartState;
  message?: string;
}
