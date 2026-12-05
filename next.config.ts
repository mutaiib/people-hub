import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Stop `next dev` and `next build` from writing into AGENTS.md. We maintain that file by hand.
  agentRules: false,
  // No dev badge: the bottom-right is Biscuit's, and the bottom-left the signed-in person row.
  devIndicators: false,
  experimental: {
    agentUpgrade: false,
  },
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
