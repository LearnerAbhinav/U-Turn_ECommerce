# uturn-green-member v0.3 — spec (monthly basket + admin settings)

Status: v0.3.0 code built at plugin-zips/uturn-green-member-v0.3.zip (based on the live v0.2.0 source). NOT tested (no PHP/staging here) and NOT uploaded. Before any upload: UpdraftPlus backup, then Abhinav uploads the zip from WP admin (Plugins > Upload Plugin).

## 1. Settings (WP admin: WooCommerce > Green Member)
- `ut_gm_basket_cutoff_days` (int, default 7): basket edits lock this many days before next delivery.
- `ut_gm_basket_lead_days` (int, default 7): earliest selectable delivery date = today + lead days.
- `ut_gm_qualify_total` = 1500, `ut_gm_min_payable` = 1400 (already live; keep in sync with `config/site.ts`).
- `ut_gm_admin_role_check`: only users with `manage_woocommerce` can read/write settings endpoints.

## 2. Data (user meta, one row per customer)
- `ut_basket` (JSON): `{ "delivery_date": "YYYY-MM-DD", "lines": [{ "product_id": int, "quantity": int }], "updated_at": ISO }`.
- Membership already stored by v0.2 as user meta `_ut_green_until` (unix timestamp).
- Green price is product meta `_ut_green_price`. Order meta `_ut_selling_total` drives membership grant.

## 3. REST endpoints (namespace `uturn/v1`)
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/basket` | Bearer token | Return member's basket + computed next delivery + editable flag |
| PUT | `/basket` | Bearer token | Save delivery_date and lines. Reject if not member, if date < today+lead, or if past cutoff |
| GET | `/admin/settings` | admin | Read basket settings |
| PUT | `/admin/settings` | admin | Update cutoff/lead days, validate 1–30 |

Rules enforced server-side (never trust the frontend):
- Only active members (`ut_gm_expires_at` in future) can save a basket.
- Basket total at green prices must be >= 1400, else 422 with message.
- Cutoff: edits rejected within `cutoff_days` of next delivery.

## 4. Monthly order creation (WP-Cron, daily; time-of-day is not pinned to 06:00 IST yet)
- For each member with a basket and `next_delivery == today + lead_days`, create a WooCommerce order with the basket lines at green prices.
- Order status: `pending` (payment pending). No auto-charge (locked decision: no auto-debit). Customer receives a reminder email/WhatsApp (phase later).
- Do not grant membership from this order until payment completes (existing payment_complete rule).
- Idempotency: store `ut_basket_last_order_for` = delivery date; skip if already created.

## 5. Member status
- v0.2 rule kept: membership granted on payment_complete only when `_ut_selling_total` >= 1500. Basket orders below 1500 will NOT grant membership until Abhinav confirms otherwise.

## 6. Security
- Rate-limit basket endpoints (reuse v0.2 limiter).
- Sanitize all ints; product_id must be purchasable.
- No admin or customer secrets logged.

## 7. Open decisions (Abhinav)
- Monthly order membership rule when selling total < 1500.
- Reminder channel (email / WhatsApp) and timing.
- Cutoff and lead days defaults (7 and 7 proposed).
