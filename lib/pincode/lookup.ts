/** Client helper: look up city/state for a 6-digit pincode. Never throws. */
export async function lookupPincode(pin: string): Promise<{ city: string; state: string } | null> {
  if (!/^[1-9]\d{5}$/.test(pin)) return null;
  try {
    const r = await fetch(`/api/pincode?pin=${pin}`, { signal: AbortSignal.timeout(8000) });
    const d = (await r.json()) as { ok: boolean; city?: string; state?: string };
    return d.ok && d.city && d.state ? { city: d.city, state: d.state } : null;
  } catch {
    return null;
  }
}
