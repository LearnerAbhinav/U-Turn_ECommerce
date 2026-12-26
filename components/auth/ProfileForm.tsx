"use client";

import { useRef, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { lookupPincode } from "@/lib/pincode/lookup";

export interface AddressParts {
  name: string;
  phone: string;
  address1: string;
  city: string;
  state: string;
  pincode: string;
}

const inputCls =
  "w-full min-h-[48px] rounded-xl border border-border-soft bg-cream px-4 text-base text-earth outline-none transition-colors focus:border-forest focus:ring-2 focus:ring-forest/15";

/** Edit name, mobile number and delivery address. */
export function ProfileForm({ initial, onSaved, onCancel }: { initial: AddressParts; onSaved: (v: AddressParts) => void; onCancel: () => void }) {
  const [v, setV] = useState<AddressParts>(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const auto = useRef({ city: "", state: "" });
  const set = (k: keyof AddressParts) => (e: { currentTarget: { value: string } }) => {
    const value = e.currentTarget.value;
    setV((p) => ({ ...p, [k]: value }));
  };

  async function onPin(raw: string) {
    const pin = raw.replace(/\D/g, "").slice(0, 6);
    setV((p) => ({ ...p, pincode: pin }));
    if (pin.length !== 6) return;
    const hit = await lookupPincode(pin);
    if (!hit) return;
    setV((p) => ({
      ...p,
      city: !p.city || p.city === auto.current.city ? hit.city : p.city,
      state: !p.state || p.state === auto.current.state ? hit.state : p.state,
    }));
    auto.current = hit;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const r = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(v),
        signal: AbortSignal.timeout(20000),
      });
      const d = (await r.json()) as { ok: boolean; message?: string };
      if (!d.ok) {
        setMsg(d.message ?? "Could not save. Please try again.");
        return;
      }
      onSaved(v);
    } catch {
      setMsg("Network issue. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-earth">
          Full name
          <input value={v.name} onChange={set("name")} required minLength={2} maxLength={80} autoComplete="name" className={`mt-1.5 ${inputCls}`} />
        </label>
        <label className="block text-sm font-semibold text-earth">
          Mobile number
          <input
            value={v.phone}
            onChange={(e) => setV((p) => ({ ...p, phone: e.currentTarget.value.replace(/\D/g, "").slice(0, 10) }))}
            required
            inputMode="numeric"
            pattern="[6-9][0-9]{9}"
            title="10-digit mobile number"
            autoComplete="tel-national"
            className={`mt-1.5 ${inputCls}`}
          />
        </label>
      </div>
      <label className="block text-sm font-semibold text-earth">
        Address (house, street, area)
        <textarea value={v.address1} onChange={set("address1")} rows={2} maxLength={200} autoComplete="street-address" className={`mt-1.5 py-3 ${inputCls}`} />
      </label>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="block text-sm font-semibold text-earth">
          Pincode
          <input value={v.pincode} onChange={(e) => void onPin(e.currentTarget.value)} inputMode="numeric" pattern="[0-9]{6}" title="6-digit pincode" autoComplete="postal-code" className={`mt-1.5 ${inputCls}`} />
        </label>
        <label className="block text-sm font-semibold text-earth">
          City
          <input value={v.city} onChange={set("city")} maxLength={80} autoComplete="address-level2" className={`mt-1.5 ${inputCls}`} />
        </label>
        <label className="block text-sm font-semibold text-earth">
          State
          <input value={v.state} onChange={set("state")} maxLength={80} autoComplete="address-level1" className={`mt-1.5 ${inputCls}`} />
        </label>
      </div>
      {msg && <p className="text-sm font-semibold text-turmeric">{msg}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={saving} className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-forest px-6 text-sm font-semibold text-cream hover:bg-forest-hover disabled:opacity-60">
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Save details
        </button>
        <button type="button" onClick={onCancel} className="inline-flex min-h-[48px] items-center rounded-xl border border-border-soft px-6 text-sm font-semibold text-earth hover:bg-cream-deep">
          Cancel
        </button>
      </div>
    </form>
  );
}
