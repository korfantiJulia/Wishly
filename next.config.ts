import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  images: {
    // Only hosts we trust go through the image optimizer.
    // Images pasted by users from arbitrary shops are rendered `unoptimized`.
    remotePatterns: [
      new URL("https://images.unsplash.com/**"),
      // Google profile pictures.
      new URL("https://lh3.googleusercontent.com/**"),
    ],
  },
  partialPrefetching: true,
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
