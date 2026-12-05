import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable Turbopack (default in Next.js 16)
  turbopack: {},

  images: {
    // Allow Directus-served assets
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "8055",
        pathname: "/assets/**",
      },
      {
        // Replace with your Render deployment URL
        protocol: "https",
        hostname: "*.onrender.com",
        pathname: "/assets/**",
      },
      // Cloudflare R2 public bucket (if you set up a custom domain)
      {
        protocol: "https",
        hostname: "*.r2.dev",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
