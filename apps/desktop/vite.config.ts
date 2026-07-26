import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // モバイル版(5173)と同時に起動できるようポートを分ける
  server: { port: 5174 },
});
