import Link from "next/link";
import { siteConfig } from "@/config/site";
import { BrandLogo } from "./BrandLogo";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border-soft bg-cream-deep/65">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <BrandLogo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-earth-muted">
              {siteConfig.brand.description}
            </p>

            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-earth-muted">
                Social Channels
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {siteConfig.social.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    title={social.handle}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center rounded-xl border border-border-soft bg-surface px-3.5 text-xs font-medium text-earth-muted transition-colors hover:border-forest/35 hover:text-forest md:min-h-[36px]"
                  >
                    {social.label}
                  </a>
                ))}
              </div>
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-heading text-base font-semibold text-earth">
              Pantry Staples
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              {siteConfig.stapleCategories.slice(0, 8).map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/shop?category=${cat.slug}`}
                    className="inline-flex min-h-[44px] items-center text-earth-muted transition-colors hover:text-forest md:min-h-[32px]"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-heading text-base font-semibold text-earth">
              Policies &amp; Info
            </h3>
            <ul className="mt-3 space-y-1 text-sm">
              {siteConfig.policies.map((policy) => (
                <li key={policy.slug}>
                  <Link
                    href={policy.href}
                    className="inline-flex min-h-[44px] items-center text-earth-muted transition-colors hover:text-forest md:min-h-[32px]"
                  >
                    {policy.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/about"
                  className="inline-flex min-h-[44px] items-center text-earth-muted transition-colors hover:text-forest md:min-h-[32px]"
                >
                  Our Story
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="inline-flex min-h-[44px] items-center text-earth-muted transition-colors hover:text-forest md:min-h-[32px]"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="font-heading text-base font-semibold text-earth">
              Customer Care
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-earth-muted">
              <li>
                <span className="block text-xs uppercase tracking-wider text-earth-muted/80">
                  Email
                </span>
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="inline-flex min-h-[44px] items-center font-medium text-earth hover:text-forest md:min-h-0"
                >
                  {siteConfig.contact.email}
                </a>
              </li>
              <li>
                <span className="block text-xs uppercase tracking-wider text-earth-muted/80">
                  Phone ({siteConfig.contact.hours})
                </span>
                <a
                  href={`tel:${siteConfig.contact.phone}`}
                  className="inline-flex min-h-[44px] items-center font-medium text-earth hover:text-forest md:min-h-0"
                >
                  {siteConfig.contact.phone}
                </a>
              </li>
              <li>
                <span className="block text-xs uppercase tracking-wider text-earth-muted/80">
                  Address
                </span>
                <span className="block text-sm text-earth">
                  {siteConfig.contact.address}
                </span>
              </li>
              <li>
                <a
                  href={siteConfig.contact.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-forest px-4 text-xs font-semibold text-cream hover:bg-forest-hover md:min-h-[36px]"
                >
                  Chat on WhatsApp
                </a>
              </li>
            </ul>

            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-earth-muted">
                We accept
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {siteConfig.paymentPlaceholders.map((method) => (
                  <span
                    key={method}
                    className="rounded-lg border border-border-soft bg-surface px-2.5 py-1 text-[11px] font-medium text-earth-muted"
                  >
                    {method}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-border-soft pt-6 text-xs text-earth-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            {siteConfig.legal.entityName} &middot; GSTIN{" "}
            {siteConfig.legal.gstin}
          </p>
          <p>{siteConfig.legal.fssaiFooterNote}</p>
        </div>
      </div>
    </footer>
  );
}
