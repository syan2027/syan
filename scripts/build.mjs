// Set the release default here. CI and --branch can select a different data branch.
import { execFileSync } from "node:child_process";
import { build, loadEnv } from "vite";

const config = { ...loadEnv("production", process.cwd(), ""), ...process.env };
const branch =
  process.argv.find((arg) => arg.startsWith("--branch="))?.slice(9) ||
  config.VITE_ASSET_BRANCH ||
  "master";
execFileSync(
  process.execPath,
  ["node_modules/typescript/bin/tsc", "--noEmit"],
  { stdio: "inherit" },
);
process.env.VITE_ASSET_BRANCH = branch;

await build();
console.log("数据分支 " + branch);
