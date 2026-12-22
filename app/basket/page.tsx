import type { Metadata } from "next";
import { getProducts } from "@/lib/woocommerce/client";
import { BasketPlanner } from "@/components/basket/BasketPlanner";

export const metadata: Metadata = {
  title: "My Monthly Basket",
  description: "Plan your Green Member monthly delivery.",
};

export default async function BasketPage() {
  const result = await getProducts({ perPage: 40 });
  const catalog = result.ok
    ? result.data
        .filter((p) => p.purchasable)
        .map((p) => ({
          productId: p.id,
          name: p.name,
          unitPrice: p.greenMemberPrice ?? p.price,
        }))
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest">Green Member · Monthly basket</p>
      <h1 className="mt-2 font-heading text-5xl font-light text-earth sm:text-6xl">Your monthly basket</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-earth-muted sm:text-base">
        Pick a delivery day and the staples you want every month. We create the order 7 days before delivery, and
        you pay at checkout. No auto-debit.
      </p>
      <div className="mt-8">
        <BasketPlanner catalog={catalog} />
      </div>
    </div>
  );
}
