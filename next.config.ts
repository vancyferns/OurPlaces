import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: [
    "**.run.app",
    "*.asia-southeast1.run.app",
    "*.run.app",
    "localhost",
    "127.0.0.1",
  ],
  // Enable Turbopack (default in Next.js 16)
  turbopack: {},

  images: {
    // Allow Directus-served assets and per-user Cloudinary assets
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "8055",
        pathname: "/assets/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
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
