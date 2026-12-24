import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Keep optimized product photos for 30 days, so they stay fast and still show if WordPress is slow or down.
    minimumCacheTTL: 2592000,
    dangerouslyAllowSVG: true,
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
