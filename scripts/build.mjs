// Set the release default here. CI and --branch can select a different data branch.
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { build, loadEnv } from "vite";
import {
  defaultOss,
  modelKey,
  ossUrl,
  relativePath,
  repositoryRoot,
} from "../src/paths.js";

const config = { ...loadEnv("production", process.cwd(), ""), ...process.env };
const branch =
  process.argv.find((arg) => arg.startsWith("--branch="))?.slice(9) ||
  config.VITE_ASSET_BRANCH ||
  "master";
const base = config.VITE_OSS_BASE || defaultOss;
const repo = repositoryRoot(branch);
execFileSync(
  process.execPath,
  ["node_modules/typescript/bin/tsc", "--noEmit"],
  { stdio: "inherit" },
);
process.env.VITE_ASSET_BRANCH = branch;

async function remoteJson(path) {
  const resp = await fetch(repo + path, { signal: AbortSignal.timeout(20000) });
  if (!resp.ok) throw new Error(path + " HTTP " + resp.status);
  return resp.json();
}

let list;
let read = remoteJson;
try {
  list = await remoteJson("asset_list.json");
} catch (error) {
  // Only warm the model cache. The production catalog still reads the requested branch.
  console.warn("数据分支 " + branch + " 暂不可读：" + error.message);
  console.warn("前端运行时仍会请求该分支。仅使用同级工作区准备模型缓存。");
  read = async (path) =>
    JSON.parse(
      await readFile(join("../syan_model", decodeURIComponent(path)), "utf8"),
    );
  try {
    list = await read("asset_list.json");
  } catch {
    list = [];
  }
}
const sources = new Map();
for (const item of list) {
  const asset = await read(relativePath(item.path));
  if (asset.model_uri)
    sources.set(
      ossUrl(base, asset.model_uri),
      "models/" + modelKey(asset.model_uri),
    );
}

await build({
  define: { __MODEL_CACHE__: JSON.stringify(Object.fromEntries(sources)) },
});
for (const [url, path] of sources) {
  const resp = await fetch(url, { signal: AbortSignal.timeout(180000) });
  if (!resp.ok) throw new Error(url + " HTTP " + resp.status);
  const file = join("dist", decodeURIComponent(path));
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, new Uint8Array(await resp.arrayBuffer()));
  console.log("已从 OSS 缓存 " + path);
}
console.log("数据分支 " + branch);
