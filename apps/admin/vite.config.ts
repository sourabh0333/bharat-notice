// Admin dashboard (Phase 2; docs/FOUNDER_DECISIONS.md §4.2). Local only: the
// dev server listens on 127.0.0.1 and passes /v1/admin to the local admin API,
// presenting the API's own host name (the API answers only that host, S7).
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const API_PORT = Number(process.env["BN_ADMIN_PORT"] ?? 8787);

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5174,
    strictPort: true,
    proxy: {
      "/v1/admin": { target: `http://localhost:${API_PORT}`, changeOrigin: true },
    },
  },
  build: { outDir: "dist", emptyOutDir: true },
});
