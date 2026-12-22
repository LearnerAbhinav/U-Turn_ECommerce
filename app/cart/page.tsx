import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { CartPageView } from "@/components/cart/CartPageView";

export const metadata: Metadata = {
  title: "Your Cart",
  description: `Review your ${siteConfig.brand.name} pantry basket and proceed to secure checkout.`,
};

export default function CartPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-forest">
          Your cart
        </p>
        <h1 className="mt-1 font-heading text-4xl font-light text-earth sm:text-6xl">
          Your Pantry Cart
        </h1>
      </div>

      <CartPageView />
    </div>
  );
}
