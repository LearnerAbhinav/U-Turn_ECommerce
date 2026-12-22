import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";

type PolicyParams = Promise<{ slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: PolicyParams;
}): Promise<Metadata> {
  const { slug } = await params;
  const policy = siteConfig.policies.find((p) => p.slug === slug);
  if (!policy) return { title: "Policy" };
  return {
    title: policy.label,
    description: `${policy.label} for ${siteConfig.legal.entityName}.`,
  };
}

async function PolicyContent({ params }: { params: PolicyParams }) {
  const { slug } = await params;
  const policy = siteConfig.policies.find((p) => p.slug === slug);

  if (!policy) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-forest">
        Store Policy
      </p>
      <h1 className="mt-2 font-heading text-3xl font-semibold text-earth sm:text-4xl">
        {policy.label}
      </h1>

      <div className="mt-8 rounded-2xl border border-border-soft bg-surface p-6 shadow-2xs sm:p-8">
        <p className="text-sm leading-relaxed text-earth-muted sm:text-base">
          {policy.summary}
        </p>
        {policy.sections && (
          <div className="mt-6 space-y-7">
            {policy.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="font-heading text-lg font-semibold text-earth">
                  {section.heading}
                </h2>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-earth-muted sm:text-base">
                  {section.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
        <div className="mt-6 border-t border-border-soft pt-5 text-xs text-earth-muted">
          <p className="font-semibold text-earth">
            {siteConfig.legal.entityName}
          </p>
          <p className="mt-1">
            GSTIN: {siteConfig.legal.gstin} &middot; Support:{" "}
            {siteConfig.contact.email} &middot; {siteConfig.contact.phone} (
            {siteConfig.contact.hours})
          </p>
        </div>
      </div>

      <div className="mt-8">
        <Link
          href="/shop"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-forest px-5 text-sm font-semibold text-cream hover:bg-forest-hover"
        >
          Back to Pantry
        </Link>
      </div>
    </div>
  );
}

export default function PolicyPage({ params }: { params: PolicyParams }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="h-56 animate-pulse rounded-2xl border border-border-soft bg-surface" />
        </div>
      }
    >
      <PolicyContent params={params} />
    </Suspense>
  );
}
