export const defaultOss = "https://syan-model.oss-cn-beijing.aliyuncs.com/";

export function relativePath(value) {
  if (
    typeof value !== "string" ||
    !value ||
    value.startsWith("/") ||
    /[\\:?#%]/.test(value) ||
    value.split("/").some((part) => !part || part === "." || part === "..")
  ) {
    throw new Error("资源路径无效");
  }
  return value.split("/").map(encodeURIComponent).join("/");
}

export function buildingPath(id) {
  return "buildings/" + encodeURIComponent(id) + "/";
}

export function photoPreview(src, longEdge) {
  return src.startsWith(defaultOss)
    ? src + "?x-oss-process=image/auto-orient,1/resize,l_" + longEdge
    : src;
}

export function modelKey(uri) {
  return relativePath(uri.replace(/^\/?syan_model\//, "").replace(/^\//, ""));
}

export function ossUrl(base, uri) {
  return new URL(modelKey(uri), base.replace(/\/?$/, "/")).href;
}
