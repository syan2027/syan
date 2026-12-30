import {
  defaultOss,
  modelKey,
  ossUrl,
  relativePath,
  repositoryRoot,
} from "./paths.js";

declare const __MODEL_CACHE__: Record<string, string>;
export type Asset = {
  id: string;
  name: string;
  location?: string;
  building_type?: string;
  description: string;
  coordinates: [number, number];
  model_uri: string;
  gallery: string[];
};

export const branch = import.meta.env.VITE_ASSET_BRANCH || "master";
const ossBase = import.meta.env.VITE_OSS_BASE || defaultOss;
const root =
  import.meta.env.DEV && !import.meta.env.VITE_ASSET_BRANCH
    ? "/__catalog/"
    : repositoryRoot(branch);

async function json(path: string, signal: AbortSignal) {
  const resp = await fetch(root + path, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
  });
  if (!resp.ok) throw new Error("数据请求失败（HTTP " + resp.status + "）");
  return resp.json();
}

export async function loadCatalog(signal: AbortSignal) {
  const list: unknown = await json("asset_list.json", signal);
  if (!Array.isArray(list)) throw new Error("资产清单格式有误");
  const results = await Promise.allSettled(
    list.map(async (item) => {
      const asset = await json(relativePath(item.path), signal);
      const coords = asset.coordinates;
      if (
        typeof item.id !== "string" ||
        asset.id !== item.id ||
        !asset.name ||
        typeof asset.name !== "string" ||
        typeof asset.description !== "string" ||
        !Array.isArray(coords) ||
        coords.length !== 2 ||
        !coords.every(Number.isFinite) ||
        Math.abs(coords[0]) > 180 ||
        Math.abs(coords[1]) > 90 ||
        typeof asset.model_uri !== "string"
      ) {
        throw new Error("资产字段有误");
      }
      modelKey(asset.model_uri);
      const gallery: string[] = [];
      if (Array.isArray(asset.gallery)) {
        for (const uri of asset.gallery) {
          try {
            const key = relativePath(uri);
            gallery.push(new URL(key, ossBase.replace(/\/?$/, "/")).href);
          } catch {
            // An invalid photo should not hide the building or its other photos.
          }
        }
      }
      return {
        ...asset,
        location: typeof asset.location === "string" ? asset.location.trim() : undefined,
        building_type: typeof asset.building_type === "string" ? asset.building_type.trim() : undefined,
        gallery,
      } as Asset;
    }),
  );
  const assets = results.flatMap((result) =>
    result.status === "fulfilled" ? [result.value] : [],
  );
  if (list.length && !assets.length) throw new Error("建筑档案暂时无法读取");
  return { assets, skipped: list.length - assets.length };
}

export function modelSource(asset: Asset) {
  if (import.meta.env.DEV) return "/__models/" + modelKey(asset.model_uri);
  const url = ossUrl(ossBase, asset.model_uri);
  const cached = __MODEL_CACHE__[url];
  return cached ? new URL(cached, document.baseURI).href : url;
}

export function coordinateLabel(asset: Asset) {
  const [lng, lat] = asset.coordinates;
  return (
    Math.abs(lat).toFixed(6) +
    "° " +
    (lat < 0 ? "S" : "N") +
    "  /  " +
    Math.abs(lng).toFixed(6) +
    "° " +
    (lng < 0 ? "W" : "E")
  );
}
