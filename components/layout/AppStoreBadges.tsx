import { siteConfig } from "@/config/site";
import { APPLE_PATH, GOOGLE_PLAY_PATH } from "@/components/visual/BrandIcons";

/** "Get it on Google Play" and "Download on the App Store" badges for the U-Turn app. */
export function AppStoreBadges({ className = "" }: { className?: string }) {
  const badge =
    "inline-flex min-h-[48px] items-center gap-2.5 rounded-xl bg-[#111] px-4 py-1.5 text-white transition-transform hover:-translate-y-0.5 hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest";
  return (
    <div className={`flex flex-wrap gap-2.5 ${className}`}>
      <a href={siteConfig.apps.play} target="_blank" rel="noopener noreferrer" className={badge} aria-label="Get the U-Turn app on Google Play">
        <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
          <defs>
            <linearGradient id="gp-badge" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#00D7FE" />
              <stop offset="0.45" stopColor="#00F076" />
              <stop offset="0.75" stopColor="#FFD500" />
              <stop offset="1" stopColor="#FF3A44" />
            </linearGradient>
          </defs>
          <path d={GOOGLE_PLAY_PATH} fill="url(#gp-badge)" />
        </svg>
        <span className="flex flex-col leading-none">
          <span className="text-[9px] font-medium uppercase tracking-wide text-white/80">Get it on</span>
          <span className="mt-0.5 text-[15px] font-semibold">Google Play</span>
        </span>
      </a>
      <a href={siteConfig.apps.ios} target="_blank" rel="noopener noreferrer" className={badge} aria-label="Download the U-Turn app on the App Store">
        <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" aria-hidden="true">
          <path d={APPLE_PATH} fill="#fff" />
        </svg>
        <span className="flex flex-col leading-none">
          <span className="text-[9px] font-medium text-white/80">Download on the</span>
          <span className="mt-0.5 text-[15px] font-semibold">App Store</span>
        </span>
      </a>
    </div>
  );
}
