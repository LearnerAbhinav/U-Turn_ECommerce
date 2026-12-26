import type { Metadata } from "next";
import { Suspense } from "react";
import { Leaf } from "lucide-react";
import { siteConfig } from "@/config/site";
import { formatInr } from "@/lib/format";
import { AuthForm } from "@/components/auth/AuthForm";
import { PantryPack } from "@/components/visual/PantryPack";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:px-8">
      <aside className="relative hidden overflow-hidden rounded-3xl bg-forest p-10 text-cream lg:col-span-6 lg:flex lg:flex-col lg:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-turmeric">
            <Leaf className="h-4 w-4" aria-hidden="true" /> Green Member
          </p>
          <h2 className="mt-4 font-heading text-5xl font-light leading-tight">
            Log in to see your member prices.
          </h2>
          <ul className="mt-6 space-y-3 text-base text-cream/85">
            <li>· Optional Green Member plan: {formatInr(siteConfig.commerce.greenMember.feeInr)}, refunded on your next 4 orders</li>
            <li>· Track your orders</li>
            <li>· Plan a monthly basket</li>
          </ul>
        </div>
        <div className="relative mt-10 flex h-56 items-end justify-center gap-4" aria-hidden="true">
          <div className="absolute inset-x-6 bottom-0 h-10 rounded-[50%] bg-forest-hover" />
          <PantryPack kind="pouch" label="Chakki Atta" className="pack-float relative h-44 w-auto" />
          <PantryPack kind="bottle" label="Mustard Oil" className="pack-float relative h-52 w-auto [animation-delay:0.6s]" />
          <PantryPack kind="jar" label="A2 Ghee" className="pack-float relative h-40 w-auto [animation-delay:1.2s]" />
        </div>
      </aside>
      <div className="flex items-center lg:col-span-6">
        <Suspense fallback={null}>
          <AuthForm />
        </Suspense>
      </div>
    </div>
  );
}
