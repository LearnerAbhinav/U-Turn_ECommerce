"use client";

import { useEffect, useState } from "react";
import { siteConfig } from "@/config/site";

export interface ClientMembershipConfig {
  fee: number;
  productId: number | null;
  creditSchedule: number[];
  basketMin: number;
}

const gm = siteConfig.commerce.greenMember;
const DEFAULTS: ClientMembershipConfig = {
  fee: gm.feeInr,
  productId: null,
  creditSchedule: [...gm.creditScheduleInr],
  basketMin: gm.basketMinInr,
};

let cache: ClientMembershipConfig | null = null;
let inflight: Promise<ClientMembershipConfig> | null = null;

function load(): Promise<ClientMembershipConfig> {
  if (cache) return Promise.resolve(cache);
  if (!inflight) {
    inflight = fetch("/api/membership/config")
      .then((r) => r.json())
      .then((d: Partial<ClientMembershipConfig> & { ok?: boolean }) => {
        cache = {
          fee: Number(d.fee) || DEFAULTS.fee,
          productId: d.productId ?? null,
          creditSchedule: Array.isArray(d.creditSchedule) ? d.creditSchedule : DEFAULTS.creditSchedule,
          basketMin: Number(d.basketMin) || DEFAULTS.basketMin,
        };
        return cache;
      })
      .catch(() => {
        inflight = null;
        return DEFAULTS;
      });
  }
  return inflight;
}

/** Green Member plan details (fee, membership product id, refund plan), loaded once per visit. */
export function useMembershipConfig(): ClientMembershipConfig {
  const [config, setConfig] = useState<ClientMembershipConfig>(cache ?? DEFAULTS);
  useEffect(() => {
    let alive = true;
    void load().then((c) => alive && setConfig(c));
    return () => {
      alive = false;
    };
  }, []);
  return config;
}
