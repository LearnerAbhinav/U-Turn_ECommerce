"use client";

import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site";
import { SocialIcon } from "@/components/visual/BrandIcons";

/** Floating "Chat on WhatsApp" button. Sits above the mobile sticky bars. */
export function WhatsAppFab() {
  const path = usePathname();
  // Cart, checkout and basket: on phones the button would cover prices and the pay button, so show it from desktop up.
  const desktopOnly = ["/cart", "/checkout", "/basket"].some((p) => path?.startsWith(p));
  // Product pages have a sticky add-to-cart bar on phones: lift the button above it.
  const lifted = path?.startsWith("/product/");
  const text = encodeURIComponent("Hi U-Turn4Nature, I have a question about my order.");
  return (
    <a
      href={`${siteConfig.contact.whatsappUrl}?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className={`fixed right-4 z-40 h-14 w-14 items-center justify-center rounded-full bg-[#25D366] shadow-[0_8px_24px_rgba(37,211,102,0.35)] transition-transform hover:scale-105 sm:right-6 ${
        desktopOnly ? "hidden lg:inline-flex" : "inline-flex"
      } ${lifted ? "bottom-24 lg:bottom-6" : "bottom-5 sm:bottom-6"}`}
    >
      <SocialIcon name="WhatsApp" color="#fff" className="h-7 w-7" />
    </a>
  );
}
