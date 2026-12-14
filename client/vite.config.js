import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // Forward /api requests to our Express server while developing
    proxy: { "/api": "http://localhost:3000" },
  },
});