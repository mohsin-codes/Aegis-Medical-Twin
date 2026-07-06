import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // Bind to all interfaces so Docker port-mapping works
    host: true,
    port: 5173,
    // Forward /api/* → backend to avoid CORS when running in Docker
    proxy: {
      "/events": { target: process.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000", changeOrigin: true },
      "/state":  { target: process.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000", changeOrigin: true },
      "/simulate": { target: process.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000", changeOrigin: true },
      "/logs":   { target: process.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000", changeOrigin: true },
      "/health": { target: process.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000", changeOrigin: true },
      "/ready":  { target: process.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000", changeOrigin: true },
      "/auth":   { target: process.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000", changeOrigin: true },
      "/doctor": { target: process.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000", changeOrigin: true },
    },
  },
});
