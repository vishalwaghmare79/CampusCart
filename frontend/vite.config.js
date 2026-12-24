import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      // Libraries change rarely, so browsers can keep them when only the app changes.
      output: { manualChunks: { react: ["react", "react-dom/client", "react-router-dom"] } },
    },
  },
});
