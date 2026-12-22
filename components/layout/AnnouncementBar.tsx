import Link from "next/link";
import { Leaf } from "lucide-react";
import { siteConfig } from "@/config/site";

export function AnnouncementBar() {
  return (
    <div className="bg-forest text-cream">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-2 text-center text-xs font-medium sm:text-sm">
        <Leaf className="hidden h-4 w-4 shrink-0 text-turmeric sm:block" aria-hidden="true" />
        <p>{siteConfig.brand.announcement}</p>
        <Link
          href="/green-member"
          className="shrink-0 font-semibold text-turmeric underline-offset-2 hover:underline"
        >
          Know more
        </Link>
      </div>
    </div>
  );
}
