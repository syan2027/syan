import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { defaultOss } from "./src/paths.js";

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  const oss = new URL(env.VITE_OSS_BASE || defaultOss);
  const dataDir = resolve(process.cwd(), "../syan_model");
  return {
    base: "./",
    define: { __MODEL_CACHE__: "{}" },
    plugins: [
      react(),
      {
        name: "workspace-catalog",
        configureServer(server) {
          server.middlewares.use("/__catalog", async (req, res) => {
            const path = (req.url || "").split("?")[0];
            if (
              !/^\/(asset_list\.json|assets\/(?:[\w-]+\/)*[\w.-]+\.json)$/.test(
                path,
              )
            ) {
              res.statusCode = 404;
              return res.end();
            }
            try {
              const json = await readFile(resolve(dataDir, "." + path));
              res.setHeader("Content-Type", "application/json; charset=utf-8");
              res.end(json);
            } catch {
              res.statusCode = 404;
              res.end();
            }
          });
        },
      },
    ],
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
