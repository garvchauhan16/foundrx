import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development the API runs on :5050. Proxying keeps the browser on one origin,
// so the httpOnly session cookie works without CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5050",
      "/uploads": "http://localhost:5050",
    },
  },
});
