import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  root: projectRoot,

  plugins: [react()],

  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,

    fs: {
      strict: true,
      allow: [projectRoot],
    },

    proxy: {
      "/api": {
        target: "http://127.0.0.1:8080",
        changeOrigin: false,
        secure: false,
      },
    },
  },
});