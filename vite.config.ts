import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { defaultOss } from "./src/paths.js";

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  const oss = new URL(env.VITE_OSS_BASE || defaultOss);
  return {
    base: "./",
    plugins: [react()],
    server: {
      proxy: {
        "/__models/": {
          target: oss.origin,
          changeOrigin: true,
          rewrite: (path) =>
            oss.pathname.replace(/\/$/, "") + path.slice("/__models".length),
        },
      },
    },
  };
});
