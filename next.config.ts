import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Don't advertise the framework/version in every response.
  poweredByHeader: false,
  // Static HTML export for Cloudflare Workers static assets (see wrangler.jsonc).
  // No Node server: ISR, next.config headers(), proxy and server actions are
  // unavailable. Security headers live in public/_headers instead.
  output: "export",
  images: {
    // Every photo (not the logo/favicon) is hosted on Cloudinary and
    // delivered through this custom loader instead of Next's own Image
    // Optimization API. See src/lib/cloudinary-loader.ts.
    loader: "custom",
    loaderFile: "./src/lib/cloudinary-loader.ts",
  },
};

export default nextConfig;
