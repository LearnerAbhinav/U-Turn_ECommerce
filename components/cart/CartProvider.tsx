"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartApiCode, CartApiResponse, CartState } from "@/lib/cocart/types";

const EMPTY_CART: CartState = {
  cartKey: null,
  items: [],
  itemCount: 0,
  subtotal: 0,
  shippingTotal: 0,
  discountTotal: 0,
  total: 0,
  checkoutUrl: null,
};

interface AddToCartInput {
  id: number;
  quantity?: number;
  variation?: Record<string, string>;
  /** Open the cart drawer after adding (default true). */
  openDrawer?: boolean;
}

interface CartContextValue {
  cart: CartState;
  isOpen: boolean;
  isLoading: boolean;
  isMutating: boolean;
  errorMessage: string | null;
  errorCode: CartApiCode | null;
  openCart: () => void;
  closeCart: () => void;
  clearError: () => void;
  refreshCart: () => Promise<void>;
  addItem: (input: AddToCartInput) => Promise<boolean>;
  updateItemQuantity: (itemKey: string, quantity: number) => Promise<void>;
  removeItem: (itemKey: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

/**
 * Shows the new quantity immediately, before the server answers. Totals that depend
 * on Green Member pricing are refreshed from the server response that follows.
 */
function applyOptimisticQuantity(
  cart: CartState,
  itemKey: string,
  quantity: number
): CartState {
  const items = cart.items
    .map((item) =>
      item.itemKey === itemKey
        ? {
            ...item,
            quantity,
            lineSubtotal: item.unitPrice * quantity,
            lineTotal: item.unitPrice * quantity,
          }
        : item
    )
    .filter((item) => item.quantity > 0);
  return {
    ...cart,
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartState>(EMPTY_CART);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<CartApiCode | null>(null);

  const applyResponse = useCallback((data: CartApiResponse) => {
    setCart(data.cart ?? EMPTY_CART);
    if (data.ok) {
      setErrorMessage(null);
      setErrorCode(null);
    } else {
      setErrorMessage(data.message ?? "Unable to update your cart right now.");
      setErrorCode(data.code);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/cart", { cache: "no-store", signal: AbortSignal.timeout(25000) });
      const data = (await res.json()) as CartApiResponse;
      applyResponse(data);
    } catch {
      setErrorMessage("Could not connect to your cart right now.");
      setErrorCode("CART_ERROR");
    } finally {
      setIsLoading(false);
    }
  }, [applyResponse]);

  useEffect(() => {
    let active = true;
    // Never wait forever: if the store does not answer in 25 seconds, stop loading and show an error.
    fetch("/api/cart", { cache: "no-store", signal: AbortSignal.timeout(25000) })
      .then((res) => res.json() as Promise<CartApiResponse>)
      .then((data) => {
        if (!active) return;
        applyResponse(data);
      })
      .catch(() => {
        if (!active) return;
        setErrorMessage("Could not connect to your cart right now.");
        setErrorCode("CART_ERROR");
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyResponse]);

  const addItem = useCallback(
    async ({ id, quantity = 1, variation, openDrawer = true }: AddToCartInput): Promise<boolean> => {
      setIsMutating(true);
      setErrorMessage(null);
      setErrorCode(null);
      try {
        const res = await fetch("/api/cart/add", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, quantity, variation }),
        });
        const data = (await res.json()) as CartApiResponse;
        applyResponse(data);
        if (openDrawer) setIsOpen(true);
        return data.ok;
      } catch {
        setErrorMessage("Unable to add item to cart right now.");
        setErrorCode("CART_ERROR");
        setIsOpen(true);
        return false;
      } finally {
        setIsMutating(false);
      }
    },
    [applyResponse]
  );

  const updateItemQuantity = useCallback(
    async (itemKey: string, quantity: number) => {
      setCart((prev) => applyOptimisticQuantity(prev, itemKey, quantity));
      setIsMutating(true);
      try {
        const res = await fetch(`/api/cart/item/${encodeURIComponent(itemKey)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity }),
        });
        const data = (await res.json()) as CartApiResponse;
        applyResponse(data);
      } catch {
        setErrorMessage("Unable to update item quantity.");
        setErrorCode("CART_ERROR");
      } finally {
        setIsMutating(false);
      }
    },
    [applyResponse]
  );

  const removeItem = useCallback(
    async (itemKey: string) => {
      setIsMutating(true);
      try {
        const res = await fetch(`/api/cart/item/${encodeURIComponent(itemKey)}`, {
          method: "DELETE",
        });
        const data = (await res.json()) as CartApiResponse;
        applyResponse(data);
      } catch {
        setErrorMessage("Unable to remove item from cart.");
        setErrorCode("CART_ERROR");
      } finally {
        setIsMutating(false);
      }
    },
    [applyResponse]
  );

  const clearCart = useCallback(async () => {
    setIsMutating(true);
    try {
      const res = await fetch("/api/cart/clear", { method: "POST" });
      const data = (await res.json()) as CartApiResponse;
      applyResponse(data);
    } catch {
      setErrorMessage("Unable to clear cart.");
      setErrorCode("CART_ERROR");
    } finally {
      setIsMutating(false);
    }
  }, [applyResponse]);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      isOpen,
      isLoading,
      isMutating,
      errorMessage,
      errorCode,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
      clearError: () => {
        setErrorMessage(null);
        setErrorCode(null);
      },
      refreshCart,
      addItem,
      updateItemQuantity,
      removeItem,
      clearCart,
    }),
    [
      cart,
      isOpen,
      isLoading,
      isMutating,
      errorMessage,
      errorCode,
      refreshCart,
      addItem,
      updateItemQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return ctx;
}
