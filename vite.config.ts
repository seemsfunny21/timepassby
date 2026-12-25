import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "/timepassby/",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg"],
      manifest: {
        name: "Time By Pass",
        short_name: "Time By Pass",
        description: "Συνεργατικό High Fantasy RPG",
        lang: "el",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#101216",
        theme_color: "#101216",
        icons: [{ src: "favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,woff2,png,webp}"],
        cleanupOutdatedCaches: true,
        navigateFallback: "index.html"
      },
      devOptions: { enabled: false }
    })
  ]
});