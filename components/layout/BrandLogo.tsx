import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/config/site";

interface BrandLogoProps {
  compact?: boolean;
}

/**
 * Original U-Turn4Nature wordmark & botanical emblem placeholder.
 * TODO: Swap with official logo image asset via next/image when supplied.
 */
export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <Link
      href="/"
      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-1 py-1 text-forest transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
      aria-label={`${siteConfig.brand.name} — Home`}
    >
      <Image
        src={siteConfig.brand.logoUrl}
        alt=""
        width={44}
        height={44}
        priority
        className="h-9 w-9 shrink-0 sm:h-10 sm:w-10 rounded-xl border border-border-soft bg-white object-contain"
      />
      <span className="flex flex-col leading-none">
        <span className="whitespace-nowrap font-heading text-base font-semibold tracking-tight text-forest sm:text-xl">
          {/* Logo colours: "4" in blossom pink, "Nature" in leaf green. */}
          U-Turn<span className="text-blossom">4</span>
          <span className="text-leaf-ink">Nature</span>
        </span>
        {!compact && (
          <span className="hidden text-[11px] font-medium tracking-wide text-earth-muted sm:block">
            Farm to Home Staples
          </span>
        )}
      </span>
    </Link>
  );
}
