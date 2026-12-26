import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderDetailView } from "@/components/auth/OrderDetailView";

export const metadata: Metadata = { title: "Order details", robots: { index: false } };

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetailView id={id} />;
}

export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl border border-border-soft bg-surface" />}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}
