import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Droplets, PackageCheck, Sprout } from "lucide-react";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Our Story",
  description: `Learn about ${siteConfig.brand.name} and our farm-to-home approach to homemade Indian pantry staples.`,
};

const pillars = [
  { Icon: Sprout, title: "People", body: "Livelihoods for rural women entrepreneurs." },
  { Icon: Droplets, title: "Planet", body: "Traditional, natural processing." },
  { Icon: PackageCheck, title: "Palate", body: "Homemade taste, no added preservatives or artificial flavour." },
];

const howWeWork = [
  ["Training", "Village self-help group women are trained in production, quality control and market linkage."],
  ["Village units", "Agro-based natural processing units are set up in the villages themselves."],
  ["To your kitchen", "Homemade staples are packed in small batches and delivered across India."],
];

export default function AboutPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-forest text-cream">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-turmeric">Our story</p>
            <h1 className="mt-4 font-heading text-5xl font-light leading-[1.05] sm:text-6xl">
              {siteConfig.brand.tagline}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-cream/85 sm:text-lg">
              {siteConfig.brand.mission}
            </p>
          </div>
          <div className="lg:col-span-6">
            <svg
              viewBox="0 0 620 420"
              className="w-full rounded-3xl bg-forest-soft"
              role="img"
              aria-label="Illustration of fields under the sun"
            >
              <circle cx="470" cy="100" r="58" fill="#D9A21B" />
              <path d="M0 250 C150 190 300 290 620 220 L620 420 L0 420 Z" fill="#1F3D2B" fillOpacity="0.85" />
              <path d="M0 320 C200 260 380 360 620 300 L620 420 L0 420 Z" fill="#162E20" />
              <g stroke="#D9A21B" strokeWidth="3" opacity="0.75">
                <path d="M60 400 L60 330" /><path d="M90 410 L90 335" /><path d="M120 402 L120 328" /><path d="M150 412 L150 340" />
              </g>
            </svg>
          </div>
        </div>
      </section>

      {/* Pillars */}
      <section className="bg-cream-deep">
        <ul className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:px-8">
          {pillars.map(({ Icon, title, body }) => (
            <li key={title} className="flex items-start gap-4 rounded-2xl bg-surface p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest-soft text-forest">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-heading text-2xl text-earth">{title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-earth-muted">{body}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Editorial story */}
      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8">
        <h2 className="font-heading text-4xl font-light leading-tight text-earth sm:text-5xl lg:col-span-5">
          {siteConfig.copy.storyTitle}
        </h2>
        <div className="space-y-5 text-base leading-relaxed text-earth-muted sm:text-lg lg:col-span-7">
          <p>{siteConfig.copy.todos.storySection}</p>
          <p>{siteConfig.copy.todos.qualitySection}</p>
        </div>
      </section>

      {/* How we work */}
      <section className="bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest">How we work</p>
          <ol className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {howWeWork.map(([t, b], i) => (
              <li key={t} className="rounded-3xl bg-cream-deep p-6">
                <span className="font-heading text-5xl font-light text-forest">{i + 1}</span>
                <h3 className="mt-2 font-heading text-2xl text-earth">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-earth-muted sm:text-base">{b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Registered entity */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 rounded-3xl border border-border-soft bg-surface p-7 sm:p-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-heading text-3xl font-light text-earth">Registered entity</h2>
            <p className="mt-2 text-sm text-earth-muted">
              {siteConfig.legal.entityName} · GSTIN {siteConfig.legal.gstin}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/shop" className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-forest px-6 text-sm font-semibold text-cream hover:bg-forest-hover">
                Browse the pantry <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/contact" className="inline-flex min-h-[48px] items-center rounded-xl border border-forest px-6 text-sm font-semibold text-forest hover:bg-forest-soft">
                Contact us
              </Link>
            </div>
          </div>
          <ul className="space-y-3 text-sm text-earth lg:col-span-7">
            {siteConfig.legal.registrations.map((r) => (
              <li key={r} className="border-b border-border-soft pb-3">{r}</li>
            ))}
            <li className="text-earth-muted">{siteConfig.legal.fssaiFooterNote}</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
