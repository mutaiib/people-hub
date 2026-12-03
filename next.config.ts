import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Stop `next dev` and `next build` from writing into AGENTS.md. We maintain that file by hand.
  agentRules: false,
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
