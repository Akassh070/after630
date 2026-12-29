import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Runs on a Node server (`next start`): online payment needs API routes.
  // Content pages are still prerendered at build time.
  // Don't advertise the framework/version in every response.
  poweredByHeader: false,
  images: {
    // Every photo (not the logo/favicon) is hosted on Cloudinary and
    // delivered through this custom loader instead of Next's own Image
    // Optimization API. See src/lib/cloudinary-loader.ts.
    loader: "custom",
    loaderFile: "./src/lib/cloudinary-loader.ts",
  },
  headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
        ],
      },
    ];
  },
  redirects() {
    return [
      // Keep in sync with src/app/experiences/page.tsx.
      { source: "/experiences", destination: "/events#past-experiences", permanent: true },
      // The Sainj Valley trip isn't running. Old ads and shared links land on
      // /trips, which says no trip is open. Remove this if it's published again.
      { source: "/trips/15-strangers-and-stories", destination: "/trips", statusCode: 302 },
    ];
  },
};

export default nextConfig;
