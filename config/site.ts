export interface NavItem {
  label: string;
  href: string;
}

export interface StapleCategoryMeta {
  slug: string;
  label: string;
  shortNote: string;
}

export interface TrustStripItem {
  id: "farm" | "pressed" | "batch" | "checkout";
  title: string;
  subtitle: string;
}

export interface PolicySection {
  heading: string;
  points: string[];
}

export interface PolicyLink {
  slug: string;
  label: string;
  href: string;
  summary: string;
  sections?: PolicySection[];
}

export interface SocialLinkPlaceholder {
  label: string;
  handle: string;
  href: string;
}

export const siteConfig = {
  brand: {
    name: "U-Turn4Nature",
    shortName: "U-Turn4Nature",
    tagline: "Simply Homemade Products by Village SHG Women",
    description:
      "Homemade chakki atta, cold-pressed oils, A2 ghee, dals, spices, gur, millets, pickles, snacks and gifts, made by rural Self-Help Group women across India.",
    /** Official logo (company CDN). Save a copy to /public/brand and point this there for production. */
    logoUrl: "https://cdn2.clevup.in/378284/LOGOUT2AUG25-1754702859985.jpeg",
    mission:
      "Empowering rural women to build self-sustaining livelihoods through entrepreneurship: people, planet and palate.",
    announcement: "Become a Green Member for ₹99: member prices on every product, a monthly basket, and your ₹99 back on your next 4 orders.",
    /**
     * TODO: Replace the inline BrandLogo mark in components/layout/BrandLogo.tsx
     * with the official logo asset once finalized.
     */
    logoPlaceholderNote: "Original wordmark placeholder",
  },
  nav: [
    { label: "Home", href: "/" },
    { label: "Shop All", href: "/shop" },
    { label: "Green Member", href: "/green-member" },
    { label: "Our Story", href: "/about" },
    { label: "Contact", href: "/contact" },
  ] satisfies NavItem[],
  /**
   * Core staple categories used for storefront discovery and filtering.
   * Live product counts and any additional store categories are merged dynamically.
   */
  stapleCategories: [
    {
      slug: "chakki-atta",
      label: "Chakki Atta",
      shortNote: "Stone-ground whole grain flours",
    },
    {
      slug: "cold-pressed-oil",
      label: "Cold Pressed Oils",
      shortNote: "Kachi ghani & wood-pressed oils",
    },
    {
      slug: "a2-ghee",
      label: "A2 Ghee",
      shortNote: "Traditional bilona-churned ghee",
    },
    {
      slug: "dal-pulses",
      label: "Dal & Pulses",
      shortNote: "Unpolished everyday lentils",
    },
    {
      slug: "spices",
      label: "Spices",
      shortNote: "Whole & freshly ground masalas",
    },
    {
      slug: "gur-khand",
      label: "Gur & Sweeteners",
      shortNote: "Natural cane jaggery & blocks",
    },
    {
      slug: "millets",
      label: "Millets",
      shortNote: "Heirloom grains for daily meals",
    },
    {
      slug: "rice",
      label: "Rice",
      shortNote: "Aged aromatic & everyday rice",
    },
    {
      slug: "pickles-papad",
      label: "Pickles",
      shortNote: "Small-batch homestyle achars",
    },
    {
      slug: "snacks-cookies",
      label: "Snacks",
      shortNote: "Wholesome roasted & traditional bites",
    },
    {
      slug: "gifts",
      label: "Gifts",
      shortNote: "Homemade gift hampers",
    },
    {
      slug: "handicraft",
      label: "Handicraft",
      shortNote: "Handmade by SHG artisans",
    },
  ] satisfies StapleCategoryMeta[],
  trustStrip: [
    {
      id: "farm",
      title: "Made by SHG women",
      subtitle: "Every purchase supports rural livelihoods",
    },
    {
      id: "pressed",
      title: "Cold pressed / stone ground",
      subtitle: "Traditional unhurried processing",
    },
    {
      id: "batch",
      title: "Homemade, small batch",
      subtitle: "No added preservatives or artificial flavour",
    },
    {
      id: "checkout",
      title: "Secure checkout",
      subtitle: "Encrypted payments & GST invoicing",
    },
  ] satisfies TrustStripItem[],
  contact: {
    email: "support@u-turn.in",
    phone: "7703944883",
    phoneDisplay: "+91 77039 44883",
    hours: "9 AM to 7 PM",
    address:
      "Plot No. 4, Sector Kheda Chauganpur, Ecotech 3, Greater Noida 201306, Uttar Pradesh",
    whatsappUrl: "https://wa.me/917703944883",
  },
  apps: {
    play: "https://play.google.com/store/apps/details?id=in_.uturn.store",
    ios: "https://apps.apple.com/in/app/uturn-nature/id6751807426",
  },
  legal: {
    entityName: "U-TURN4NATURE LLP",
    gstin: "09AAFFU8734N2ZC",
    registrations: [
      "LLP registration No. AAO-1180 (Companies Act, GoI)",
      "UAM No. UP28A0021075",
      "UP Startup registration No. R/STARTUP/UP/LKO/2023/00004170",
      "Startup India Certificate No. DPIIT33559",
    ],
    /**
     * FSSAI license is strictly per-product (not global).
     * Confirmed license 22721442000233 applies to mustard oil only and is read
     * per product from backend metadata or confirmed product mapping.
     */
    fssaiMetaKeys: ["fssai", "_fssai", "fssai_license", "fssai_number"] as const,
    fssaiFooterNote:
      "Product-specific FSSAI details appear on applicable product pages.",
  },
  policies: [
    {
      slug: "terms",
      label: "Terms & Conditions",
      href: "/policies/terms",
      summary:
        "How you may use this store, who owns the content, and how disputes are handled.",
      sections: [
        {
          heading: "Use of the site",
          points: [
            "Use this site only for lawful purposes.",
            "Fraud, misuse or any illegal activity on the site is not allowed.",
          ],
        },
        {
          heading: "Content ownership",
          points: [
            "Text, graphics, logos and images on this site belong to U-TURN4NATURE LLP and are protected by copyright.",
            "Unauthorised use of site content is prohibited.",
          ],
        },
        {
          heading: "Product information",
          points: [
            "We try to keep product descriptions accurate, but we do not guarantee they are complete or error-free.",
          ],
        },
        {
          heading: "Liability",
          points: [
            "U-TURN4NATURE LLP is not liable for damages arising from use of the site or from purchases, to the extent permitted by law.",
          ],
        },
        {
          heading: "Governing law and changes",
          points: [
            "These terms are governed by the laws of India.",
            "We may update these terms. Continued use of the site means you accept the changes.",
          ],
        },
        {
          heading: "Contact",
          points: [
            "Send questions to the support email listed below.",
          ],
        },
      ],
    },
    {
      slug: "payment",
      label: "Payment Policy",
      href: "/policies/payment",
      summary:
        "Accepted payment methods, how payments are secured, and when orders are processed.",
      sections: [
        {
          heading: "Accepted payment methods",
          points: [
            "Visa, Mastercard and American Express cards.",
            "Razorpay, UPI and digital wallets such as Google Pay.",
            "Bank transfer.",
            "Cash on delivery (COD).",
          ],
        },
        {
          heading: "Security",
          points: [
            "The site uses standard encryption and secure payment gateways.",
          ],
        },
        {
          heading: "Processing",
          points: [
            "Orders are processed after payment is received and verified.",
            "Card authorisation can take up to 24 hours.",
            "Bank transfers can take 3 to 5 business days to clear.",
          ],
        },
        {
          heading: "Disputes",
          points: [
            "Contact customer care right away if you face a payment issue. We will work to resolve it promptly.",
          ],
        },
      ],
    },
    {
      slug: "refund",
      label: "Refund Policy",
      href: "/policies/refund",
      summary:
        "How to cancel an order, when a refund is possible, and how long it takes.",
      sections: [
        {
          heading: "Cancellation",
          points: [
            "Orders can be cancelled within 6 hours of placing them.",
            "To cancel, email the support address below.",
          ],
        },
        {
          heading: "Damaged or defective products",
          points: [
            "Refunds are offered for damaged or defective products.",
            "Request the refund within 7 days of delivery, with proof of the damage or defect.",
          ],
        },
        {
          heading: "Returns",
          points: [
            "If your return is approved, we will send you instructions to ship the product back.",
            "Products returned more than 7 days after delivery, or not in their original condition, are not eligible.",
          ],
        },
        {
          heading: "Refund timing",
          points: [
            "Refunds are processed within 7 to 10 business days after we receive the returned product.",
          ],
        },
      ],
    },
    {
      slug: "shipping",
      label: "Shipping Policy",
      href: "/policies/shipping",
      summary:
        "Processing and delivery timelines, shipping charges, and tracking.",
      sections: [
        {
          heading: "Processing",
          points: [
            "Orders are usually processed within 1 to 3 business days.",
          ],
        },
        {
          heading: "Delivery",
          points: [
            "Domestic delivery usually takes 1 to 3 business days, depending on your location.",
          ],
        },
        {
          heading: "Charges",
          points: [
            "Shipping charges vary by destination. The exact charge is shown at checkout.",
          ],
        },
        {
          heading: "Tracking",
          points: [
            "After dispatch, you receive a confirmation email with tracking details.",
          ],
        },
        {
          heading: "Delivery issues",
          points: [
            "For delivery problems, contact the support email below. We will resolve them promptly.",
          ],
        },
      ],
    },
    {
      slug: "privacy",
      label: "Privacy Policy",
      href: "/policies/privacy",
      summary:
        "What personal information we collect, how we use it, and how we protect it.",
      sections: [
        {
          heading: "Information we collect",
          points: [
            "Name, email address, phone number and shipping address.",
            "We collect these when you register, place an order or subscribe to our newsletter.",
          ],
        },
        {
          heading: "How we use it",
          points: [
            "To process transactions and deliver your orders.",
            "To send periodic emails and to improve customer service.",
          ],
        },
        {
          heading: "Sharing",
          points: [
            "We do not sell, trade or transfer your personal information to outside parties, except as required by law.",
          ],
        },
        {
          heading: "Security",
          points: [
            "We use security measures to protect your information.",
            "Access is limited to employees who need it for their work.",
          ],
        },
        {
          heading: "Cookies",
          points: [
            "The site may use cookies. You can disable them in your browser settings, but some features may stop working.",
          ],
        },
        {
          heading: "Changes",
          points: [
            "We may update this policy. Updates are shown by a changed date on this page.",
          ],
        },
      ],
    },
  ] satisfies PolicyLink[],
  social: [
    { label: "Instagram", handle: "@uturn4nature", href: "https://www.instagram.com/uturn4nature/" },
    { label: "Facebook", handle: "UTurn4Nature", href: "https://www.facebook.com/UTurn4Nature" },
    { label: "YouTube", handle: "@u-turn4nature", href: "https://www.youtube.com/@u-turn4nature" },
    { label: "LinkedIn", handle: "U-Turn4Nature", href: "https://www.linkedin.com/company/u-turn4nature/" },
    { label: "Telegram", handle: "uturn4nature", href: "https://t.me/uturn4nature" },
    { label: "X", handle: "@UTurn4nature", href: "https://x.com/UTurn4nature" },
  ] satisfies SocialLinkPlaceholder[],
  paymentPlaceholders: [
    "UPI",
    "Cards",
    "NetBanking",
    "Razorpay",
  ] as const,
  commerce: {
    currencyCode: "INR" as const,
    currencyPrefix: "Rs",
    locale: "en-IN" as const,
    /**
     * TODO: Set the confirmed INR free-shipping threshold (e.g. 999) when shipping
     * rules are finalized. When null, shipping rates are calculated at checkout
     * without displaying an unverified threshold promise.
     */
    freeShippingThresholdInr: null as number | null,
    /** Extra charge added to every Cash on Delivery order (Rs). Not part of the Green Member minimum. */
    codFeeInr: 56,
    /**
     * Green Member plan (must match the uturn-green-member plugin v0.4):
     * opt in by adding the ₹99 membership product; the ₹99 comes back as credit
     * on the next 4 orders; monthly basket minimum at member prices.
     */
    greenMember: {
      feeInr: 99,
      membershipSku: "SKU-0352",
      creditScheduleInr: [25, 25, 25, 24] as readonly number[],
      basketMinInr: 1400,
    },
    checkoutNote:
      "Taxes (GST), shipping rates, Razorpay payments, and order invoices are securely handled at checkout.",
  },
  copy: {
    heroEyebrow: "Homemade by village SHG women",
    heroTitle: "Simply homemade. Honestly good.",
    heroSubtitle:
      "Chakki atta, cold-pressed oils, A2 ghee, dals, spices and pickles, made in small batches by rural women entrepreneurs and delivered to your kitchen.",
    heroPrimaryCta: "Shop Now",
    heroSecondaryCta: "Become a Green Member",
    heroBadge: "No preservatives, no artificial flavour",
    heroImageAlt:
      "U-Turn4Nature pantry placeholder artwork with cream and forest-green botanical leaves",
    heroImageTodo:
      "TODO: Replace placeholder with studio hero photography of U-Turn4Nature staples.",
    bestsellersEyebrow: "Fresh from our pantry",
    bestsellersTitle: "Kitchen Bestsellers",
    categoriesEyebrow: "Browse by Staple",
    categoriesTitle: "Pantry Categories",
    storyEyebrow: "Farm to home",
    storyTitle: "From mindful harvests to everyday Indian kitchens",
    storyImageAlt:
      "Farm to home placeholder illustration for U-Turn4Nature story section",
    storyImageTodo:
      "TODO: Replace with original farm & mill photography from U-Turn4Nature.",
    reviewsEyebrow: "Customer Voices",
    reviewsTitle: "Notes from home kitchens",
    reviewsTodoCards: [
      {
        title: "Customer Review Placeholder #1",
        body: "TODO: Add verified customer review, city, and product purchased once collected.",
      },
      {
        title: "Customer Review Placeholder #2",
        body: "TODO: Add verified customer review, city, and product purchased once collected.",
      },
      {
        title: "Customer Review Placeholder #3",
        body: "TODO: Add verified customer review, city, and product purchased once collected.",
      },
    ],
    newsletterEyebrow: "Harvest Notes",
    newsletterTitle: "Seasonal pantry updates, never spam",
    newsletterSubtitle:
      "Get launch updates, new homemade products and Green Member offers.",
    newsletterCta: "Notify Me",
    emptyCatalogTitle: "Our pantry shelves are being stocked",
    emptyCatalogMessage:
      "New pantry staples are being prepared and will appear here shortly.",
    apiUnavailableTitle: "Unable to load our pantry catalog right now",
    apiUnavailableMessage:
      "Please refresh in a moment or reach out to our customer care team if the issue continues.",
    /**
     * TODO placeholders for brand content not yet provided.
     * Replace these when real sourcing photos, harvest notes, and lab reports are supplied.
     */
    todos: {
      storySection:
        "U-Turn4Nature is a homemade, natural food and grocery platform that sells products made by rural Self-Help Group (SHG) women. We train these women in production, quality control and market linkage so their products can compete in domestic and international markets.",
      qualitySection:
        "Our commitment is people, planet and palate: livelihoods for rural women, traditional natural processing, and homemade taste with no added preservatives or artificial flavour.",
    },
  },
} as const;
