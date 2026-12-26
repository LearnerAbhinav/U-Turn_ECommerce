import { Leaf } from "lucide-react";
import { siteConfig } from "@/config/site";
import { formatInr } from "@/lib/format";

interface GreenMemberStripProps {
  greenPrice: number;
  sellingPrice: number;
  /** "card" is compact; "detail" shows the full explanation. */
  variant?: "card" | "detail";
}

export function GreenMemberStrip({
  greenPrice,
  sellingPrice,
  variant = "card",
}: GreenMemberStripProps) {
  const save = Math.max(0, sellingPrice - greenPrice);
  const fee = siteConfig.commerce.greenMember.feeInr;

  if (variant === "card") {
    return (
      <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-forest px-2.5 py-1.5 text-cream">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium">
          <Leaf className="h-3 w-3" aria-hidden="true" />
          Green Member
        </span>
        <span className="text-sm font-bold">{formatInr(greenPrice)}</span>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl bg-forest text-cream shadow-sm">
      <div className="flex items-center justify-between gap-4 px-5 py-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-cream/80">
            <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
            Green Member Price
          </p>
          <p className="mt-1 font-heading text-3xl font-semibold">
            {formatInr(greenPrice)}
          </p>
        </div>
        {save > 0 && (
          <span className="rounded-full bg-turmeric px-3 py-1.5 text-xs font-bold text-earth">
            Save {formatInr(save)} more
          </span>
        )}
      </div>
      <p className="border-t border-cream/15 bg-black/10 px-5 py-2.5 text-xs leading-relaxed text-cream/90">
        Green Members pay this price. Join for {formatInr(fee)} when you check out (optional), and
        your {formatInr(fee)} comes back on your next 4 orders.{" "}
        <a href="/green-member" className="font-semibold underline underline-offset-2">
          Know more
        </a>
      </p>
    </div>
  );
}
