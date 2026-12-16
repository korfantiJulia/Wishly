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
      // Unsplash sizes images with query params (?w=800), so `search` is
      // omitted (= any query). new URL("…/**") would require an empty one.
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      // Google profile pictures (no query string).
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
