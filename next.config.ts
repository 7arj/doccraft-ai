import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow browser subagent and dev tools access
  allowedDevOrigins: ["127.0.0.1", "localhost"],

  // Turbopack config (Next.js 16 default)
  turbopack: {
    // Handle pdfjs-dist canvas dependency gracefully in Turbopack
    resolveAlias: {
      canvas: "@/lib/stubs/canvas",
    },
  },

  // Allow server-side imports for heavy libs without bundling them on client
  serverExternalPackages: ["@google/generative-ai"],

  // Allow Next.js Image component to load from external sources if needed
  images: {
    remotePatterns: [],
    unoptimized: true,
  },
};

export default nextConfig;
