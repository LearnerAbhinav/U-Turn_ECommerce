"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, Leaf, Loader2, Lock, Minus, Pause, Play, Plus, Search, ShoppingBasket, SkipForward, Trash2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { useCart } from "@/components/cart/CartProvider";
import { useMembershipConfig } from "@/components/membership/useMembershipConfig";
import { SafeImage } from "@/components/visual/SafeImage";
import { PantryPack, packKindFor } from "@/components/visual/PantryPack";
import { formatInr } from "@/lib/format";
import { BASKET_CUTOFF_DAYS, MEMBER_MIN_PAYABLE_INR } from "@/lib/basket/rules";
import type { BasketCatalogItem } from "@/lib/basket/catalog";

interface BasketPayload {
  member: boolean;
  min_payable: number;
  basket: { delivery_date: string; lines: { product_id: number; quantity: number }[] } | null;
  next_delivery: string | null;
  editable: boolean;
  /** Plugin v0.4.2+ */
  paused?: boolean;
  skipped_next?: boolean;
  following_delivery?: string;
}

interface Line {
  productId: number;
  quantity: number;
}

interface BasketPlannerProps {
  catalog: BasketCatalogItem[];
  categories: string[];
  catalogOk: boolean;
}

const DRAFT_KEY = "ut_basket_draft";

function readDraft(): { lines: Line[]; deliveryDate: string } | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as { lines?: Line[]; deliveryDate?: string };
    const lines = Array.isArray(d.lines)
      ? d.lines.filter((l) => Number.isInteger(l.productId) && l.quantity > 0).slice(0, 60)
      : [];
    return { lines, deliveryDate: typeof d.deliveryDate === "string" ? d.deliveryDate : "" };
  } catch {
    return null;
  }
}

function writeDraft(lines: Line[], deliveryDate: string) {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ lines, deliveryDate }));
  } catch {
    /* storage unavailable */
  }
}

const unitPrice = (item: BasketCatalogItem) => item.memberPrice ?? item.price;

export function BasketPlanner({ catalog, categories, catalogOk }: BasketPlannerProps) {
  const router = useRouter();
  const { user, isMember, isLoading: authLoading } = useAuth();
  const { addItem } = useCart();
  const membershipConfig = useMembershipConfig();

  // Start from the saved draft (works for everyone, even before joining). Safe on first render:
  // the planner shows a skeleton until auth has loaded on the client.
  const [lines, setLines] = useState<Line[]>(() => (typeof window !== "undefined" ? readDraft()?.lines ?? [] : []));
  const [deliveryDate, setDeliveryDate] = useState(() =>
    typeof window !== "undefined" ? readDraft()?.deliveryDate ?? "" : ""
  );
  const [nextDelivery, setNextDelivery] = useState<string | null>(null);
  const [editable, setEditable] = useState(true);
  const [paused, setPaused] = useState(false);
  const [skippedNext, setSkippedNext] = useState(false);
  const [followingDelivery, setFollowingDelivery] = useState<string | null>(null);
  const [hasSaved, setHasSaved] = useState(false);
  const [toggling, setToggling] = useState<"pause" | "skip" | null>(null);
  const [serverLoaded, setServerLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [joining, setJoining] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sizePick, setSizePick] = useState<Record<number, number>>({});

  const byId = useMemo(() => new Map(catalog.map((c) => [c.productId, c])), [catalog]);

  // Group pack sizes under their product for the picker.
  const groups = useMemo(() => {
    const map = new Map<number, BasketCatalogItem[]>();
    for (const item of catalog) {
      const list = map.get(item.parentId) ?? [];
      list.push(item);
      map.set(item.parentId, list);
    }
    return Array.from(map.values()).map((variants) => variants.sort((a, b) => a.price - b.price));
  }, [catalog]);

  const visibleGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups.filter((g) => {
      const head = g[0];
      if (category !== "All" && head.category !== category) return false;
      if (q && !`${head.name} ${head.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [groups, query, category]);

  function applyStatus(data: BasketPayload) {
    setPaused(Boolean(data.paused));
    setSkippedNext(Boolean(data.skipped_next));
    setFollowingDelivery(data.following_delivery ?? null);
    setHasSaved(Boolean(data.basket && data.basket.lines.length > 0));
  }

  async function toggle(kind: "pause" | "skip") {
    setToggling(kind);
    setError(null);
    setMessage(null);
    const body = kind === "pause" ? { paused: !paused } : { skip: !skippedNext };
    try {
      const res = await fetch(`/api/basket/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
      });
      const data = (await res.json()) as BasketPayload & { ok: boolean; message?: string };
      if (!data.ok) {
        setError(data.message ?? "Could not update your basket.");
        return;
      }
      setNextDelivery(data.next_delivery);
      setEditable(data.editable);
      applyStatus(data);
      setMessage(
        kind === "pause"
          ? data.paused
            ? "Deliveries paused. Resume any time."
            : "Deliveries resumed."
          : data.skipped_next
            ? "Next delivery skipped."
            : "Next delivery is back on."
      );
    } catch {
      setError("Network issue. Please try again.");
    } finally {
      setToggling(null);
    }
  }

  // Members: load the saved basket from the store (it wins over the draft when it has items).
  useEffect(() => {
    if (!user || !isMember) return;
    let active = true;
    fetch("/api/basket", { cache: "no-store" })
      .then((r) => r.json())
      .then((data: BasketPayload & { ok: boolean; message?: string }) => {
        if (!active) return;
        if (!data.ok) {
          setError(data.message ?? "Could not load your basket.");
          return;
        }
        setNextDelivery(data.next_delivery);
        setEditable(data.editable);
        applyStatus(data);
        if (data.basket && data.basket.lines.length > 0) {
          setDeliveryDate(data.basket.delivery_date);
          setLines(data.basket.lines.map((l) => ({ productId: l.product_id, quantity: l.quantity })));
        }
      })
      .catch(() => active && setError("Could not load your basket."))
      .finally(() => active && setServerLoaded(true));
    return () => {
      active = false;
    };
  }, [user, isMember]);

  useEffect(() => {
    writeDraft(lines, deliveryDate);
  }, [lines, deliveryDate]);

  const qtyOf = (productId: number) => lines.find((l) => l.productId === productId)?.quantity ?? 0;

  const setQty = (productId: number, qty: number) => {
    setMessage(null);
    setLines((prev) => {
      const exists = prev.some((l) => l.productId === productId);
      const next = exists
        ? prev.map((l) => (l.productId === productId ? { ...l, quantity: Math.min(99, Math.max(0, qty)) } : l))
        : qty > 0
          ? [...prev, { productId, quantity: Math.min(99, qty) }]
          : prev;
      return next.filter((l) => l.quantity > 0);
    });
  };

  const total = lines.reduce((sum, l) => {
    const item = byId.get(l.productId);
    return sum + (item ? unitPrice(item) * l.quantity : 0);
  }, 0);
  const normalTotal = lines.reduce((sum, l) => {
    const item = byId.get(l.productId);
    return sum + (item ? item.price * l.quantity : 0);
  }, 0);
  const minOk = total >= MEMBER_MIN_PAYABLE_INR;
  const itemCount = lines.reduce((s, l) => s + l.quantity, 0);

  const dateMin = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  })();
  const fmtDate = (iso: string | null) => {
    if (!iso) return null;
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };
  const editUntil = (() => {
    if (!nextDelivery) return null;
    const d = new Date(nextDelivery);
    if (Number.isNaN(d.getTime())) return null;
    d.setDate(d.getDate() - BASKET_CUTOFF_DAYS);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  })();
  const dayOfMonth = deliveryDate ? Number(deliveryDate.slice(8, 10)) : null;
  const locked = isMember && !editable;

  const save = async () => {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/basket", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          delivery_date: deliveryDate,
          lines: lines.map((l) => ({ product_id: l.productId, quantity: l.quantity })),
        }),
      });
      const data = (await res.json()) as BasketPayload & { ok: boolean; message?: string };
      if (!data.ok) {
        setError(data.message ?? "Could not save your basket.");
      } else {
        setNextDelivery(data.next_delivery);
        setEditable(data.editable);
        applyStatus(data);
        setMessage("Basket saved. We will deliver it every month on your date.");
      }
    } catch {
      setError("Could not save your basket. Try again.");
    } finally {
      setSaving(false);
    }
  };

  // Not a member yet: add the ₹99 membership and this basket to the cart, then check out.
  const joinAndOrder = async () => {
    if (!membershipConfig.productId) {
      router.push("/green-member");
      return;
    }
    setJoining(true);
    setError(null);
    try {
      const okMembership = await addItem({ id: membershipConfig.productId, quantity: 1, openDrawer: false });
      if (!okMembership) throw new Error("membership");
      for (const l of lines) {
        await addItem({ id: l.productId, quantity: l.quantity, openDrawer: false });
      }
      router.push("/cart");
    } catch {
      setError("Could not add everything to your cart. Please try again.");
    } finally {
      setJoining(false);
    }
  };

  if (authLoading || (isMember && !serverLoaded && !error)) {
    return <div className="h-64 animate-pulse rounded-3xl bg-cream-deep" />;
  }

  const primaryAction = (() => {
    if (isMember) {
      return {
        label: saving ? "Saving..." : "Save basket",
        onClick: save,
        disabled: saving || locked || !deliveryDate || lines.length === 0 || !minOk,
      };
    }
    if (!user) {
      return {
        label: "Log in to continue",
        onClick: () => router.push("/login?next=/basket"),
        disabled: false,
      };
    }
    return {
      label: joining ? "Adding to cart..." : `Join (${formatInr(membershipConfig.fee)}) & order this basket`,
      onClick: joinAndOrder,
      disabled: joining || lines.length === 0 || !minOk,
    };
  })();

  return (
    <div className="grid gap-8 pb-28 lg:grid-cols-12 lg:pb-0">
      <section className="space-y-6 lg:col-span-7 xl:col-span-8">
        {isMember ? (
          <dl className="grid grid-cols-1 gap-4 rounded-3xl bg-forest p-6 text-cream sm:grid-cols-3">
            {[
              [
                "Next delivery",
                paused ? "Paused" : skippedNext ? `Skipped → ${fmtDate(followingDelivery) ?? "next month"}` : fmtDate(nextDelivery) ?? "Not set",
              ],
              ["Edit until", editable ? editUntil ?? "—" : "Locked"],
              ["Repeats", dayOfMonth ? `Monthly on day ${dayOfMonth}` : "—"],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 sm:block">
                <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-turmeric">{k}</dt>
                <dd className="font-heading text-lg sm:mt-1 sm:text-2xl">{v}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {isMember && hasSaved && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border-soft bg-surface px-5 py-4">
            <p className="mr-auto text-sm text-earth">
              {paused
                ? "Your monthly deliveries are paused."
                : skippedNext
                  ? `We will skip ${fmtDate(nextDelivery)}. Your next box comes on ${fmtDate(followingDelivery) ?? "your next date"}.`
                  : "Going away or still have stock? Skip one month or pause."}
            </p>
            {!paused && (
              <button
                type="button"
                onClick={() => toggle("skip")}
                disabled={toggling !== null || (!editable && !skippedNext)}
                title={!editable && !skippedNext ? "This delivery is already being prepared" : undefined}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-border-soft px-4 text-sm font-semibold text-earth hover:bg-cream-deep disabled:opacity-50"
              >
                {toggling === "skip" ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <SkipForward className="h-4 w-4" aria-hidden="true" />}
                {skippedNext ? "Undo skip" : "Skip next month"}
              </button>
            )}
            <button
              type="button"
              onClick={() => toggle("pause")}
              disabled={toggling !== null}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-50 ${
                paused ? "bg-forest text-cream hover:bg-forest-hover" : "border border-border-soft text-earth hover:bg-cream-deep"
              }`}
            >
              {toggling === "pause" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : paused ? (
                <Play className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Pause className="h-4 w-4" aria-hidden="true" />
              )}
              {paused ? "Resume deliveries" : "Pause"}
            </button>
          </div>
        )}
        {isMember ? null : (
          <div className="flex flex-col gap-3 rounded-3xl bg-forest p-6 text-cream sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-turmeric">
                <Leaf className="h-4 w-4" aria-hidden="true" /> Try it before you join
              </p>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-cream/90 sm:text-base">
                Build your basket below at Green Member prices. Join for {formatInr(membershipConfig.fee)} to save it
                and get it every month. Your {formatInr(membershipConfig.fee)} comes back on your next{" "}
                {membershipConfig.creditSchedule.length} orders.
              </p>
            </div>
            <Link href="/green-member" className="shrink-0 text-sm font-semibold text-turmeric underline underline-offset-4">
              How it works
            </Link>
          </div>
        )}

        {locked && (
          <p className="flex items-start gap-3 rounded-2xl bg-cream-deep px-5 py-4 text-sm text-earth">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
            Your basket is locked for this cycle. The order for this delivery is ready to pay at checkout.
          </p>
        )}

        {/* Product picker */}
        <div className="rounded-3xl border border-border-soft bg-surface p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-heading text-2xl text-earth">Add from the pantry</h2>
            <label className="relative block sm:w-72">
              <span className="sr-only">Search products</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-earth-muted" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search atta, ghee, dal..."
                className="min-h-[46px] w-full rounded-xl border border-border-soft bg-cream pl-10 pr-3 text-sm text-earth focus:border-forest focus:ring-4 focus:ring-forest/15 focus:outline-none"
              />
            </label>
          </div>

          <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Categories">
            {["All", ...categories].map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={category === c}
                onClick={() => setCategory(c)}
                className={`min-h-[38px] shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${
                  category === c ? "bg-forest text-cream" : "border border-border-soft bg-cream text-earth hover:border-forest/40"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {!catalogOk || catalog.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-cream-deep px-5 py-4 text-sm text-earth-muted">
              Products could not be loaded right now. Please try again in a minute.
            </p>
          ) : visibleGroups.length === 0 ? (
            <p className="mt-6 text-sm text-earth-muted">No products match your search.</p>
          ) : (
            <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibleGroups.map((variants) => {
                const head = variants[0];
                const picked = variants.find((v) => v.productId === sizePick[head.parentId]) ?? variants[0];
                const qty = qtyOf(picked.productId);
                return (
                  <li key={head.parentId} className="flex flex-col overflow-hidden rounded-2xl border border-border-soft bg-cream">
                    <div className="relative aspect-[4/3] bg-cream-deep">
                      {picked.image ? (
                        <SafeImage
                          src={picked.image}
                          alt={head.name}
                          fill
                          sizes="(max-width: 640px) 100vw, 300px"
                          className="object-cover"
                          fallback={
                            <div className="flex h-full items-end justify-center pb-3">
                              <PantryPack kind={packKindFor(head.name)} className="h-[80%] w-auto" />
                            </div>
                          }
                        />
                      ) : (
                        <div className="flex h-full items-end justify-center pb-3">
                          <PantryPack kind={packKindFor(head.name)} className="h-[80%] w-auto" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-earth-muted">{head.category}</p>
                      <p className="mt-1 line-clamp-2 font-heading text-lg leading-snug text-earth">{head.name}</p>

                      {variants.length > 1 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label={`Pack size for ${head.name}`}>
                          {variants.map((v) => (
                            <button
                              key={v.productId}
                              type="button"
                              role="radio"
                              aria-checked={v.productId === picked.productId}
                              onClick={() => setSizePick((s) => ({ ...s, [head.parentId]: v.productId }))}
                              className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold ${
                                v.productId === picked.productId
                                  ? "bg-forest text-cream"
                                  : "border border-border-soft bg-surface text-earth hover:border-forest/40"
                              }`}
                            >
                              {v.size || "Pack"}
                              {qtyOf(v.productId) > 0 && ` · ${qtyOf(v.productId)}`}
                            </button>
                          ))}
                        </div>
                      )}
                      {variants.length === 1 && picked.size && (
                        <p className="mt-1 text-xs text-earth-muted">{picked.size}</p>
                      )}

                      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                        <div>
                          <p className="text-lg font-bold text-forest">{formatInr(unitPrice(picked))}</p>
                          {picked.memberPrice ? (
                            <p className="text-xs text-earth-muted">
                              Member price · <span className="line-through">{formatInr(picked.price)}</span>
                            </p>
                          ) : picked.mrp ? (
                            <p className="text-xs text-earth-muted line-through">{formatInr(picked.mrp)}</p>
                          ) : null}
                        </div>
                        {qty === 0 ? (
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => setQty(picked.productId, 1)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-forest px-4 text-sm font-semibold text-cream hover:bg-forest-hover disabled:opacity-50"
                          >
                            <Plus className="h-4 w-4" aria-hidden="true" /> Add
                          </button>
                        ) : (
                          <div className="inline-flex items-center rounded-xl border border-forest/40 bg-surface">
                            <button type="button" disabled={locked} onClick={() => setQty(picked.productId, qty - 1)} aria-label={`Fewer ${head.name}`} className="inline-flex h-11 w-10 items-center justify-center text-forest disabled:opacity-40">
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="w-7 text-center text-sm font-bold text-forest" aria-live="polite">{qty}</span>
                            <button type="button" disabled={locked} onClick={() => setQty(picked.productId, qty + 1)} aria-label={`More ${head.name}`} className="inline-flex h-11 w-10 items-center justify-center text-forest disabled:opacity-40">
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Basket summary */}
      <aside className="lg:col-span-5 xl:col-span-4">
        <div className="space-y-5 rounded-3xl border border-border-soft bg-surface p-5 sm:p-6 lg:sticky lg:top-28">
          <h2 className="flex items-center gap-2 font-heading text-2xl text-earth">
            <ShoppingBasket className="h-5 w-5 text-forest" aria-hidden="true" /> Your monthly basket
          </h2>

          {lines.length === 0 ? (
            <p className="rounded-2xl bg-cream-deep px-4 py-5 text-center text-sm text-earth-muted">
              Your basket is empty. Tap <span className="font-semibold text-forest">Add</span> on the products you want every month.
            </p>
          ) : (
            <ul className="max-h-[340px] divide-y divide-border-soft overflow-y-auto pr-1">
              {lines.map((line) => {
                const item = byId.get(line.productId);
                return (
                  <li key={line.productId} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-earth">{item?.name ?? `Product #${line.productId}`}</p>
                      <p className="text-xs text-earth-muted">
                        {item?.size ? `${item.size} · ` : ""}
                        {item ? formatInr(unitPrice(item)) : "Not available now"}
                      </p>
                    </div>
                    <div className="inline-flex items-center rounded-lg border border-border-soft bg-cream">
                      <button type="button" disabled={locked} onClick={() => setQty(line.productId, line.quantity - 1)} aria-label="Decrease" className="inline-flex h-9 w-8 items-center justify-center text-earth disabled:opacity-40">
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold">{line.quantity}</span>
                      <button type="button" disabled={locked} onClick={() => setQty(line.productId, line.quantity + 1)} aria-label="Increase" className="inline-flex h-9 w-8 items-center justify-center text-earth disabled:opacity-40">
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button type="button" disabled={locked} onClick={() => setQty(line.productId, 0)} aria-label={`Remove ${item?.name ?? "item"}`} className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-earth-muted hover:bg-cream-deep disabled:opacity-40">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="border-t border-border-soft pt-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-earth-muted">Monthly total ({itemCount} items)</span>
              <span className="font-heading text-3xl text-forest">{formatInr(total)}</span>
            </div>
            {normalTotal > total && (
              <p className="mt-1 text-right text-xs text-forest">
                You save {formatInr(normalTotal - total)} a month with member prices
              </p>
            )}
            <p className={`mt-3 flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${minOk ? "bg-forest-soft text-forest" : "bg-turmeric-soft text-earth"}`}>
              {minOk && <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
              {minOk
                ? `Above the ${formatInr(MEMBER_MIN_PAYABLE_INR)} monthly minimum`
                : `Add ${formatInr(Math.max(0, MEMBER_MIN_PAYABLE_INR - total))} more (monthly minimum ${formatInr(MEMBER_MIN_PAYABLE_INR)})`}
            </p>
          </div>

          <div>
            <label htmlFor="basket-date" className="flex items-center gap-2 text-sm font-semibold text-earth">
              <CalendarDays className="h-4 w-4 text-forest" aria-hidden="true" /> Delivery date
            </label>
            <input
              id="basket-date"
              type="date"
              min={dateMin}
              value={deliveryDate}
              disabled={locked}
              onChange={(e) => setDeliveryDate(e.target.value)}
              className="mt-2 min-h-[48px] w-full rounded-xl border border-border-soft bg-cream px-4 text-base text-earth focus:border-forest focus:ring-4 focus:ring-forest/15 focus:outline-none disabled:opacity-60"
            />
            <p className="mt-1.5 text-xs text-earth-muted">
              At least 7 days from today. It repeats every month on this day; you can edit until 7 days before.
            </p>
          </div>

          <button
            type="button"
            onClick={primaryAction.onClick}
            disabled={primaryAction.disabled}
            className="hidden min-h-[52px] w-full items-center justify-center rounded-xl bg-forest px-5 text-base font-semibold text-cream hover:bg-forest-hover disabled:opacity-50 lg:inline-flex"
          >
            {primaryAction.label}
          </button>
          {!isMember && user && (
            <p className="text-xs leading-relaxed text-earth-muted">
              Adds the {formatInr(membershipConfig.fee)} membership and these items to your cart. After your first order,
              come back here to save the basket for every month.
            </p>
          )}
          {!minOk && lines.length > 0 && (
            <p className="text-xs text-earth-muted">
              {isMember ? "Reach the monthly minimum to save your basket." : "Reach the minimum to join and order this basket."}
            </p>
          )}
          <div aria-live="polite">
            {message && <p className="text-sm font-semibold text-forest">{message}</p>}
            {error && <p role="alert" className="text-sm font-semibold text-[#a8321f]">{error}</p>}
          </div>
        </div>
      </aside>

      {/* Mobile / tablet sticky bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-border-soft bg-surface px-4 py-3 shadow-[0_-6px_16px_rgba(43,33,24,0.08)] lg:hidden">
        <div className="shrink-0">
          <p className="text-xs text-earth-muted">{itemCount} items / month</p>
          <p className="text-lg font-bold text-forest">{formatInr(total)}</p>
        </div>
        <button
          type="button"
          onClick={primaryAction.onClick}
          disabled={primaryAction.disabled}
          className="inline-flex min-h-[50px] flex-1 items-center justify-center rounded-xl bg-forest px-3 text-sm font-semibold text-cream disabled:opacity-50"
        >
          {primaryAction.label}
        </button>
      </div>
    </div>
  );
}
