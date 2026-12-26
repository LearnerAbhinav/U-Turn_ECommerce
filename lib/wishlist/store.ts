"use client";

import { useSyncExternalStore } from "react";

export interface WishItem {
  id: number;
  slug: string;
  name: string;
  image: string | null;
  price: number;
}

const KEY = "ut_wishlist";
const EVENT = "ut-wishlist-change";
let cache: WishItem[] | null = null;
const EMPTY: WishItem[] = [];

function read(): WishItem[] {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as WishItem[]) : [];
    cache = Array.isArray(list) ? list.filter((i) => Number.isInteger(i.id)).slice(0, 100) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(list: WishItem[]) {
  cache = list;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable: keeps working for this visit */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      cb();
    }
  };
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** Saved products (kept in this browser). */
export function useWishlist() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    items,
    has: (id: number) => items.some((i) => i.id === id),
    toggle: (item: WishItem) => {
      const list = read();
      write(list.some((i) => i.id === item.id) ? list.filter((i) => i.id !== item.id) : [item, ...list]);
    },
    remove: (id: number) => write(read().filter((i) => i.id !== id)),
  };
}
