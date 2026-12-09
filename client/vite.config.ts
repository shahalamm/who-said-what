import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const SERVER = process.env.VITE_DEV_SERVER_TARGET ?? "http://localhost:3001";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      "/socket.io": { target: SERVER, ws: true, changeOrigin: true },
      "/healthz": { target: SERVER, changeOrigin: true },
    },
  },
  build: { outDir: "dist", sourcemap: false },
});
