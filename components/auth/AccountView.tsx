"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BadgeCheck, CalendarDays, ChevronRight, Leaf, Pencil } from "lucide-react";
import { ProfileForm, type AddressParts } from "./ProfileForm";
import { siteConfig } from "@/config/site";
import { formatInr } from "@/lib/format";
import { useAuth } from "./AuthProvider";

interface BasketSummaryData {
  ok: boolean;
  basket: {
    delivery_date: string;
    lines: { product_id: number; quantity: number; name: string; unit_price: number }[];
  } | null;
  next_delivery: string | null;
  editable: boolean;
  message?: string;
}

function BasketSummary() {
  const [data, setData] = useState<BasketSummaryData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/basket", { cache: "no-store" })
      .then((r) => r.json() as Promise<BasketSummaryData>)
      .then((d) => {
        if (!active) return;
        if (d.ok) setData(d);
        else setFailed(true);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  if (failed) return null;
  if (!data) return <div className="h-32 animate-pulse rounded-3xl border border-border-soft bg-surface" />;

  const total = (data.basket?.lines ?? []).reduce((s, l) => s + l.unit_price * l.quantity, 0);

  return (
    <div className="rounded-3xl border border-border-soft bg-surface p-6 shadow-2xs sm:p-8">
      <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-forest">
        <CalendarDays className="h-4 w-4" aria-hidden="true" /> My monthly basket
      </p>

      {!data.basket || data.basket.lines.length === 0 ? (
        <>
          <p className="mt-2 font-heading text-2xl font-semibold text-earth">No basket set up yet</p>
          <p className="mt-1 text-sm text-earth-muted">Choose a delivery date and the products you want every month.</p>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-earth">
            Next delivery:{" "}
            <span className="font-semibold">
              {data.next_delivery
                ? new Date(data.next_delivery).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
                : "—"}
            </span>
            {!data.editable && <span className="ml-2 text-earth-muted">(locked for this cycle)</span>}
          </p>
          <ul className="mt-4 divide-y divide-border-soft">
            {data.basket.lines.map((l) => (
              <li key={l.product_id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-earth">{l.name}</span>
                <span className="text-earth-muted">
                  {l.quantity} × {formatInr(l.unit_price)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm font-semibold text-earth">Monthly total: {formatInr(total)}</p>
        </>
      )}

      <Link
        href="/basket"
        className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-forest px-5 text-sm font-semibold text-cream hover:bg-forest-hover"
      >
        {data.basket ? "Edit monthly basket" : "Set up monthly basket"}
      </Link>
    </div>
  );
}

function daysLeft(iso: string): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}

interface AccountData {
  ok: boolean;
  message?: string;
  profile?: { name: string; email: string; phone: string; address: string; addressParts?: AddressParts };
  orders?: {
    id: number;
    number: string;
    date_created: string;
    status: string;
    total: number;
    items: { name: string; quantity: number }[];
  }[];
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Payment pending",
  processing: "Processing",
  "on-hold": "On hold",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
  failed: "Failed",
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function AccountDetails() {
  const [data, setData] = useState<AccountData | null>(null);
  const [editing, setEditing] = useState(false);
  const [savedNote, setSavedNote] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/account", { cache: "no-store" })
      .then((r) => r.json() as Promise<AccountData>)
      .then((d) => active && setData(d))
      .catch(() => active && setData({ ok: false, message: "Could not load your account details." }));
    return () => {
      active = false;
    };
  }, []);

  if (!data) return <div className="h-48 animate-pulse rounded-3xl border border-border-soft bg-surface" />;
  if (!data.ok || !data.profile) {
    return <p className="text-sm text-turmeric">{data.message ?? "Could not load your account details."}</p>;
  }

  const { profile, orders = [] } = data;

  return (
    <>
      <div className="rounded-3xl border border-border-soft bg-surface p-6 shadow-2xs sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-forest">Profile</p>
          {!editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(true);
                setSavedNote(false);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-forest hover:bg-forest-soft"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
            </button>
          )}
        </div>
        {savedNote && !editing && <p className="mt-2 text-sm font-semibold text-leaf-ink">Your details are saved.</p>}
        {editing ? (
          <ProfileForm
            initial={
              profile.addressParts ?? { name: profile.name, phone: profile.phone, address1: "", city: "", state: "", pincode: "" }
            }
            onCancel={() => setEditing(false)}
            onSaved={(v) => {
              setEditing(false);
              setSavedNote(true);
              setData((d) =>
                d && d.profile
                  ? {
                      ...d,
                      profile: {
                        ...d.profile,
                        name: v.name,
                        phone: v.phone,
                        address: [v.address1, v.city, v.state, v.pincode].filter(Boolean).join(", "),
                        addressParts: v,
                      },
                    }
                  : d
              );
            }}
          />
        ) : (
        <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-earth-muted">Name</dt>
            <dd className="font-semibold text-earth">{profile.name || "—"}</dd>
          </div>
          <div>
            <dt className="text-earth-muted">Email</dt>
            <dd className="font-semibold text-earth">{profile.email || "—"}</dd>
          </div>
          <div>
            <dt className="text-earth-muted">Phone</dt>
            <dd className="font-semibold text-earth">{profile.phone || "—"}</dd>
          </div>
          <div>
            <dt className="text-earth-muted">Delivery address</dt>
            <dd className="font-semibold text-earth">{profile.address || "Not added yet"}</dd>
          </div>
        </dl>
        )}
      </div>

      <div className="rounded-3xl border border-border-soft bg-surface p-6 shadow-2xs sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-forest">My orders</p>
        {orders.length === 0 ? (
          <p className="mt-3 text-sm text-earth-muted">No orders yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border-soft">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/account/orders/${o.id}`} className="group -mx-3 flex items-center gap-3 rounded-xl px-3 py-4 transition-colors hover:bg-cream-deep">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-earth">Order #{o.number}</p>
                      <p className="text-sm font-semibold text-forest">{formatInr(o.total)}</p>
                    </div>
                    <p className="mt-1 text-xs text-earth-muted">
                      {formatDate(o.date_created)} · {STATUS_LABELS[o.status] ?? o.status}
                    </p>
                    <p className="mt-1 line-clamp-1 text-sm text-earth">
                      {o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-earth-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

export function AccountView() {
  const { user, membership, isMember, isLoading, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) router.replace("/login?next=/account");
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return <div className="h-48 animate-pulse rounded-3xl border border-border-soft bg-surface" />;
  }

  const fee = membership?.fee ?? siteConfig.commerce.greenMember.feeInr;
  const credits = membership?.credits_left ?? [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-forest">My account</p>
        <h1 className="mt-1 font-heading text-4xl font-light text-earth sm:text-5xl">Hi, {user.name}</h1>
        <p className="text-sm text-earth-muted">{user.email}</p>
      </div>

      {isMember ? (
        <div className="rounded-3xl bg-forest p-6 text-cream shadow-sm sm:p-8">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-turmeric">
            <BadgeCheck className="h-4 w-4" aria-hidden="true" /> Green Member
          </p>
          <p className="mt-2 font-heading text-2xl font-semibold">Member prices are active</p>
          {membership?.expires_at ? (
            <p className="mt-1 text-sm text-cream/85">
              Valid till{" "}
              {new Date(membership.expires_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}{" "}
              ({daysLeft(membership.expires_at)} days left).
            </p>
          ) : membership?.since ? (
            <p className="mt-1 text-sm text-cream/85">
              Member since {new Date(membership.since).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}.
            </p>
          ) : null}
          <div className="mt-4 rounded-2xl bg-black/15 px-4 py-3 text-sm">
            {credits.length > 0 ? (
              <p>
                <span className="font-semibold text-turmeric">{formatInr(membership?.credit_total ?? 0)}</span> of your{" "}
                {formatInr(fee)} is still to come back: {credits.map((c) => formatInr(c)).join(" + ")} off your next{" "}
                {credits.length} {credits.length === 1 ? "order" : "orders"}.
              </p>
            ) : membership?.credit_pending ? (
              <p>Your {formatInr(fee)} refund starts after your joining order is delivered.</p>
            ) : (
              <p>Your {formatInr(fee)} joining fee has been fully returned.</p>
            )}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/basket"
              className="inline-flex min-h-[44px] items-center rounded-xl bg-turmeric px-5 text-sm font-bold text-earth hover:bg-[#e8b32e]"
            >
              Manage monthly basket
            </Link>
            <Link
              href="/shop"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-cream/40 px-5 text-sm font-semibold text-cream hover:bg-cream/10"
            >
              Shop at member prices
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-forest p-6 text-cream shadow-sm sm:p-8">
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-turmeric">
            <Leaf className="h-4 w-4" aria-hidden="true" /> Green Member (optional)
          </p>
          <p className="mt-2 font-heading text-3xl font-light text-cream">
            Member prices + your own monthly basket
          </p>
          <p className="mt-1 text-sm text-cream/85">
            Join for {formatInr(fee)} when you check out. Your {formatInr(fee)} comes back on your next 4 orders.
          </p>
          <Link
            href="/green-member"
            className="mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-turmeric px-5 text-sm font-bold text-earth hover:bg-[#e8b32e]"
          >
            See the benefits
          </Link>
        </div>
      )}

      <AccountDetails />

      {isMember && <BasketSummary />}

      <button
        type="button"
        onClick={async () => {
          await logout();
          router.push("/");
        }}
        className="inline-flex min-h-[44px] items-center rounded-xl border border-border-soft px-5 text-sm font-semibold text-earth hover:bg-cream-deep"
      >
        Log out
      </button>
    </div>
  );
}
