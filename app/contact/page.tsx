import type { Metadata } from "next";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Reach ${siteConfig.brand.name} customer care via email or phone.`,
};

export default function ContactPage() {
  const c = siteConfig.contact;
  const methods = [
    { Icon: Mail, label: "Email", value: c.email, href: `mailto:${c.email}` },
    { Icon: Phone, label: "Phone", value: c.phoneDisplay, href: `tel:+91${c.phone}` },
    { Icon: Clock, label: "Support hours", value: c.hours, href: null },
    { Icon: MapPin, label: "Address", value: c.address, href: null },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest">Customer care</p>
      <h1 className="mt-2 font-heading text-5xl font-light text-earth sm:text-7xl">Get in touch</h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-earth-muted">
        Questions about pantry staples, pack sizes, Green Member or an existing order? Reach our team during
        support hours.
      </p>

      <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          {methods.map(({ Icon, label, value, href }) => (
            <li key={label} className="rounded-3xl border border-border-soft bg-surface p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-forest-soft text-forest">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-earth-muted">{label}</h2>
              {href ? (
                <a href={href} className="mt-1 inline-flex min-h-[44px] items-center font-heading text-xl text-forest hover:underline">
                  {value}
                </a>
              ) : (
                <p className="mt-2 font-heading text-xl leading-snug text-earth">{value}</p>
              )}
            </li>
          ))}
        </ul>

        <div className="flex flex-col justify-between gap-8 rounded-3xl bg-forest p-7 text-cream sm:p-10 lg:col-span-5">
          <div>
            <MessageCircle className="h-8 w-8 text-turmeric" aria-hidden="true" />
            <h2 className="mt-4 font-heading text-4xl font-light">Fastest on WhatsApp</h2>
            <p className="mt-3 text-sm leading-relaxed text-cream/85 sm:text-base">
              Message us on WhatsApp. For order questions, keep your order number handy.
            </p>
          </div>
          <a
            href={c.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[52px] items-center justify-center rounded-xl bg-turmeric px-6 text-base font-bold text-earth hover:bg-[#e8b32e]"
          >
            Chat on WhatsApp
          </a>
        </div>
      </div>

      <p className="mt-8 text-sm text-earth-muted">
        {siteConfig.legal.entityName} · GSTIN {siteConfig.legal.gstin}
      </p>
    </div>
  );
}
