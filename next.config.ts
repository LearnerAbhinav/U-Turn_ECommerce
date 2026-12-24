import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Keep optimized product photos for 30 days, so they stay fast and still show if WordPress is slow or down.
    minimumCacheTTL: 2592000,
    dangerouslyAllowSVG: true,
    // SVGs from the image proxy can never run scripts on this site.
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    dangerouslyAllowLocalIP: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "uturn4nature.com",
      },
      {
        protocol: "https",
        hostname: "www.uturn4nature.com",
      },
      {
        protocol: "https",
        hostname: "*.uturn4nature.com",
      },
      { protocol: "https", hostname: "cdn2.clevup.in" },
      { protocol: "https", hostname: "image.cdn.shpy.in" },
      { protocol: "https", hostname: "img.clevup.in" },
    ],
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Nobody can show this site inside a frame (stops click-jacking).
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self)" },
          // Browsers must always use HTTPS for this site (ignored on localhost).
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
