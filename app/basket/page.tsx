import type { Metadata } from "next";
import { getBasketCatalog } from "@/lib/basket/catalog";
import { BasketPlanner } from "@/components/basket/BasketPlanner";

export const metadata: Metadata = {
  title: "My Monthly Basket",
  description: "Plan your Green Member monthly delivery: pick your staples and a delivery date.",
};

export default async function BasketPage() {
  const catalog = await getBasketCatalog();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest">Green Member · Monthly basket</p>
      <h1 className="mt-2 font-heading text-5xl font-light text-earth sm:text-6xl">Your monthly basket</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-earth-muted sm:text-base">
        Choose the staples you want every month and a delivery date. Change it anytime until 7 days before delivery.
      </p>
      <div className="mt-8">
        <BasketPlanner catalog={catalog.items} categories={catalog.categories} catalogOk={catalog.ok} />
      </div>
    </div>
  );
}
