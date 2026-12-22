/**
 * Member monthly basket rules (pure logic, no I/O).
 * Delivery date rule: earliest selectable date = today + 7 days; then every month on the chosen day.
 * Edit cutoff: basket changes lock 7 days before the next delivery.
 */

export const BASKET_LEAD_DAYS = 7;
export const BASKET_CUTOFF_DAYS = 7;
export const MEMBER_MIN_PAYABLE_INR = 1400;

export interface BasketLine {
  productId: number;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface Subscription {
  /** ISO date (YYYY-MM-DD) of the first delivery chosen by the member. */
  deliveryDate: string;
  lines: BasketLine[];
  updatedAt: string;
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Earliest date a member can pick: today + 7 days. */
export function earliestDeliveryDate(now: Date = new Date()): Date {
  const d = startOfDay(now);
  d.setDate(d.getDate() + BASKET_LEAD_DAYS);
  return d;
}

/**
 * Next delivery on or after the earliest allowed date, on the same day-of-month
 * as the member's chosen date (clamped to month length).
 */
export function nextDeliveryDate(chosenIso: string, now: Date = new Date()): Date {
  const chosen = parseIsoDate(chosenIso);
  const earliest = earliestDeliveryDate(now);
  const targetDay = chosen.getDate();
  const candidate = new Date(earliest.getFullYear(), earliest.getMonth(), 1);
  for (let i = 0; i < 3; i++) {
    const monthLen = new Date(candidate.getFullYear(), candidate.getMonth() + 1, 0).getDate();
    const d = new Date(candidate.getFullYear(), candidate.getMonth(), Math.min(targetDay, monthLen));
    if (d >= earliest) return d;
    candidate.setMonth(candidate.getMonth() + 1);
  }
  return earliest;
}

/** Basket can be changed until the cutoff (7 days before the next delivery). */
export function isBasketEditable(nextDelivery: Date, now: Date = new Date()): boolean {
  const cutoff = new Date(nextDelivery);
  cutoff.setDate(cutoff.getDate() - BASKET_CUTOFF_DAYS);
  return startOfDay(now) < cutoff || startOfDay(now).getTime() === cutoff.getTime();
}

export function basketTotal(lines: BasketLine[]): number {
  return lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
}

/** Member orders must stay at or above the payable minimum. */
export function meetsMemberMinimum(lines: BasketLine[]): boolean {
  return basketTotal(lines) >= MEMBER_MIN_PAYABLE_INR;
}
