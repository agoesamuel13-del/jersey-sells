import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Allow local uploads and external Supabase/CDN images with fast optimization
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
      },
    ],
  },
};

export default nextConfig;
