export const defaultOss = "https://syan-model.oss-cn-beijing.aliyuncs.com/";

export function repositoryRoot(branch) {
  return (
    "https://raw.githubusercontent.com/syan2027/syan_model/refs/heads/" +
    branch.split("/").map(encodeURIComponent).join("/") +
    "/"
  );
}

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

export function modelKey(uri) {
  return relativePath(uri.replace(/^\/?syan_model\//, "").replace(/^\//, ""));
}

export function ossUrl(base, uri) {
  return new URL(modelKey(uri), base.replace(/\/?$/, "/")).href;
}
