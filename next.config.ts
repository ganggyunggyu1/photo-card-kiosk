import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  allowedDevOrigins: process.env.DEV_ORIGINS?.split(','),
  devIndicators: false,
  reactStrictMode: false,
};

export default nextConfig;
