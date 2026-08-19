import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  // Pin Turbopack's project root to this directory. Without this, Next.js
  // walks up looking for lockfiles and can pick the stray package-lock.json
  // in the home directory, causing module resolution failures in dev
  // (e.g. "Cannot find module '@vercel/analytics/next'").
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
