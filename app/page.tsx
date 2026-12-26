import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  Droplets,
  PackageCheck,
  ShieldCheck,
  Sprout,
} from "lucide-react";
import { siteConfig, type TrustStripItem } from "@/config/site";
import { getCategories, getProducts } from "@/lib/woocommerce/client";
import { ProductCard } from "@/components/product/ProductCard";
import { CatalogFallback } from "@/components/product/CatalogFallback";
import { HeroScene } from "@/components/home/HeroScene";
import { SafeImage } from "@/components/visual/SafeImage";
import { PantryPack, packKindFor } from "@/components/visual/PantryPack";
import { formatInr } from "@/lib/format";
import { matchStapleCategories, photoByCategory } from "@/lib/catalog-matching";

function TrustIcon({ id }: { id: TrustStripItem["id"] }) {
  switch (id) {
    case "farm":
      return <Sprout className="h-5 w-5" aria-hidden="true" />;
    case "pressed":
      return <Droplets className="h-5 w-5" aria-hidden="true" />;
    case "batch":
      return <PackageCheck className="h-5 w-5" aria-hidden="true" />;
    case "checkout":
      return <ShieldCheck className="h-5 w-5" aria-hidden="true" />;
  }
}

async function BestsellersSection() {
  const [featuredResult, latestResult] = await Promise.all([
    getProducts({ perPage: 8, featured: true }),
    getProducts({ perPage: 8, orderby: "date", order: "desc" }),
  ]);

  const products =
    featuredResult.ok && featuredResult.data.length > 0
      ? featuredResult.data
      : latestResult.data;

  const isUnavailable = !featuredResult.ok && !latestResult.ok;

  if (isUnavailable) {
    return <CatalogFallback mode="unavailable" />;
  }

  if (products.length === 0) {
    return <CatalogFallback mode="empty" />;
  }

  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-3">
      {products.slice(0, 6).map((product) => (
        <div
          key={product.id}
          className="w-[76vw] max-w-[300px] shrink-0 snap-start md:w-auto md:max-w-none md:shrink"
        >
          <ProductCard product={product} />
        </div>
      ))}
    </div>
  );
}


const TILE_TONES = ["bg-cream-deep", "bg-forest-soft", "bg-turmeric-soft"];

async function CategoryShowcase() {
  const [liveCategories, products] = await Promise.all([getCategories(), getProducts({ perPage: 100 })]);
  const matched = liveCategories.ok
    ? matchStapleCategories(
        siteConfig.stapleCategories.map((c) => c.slug),
        liveCategories.data
      )
    : new Map();
  const photos = products.ok ? photoByCategory(products.data) : new Map();
  const liveBySlug = new Map<
    string,
    { slug: string; count: number; imageSrc: string | null; imageAlt: string }
  >();
  for (const [stapleSlug, cat] of matched) {
    const photo = cat.imageSrc ? { src: cat.imageSrc, alt: cat.imageAlt } : photos.get(cat.id);
    liveBySlug.set(stapleSlug, {
      slug: cat.slug,
      count: cat.count,
      imageSrc: photo?.src ?? null,
      imageAlt: photo?.alt ?? cat.name,
    });
  }

  return (
    <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-6">
      {siteConfig.stapleCategories.map((cat, idx) => {
        const live = liveBySlug.get(cat.slug);
        return (
          <Link
            key={cat.slug}
            href={`/shop?category=${live?.slug ?? cat.slug}`}
            className={`group relative flex w-[42vw] max-w-[180px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl transition-transform duration-300 hover:-translate-y-1 sm:w-auto sm:max-w-none ${
              TILE_TONES[idx % TILE_TONES.length]
            }`}
          >
            <div className="relative flex aspect-square items-end justify-center overflow-hidden">
              {live?.imageSrc ? (
                <SafeImage
                  src={live.imageSrc}
                  alt={live.imageAlt}
                  fill
                  sizes="(max-width: 640px) 42vw, (max-width: 1024px) 33vw, 16vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                  fallback={
                    <PantryPack
                      kind={packKindFor(cat.slug)}
                      label={cat.label.split(" ")[0]}
                      className="pack-float mb-1 h-[78%] w-auto drop-shadow-sm"
                    />
                  }
                />
              ) : (
                <PantryPack
                  kind={packKindFor(cat.slug)}
                  label={cat.label.split(" ")[0]}
                  className="pack-float mb-1 h-[78%] w-auto drop-shadow-sm"
                />
              )}
            </div>
            <div className="flex flex-1 flex-col p-3.5">
              <span className="font-heading text-base font-medium leading-tight text-earth group-hover:text-forest sm:text-lg">
                {cat.label}
              </span>
              <span className="mt-1 line-clamp-2 text-xs leading-snug text-earth-muted">
                {cat.shortNote}
              </span>
              {typeof live?.count === "number" && live.count > 0 && (
                <span className="mt-2 w-fit rounded-full bg-surface/80 px-2 py-0.5 text-[11px] font-semibold text-forest">
                  {live.count} products
                </span>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function PantryGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div
          key={idx}
          className="h-[380px] animate-pulse rounded-2xl border border-border-soft bg-surface"
        />
      ))}
    </div>
  );
}

export default function HomePage() {
  const gm = siteConfig.commerce.greenMember;
  const refund = gm.creditScheduleInr.map((c) => formatInr(c)).join(" + ");

  return (
    <div>
      {/* 1. Hero: copy left, 3D pantry still life right */}
      <section className="relative overflow-hidden bg-forest text-cream">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 top-10 h-[640px] w-[640px] rounded-full bg-forest-hover lg:-right-24 lg:top-6"
        />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-4 pt-10 pb-4 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:py-20">
          <div className="animate-fade-up lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-turmeric">
              {siteConfig.copy.heroEyebrow}
            </p>
            <h1 className="mt-4 font-heading text-[2.75rem] font-light leading-[1.04] tracking-tight sm:text-6xl lg:text-[4rem] xl:text-[4.5rem]">
              Simply homemade.
              <br />
              Honestly good.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-cream/85 sm:text-lg">
              {siteConfig.copy.heroSubtitle}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/shop"
                className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl bg-turmeric px-8 text-base font-bold text-earth shadow-sm transition-colors hover:bg-[#e8b32e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
              >
                {siteConfig.copy.heroPrimaryCta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/green-member"
                className="inline-flex min-h-[52px] items-center justify-center rounded-xl border border-cream/50 px-7 text-base font-semibold text-cream transition-colors hover:bg-cream/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
              >
                {siteConfig.copy.heroSecondaryCta}
              </Link>
            </div>
            <p className="mt-6 inline-flex items-center gap-2 text-sm text-cream/80">
              <span className="h-2 w-2 rounded-full bg-turmeric" aria-hidden="true" />
              {siteConfig.copy.heroBadge}
            </p>
          </div>
          <div className="-mx-4 sm:mx-0 lg:col-span-6">
            <HeroScene />
          </div>
        </div>
      </section>

      {/* 2. Trust strip */}
      <section aria-label="Store commitments" className="bg-cream-deep">
        <div className="mx-auto flex max-w-7xl snap-x gap-3 overflow-x-auto px-4 py-5 sm:px-6 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:px-8 lg:py-8">
          {siteConfig.trustStrip.map((item) => (
            <div key={item.id} className="flex min-w-[240px] shrink-0 snap-start items-center gap-3.5 lg:min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface text-forest shadow-2xs">
                <TrustIcon id={item.id} />
              </div>
              <div>
                <h2 className="font-sans text-sm font-semibold text-earth">{item.title}</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-earth-muted">{item.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Pantry categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest">
              {siteConfig.copy.categoriesEyebrow}
            </p>
            <h2 className="mt-2 font-heading text-3xl font-light text-earth sm:text-5xl lg:text-6xl">
              {siteConfig.copy.categoriesTitle}
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 text-sm font-semibold text-forest hover:underline"
          >
            View all {siteConfig.stapleCategories.length}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <Suspense
          fallback={
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {siteConfig.stapleCategories.map((cat) => (
                <div key={cat.slug} className="aspect-[4/5] animate-pulse rounded-2xl bg-cream-deep" />
              ))}
            </div>
          }
        >
          <CategoryShowcase />
        </Suspense>
      </section>

      {/* 4. Kitchen bestsellers: title column + product grid */}
      <section className="bg-surface">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8">
          <div className="lg:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest">
              {siteConfig.copy.bestsellersEyebrow}
            </p>
            <h2 className="mt-2 font-heading text-3xl font-light leading-tight text-earth sm:text-5xl">
              {siteConfig.copy.bestsellersTitle}
            </h2>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-earth-muted sm:text-base">
              Every pack is homemade in small batches by women&rsquo;s self-help groups.
            </p>
            <Link
              href="/shop"
              className="mt-6 hidden min-h-[48px] items-center gap-2 rounded-xl bg-forest px-6 text-sm font-semibold text-cream transition-colors hover:bg-forest-hover lg:inline-flex"
            >
              Shop all products
            </Link>
          </div>
          <div className="lg:col-span-9">
            <Suspense fallback={<PantryGridSkeleton />}>
              <BestsellersSection />
            </Suspense>
          </div>
        </div>
      </section>

      {/* 5. Green Member */}
      <section className="overflow-hidden bg-turmeric-soft">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest">Green Member</p>
            <p className="mt-2 whitespace-nowrap font-heading text-[5rem] font-light leading-none tracking-tight text-forest sm:text-[8rem] lg:text-[8.5rem] xl:text-[9.5rem]">
              {formatInr(gm.feeInr)}
            </p>
            <p className="mt-3 font-heading text-2xl italic text-earth sm:text-3xl">
              to join. And you get it all back.
            </p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-earth-muted sm:text-base">
              Green Member is optional. Shop normally anytime, or join for member prices and a monthly basket.
            </p>
            <Link
              href="/green-member"
              className="mt-8 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-forest px-6 text-sm font-semibold text-cream transition-colors hover:bg-forest-hover"
            >
              How Green Member works
            </Link>
          </div>
          <ol className="lg:col-span-6 lg:pt-8">
            {[
              [`Join for ${formatInr(gm.feeInr)} at checkout`, "Tick “Yes, make me a Green Member” in your cart. Member prices apply on that same order."],
              ["Set your monthly basket", `Pick your staples and a delivery date. Edit anytime until 7 days before delivery. Minimum ${formatInr(gm.basketMinInr)} at member prices.`],
              [`Get your ${formatInr(gm.feeInr)} back`, `${refund} comes off your next ${gm.creditScheduleInr.length} orders.`],
            ].map(([title, body], i) => (
              <li key={title} className="flex gap-5 border-t border-forest/20 py-6">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-forest text-sm font-bold text-cream">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-heading text-2xl text-earth">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-earth-muted sm:text-base">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 6. Our story */}
      <section className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8">
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-forest-soft lg:col-span-6">
          {/* Illustration until SHG photography is added */}
          <svg viewBox="0 0 620 465" className="h-full w-full" role="img" aria-label={siteConfig.copy.storyImageAlt}>
            <circle cx="470" cy="110" r="62" fill="#D9A21B" />
            <path d="M0 290 C150 230 300 330 620 260 L620 465 L0 465 Z" fill="#1F3D2B" fillOpacity="0.85" />
            <path d="M0 360 C200 300 380 400 620 340 L620 465 L0 465 Z" fill="#162E20" />
            <g stroke="#D9A21B" strokeWidth="3" opacity="0.75">
              <path d="M60 430 L60 360" /><path d="M90 440 L90 365" /><path d="M120 432 L120 358" /><path d="M150 442 L150 370" />
            </g>
          </svg>
        </div>
        <div className="lg:col-span-6 lg:pl-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest">
            {siteConfig.copy.storyEyebrow}
          </p>
          <h2 className="mt-2 font-heading text-3xl font-light leading-tight text-earth sm:text-5xl">
            {siteConfig.copy.storyTitle}
          </h2>
          <p className="mt-5 text-base leading-relaxed text-earth-muted">
            {siteConfig.brand.mission} Village self-help groups are trained in production, quality
            control and market linkage, so their homemade products can reach kitchens across India.
          </p>
          <Link
            href="/about"
            className="mt-6 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-forest hover:underline"
          >
            Read our story <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* 7. Offers + app */}
      <section className="bg-cream-deep">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-forest">
              {siteConfig.copy.newsletterEyebrow}
            </p>
            <h2 className="mt-2 font-heading text-3xl font-light text-earth sm:text-4xl">
              Get offers and new products first
            </h2>
            <p className="mt-2 max-w-lg text-sm text-earth-muted sm:text-base">
              Chat with us on WhatsApp or join our Telegram channel for Green Member offers and fresh
              homemade launches. Also on Android and iOS.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-6 lg:justify-end">
            <a href={siteConfig.contact.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center rounded-xl bg-forest px-5 text-sm font-semibold text-cream hover:bg-forest-hover">
              WhatsApp us
            </a>
            <a href="https://t.me/uturn4nature" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center rounded-xl border border-forest px-5 text-sm font-semibold text-forest hover:bg-forest-soft">
              Join Telegram
            </a>
            <a href={siteConfig.apps.play} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center rounded-xl border border-forest px-5 text-sm font-semibold text-forest hover:bg-forest-soft">
              Google Play
            </a>
            <a href={siteConfig.apps.ios} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[48px] items-center rounded-xl border border-forest px-5 text-sm font-semibold text-forest hover:bg-forest-soft">
              App Store
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
