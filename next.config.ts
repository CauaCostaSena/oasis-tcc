import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Esconde o botão "N" do Next no canto da tela (só aparece no `npm run dev`).
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  images: { remotePatterns: [{ protocol: "https", hostname: "avatars.githubusercontent.com" }] },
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
