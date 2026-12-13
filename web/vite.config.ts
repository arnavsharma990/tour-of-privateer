import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { tourContentPlugin } from "./src/content/vitePlugin.ts";

export default defineConfig({
  base: process.env.TOUR_BASE ?? "/",
  plugins: [
    react(),
    tourContentPlugin({
      contentDir: process.env.TOUR_CONTENT_DIR ? path.resolve(process.env.TOUR_CONTENT_DIR) : undefined,
    }),
  ],
  build: {
    outDir: "dist",
    sourcemap: true,
  },
});
