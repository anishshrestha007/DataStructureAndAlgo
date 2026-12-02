import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Relative paths, so the built app also works from a sub-folder
  // (e.g. the repo's playground at /projects/cv-creator/dist/).
  base: "./",
  server: { port: 3000, open: true },
  // The main bundle is mostly MUI (~170 kB gzipped). The PDF and Word libraries are
  // split into their own files and only load when someone downloads.
  build: { chunkSizeWarningLimit: 600 },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/setupTests.js",
  },
});
