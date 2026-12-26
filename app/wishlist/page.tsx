import type { Metadata } from "next";
import { WishlistView } from "@/components/wishlist/WishlistView";

export const metadata: Metadata = { title: "My Wishlist", description: "Products you saved for later." };

export default function WishlistPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blossom">Saved for later</p>
      <h1 className="mt-2 font-heading text-5xl font-light text-earth">My wishlist</h1>
      <div className="mt-8">
        <WishlistView />
      </div>
    </div>
  );
}
