import Link from "next/link";
import { Leaf } from "lucide-react";
import { siteConfig } from "@/config/site";

export function AnnouncementBar() {
  return (
    <div className="bg-leaf text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-2 text-center text-xs font-medium sm:text-sm">
        <Leaf className="hidden h-4 w-4 shrink-0 text-white sm:block" aria-hidden="true" />
        <p>{siteConfig.brand.announcement}</p>
        <Link
          href="/green-member"
          className="shrink-0 rounded-full bg-white px-2.5 py-0.5 font-semibold text-blossom hover:bg-blossom-soft"
        >
          Know more
        </Link>
      </div>
    </div>
  );
}
