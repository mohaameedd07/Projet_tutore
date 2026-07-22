import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Configuration Vite : serveur de dev sur le port 3000.
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 3000,
  },
  preview: {
    host: true,
    port: 3000,
  },
});
