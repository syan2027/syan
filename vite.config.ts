import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { catalogPages } from "./scripts/catalog-pages.tsx";
import { defaultOss } from "./src/paths.js";

const localServer = { port: 5173, strictPort: true };

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  const oss = new URL(env.VITE_OSS_BASE || defaultOss);
  return {
    base: "./",
    plugins: [
      react(),
      catalogPages(oss.href),
      {
        name: "fixed-local-port",
        apply: "serve",
        // Apply after CLI options so every local session uses the same cache origin.
        config: () => ({ server: localServer, preview: localServer }),
      },
    ],
    server: {
      host: "127.0.0.1",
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
