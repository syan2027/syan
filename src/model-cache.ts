type SavedModel = { url: string; blob: Blob };
const storeName = "models";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("syan-models", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readModel(db: IDBDatabase, slot: string): Promise<SavedModel | undefined> {
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName).objectStore(storeName).get(slot);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function saveModel(db: IDBDatabase, slot: string, model: SavedModel): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const store = tx.objectStore(storeName);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    // Reclaim the old device-specific entries once this asset has a lite copy.
    store.delete(slot + "/desktop");
    store.delete(slot + "/mobile");
    store.put(model, slot);
  });
}

type DownloadProgress = (percent: number) => void;

function download(url: string, signal: AbortSignal, progress: DownloadProgress): Promise<Blob> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const request = new XMLHttpRequest();
    request.open("GET", url);
    request.responseType = "blob";
    request.onprogress = event => {
      if (event.lengthComputable && event.total) progress(Math.round(event.loaded * 100 / event.total));
    };
    request.onload = () => {
      if (request.status === 200) resolve(request.response);
      else reject(new Error("模型下载失败（HTTP " + request.status + "）"));
    };
    request.onerror = () => reject(new Error("模型下载失败"));
    request.onabort = () => reject(signal.reason);
    const abort = () => request.abort();
    signal.addEventListener("abort", abort, { once: true });
    request.onloadend = () => signal.removeEventListener("abort", abort);
    request.send();
  });
}

async function loadModel(slot: string, url: string, signal: AbortSignal, progress: DownloadProgress): Promise<Blob> {
  const db = await openDatabase().catch(() => undefined);
  try {
    const saved = db && await readModel(db, slot).catch(() => undefined);
    signal.throwIfAborted();
    if (saved?.url === url && saved.blob instanceof Blob) return saved.blob;

    if (db && !saved) {
      const legacy = await readModel(db, slot + "/mobile").catch(() => undefined);
      signal.throwIfAborted();
      if (legacy?.url === url && legacy.blob instanceof Blob) {
        await saveModel(db, slot, legacy).catch(() => {});
        return legacy.blob;
      }
    }

    const blob = await download(url, signal, progress);
    const header = new DataView(await blob.slice(0, 12).arrayBuffer());
    if (header.byteLength < 12 || header.getUint32(0, true) !== 0x46546c67 ||
        header.getUint32(4, true) !== 2 || header.getUint32(8, true) !== blob.size) {
      throw new Error("GLB 文件不完整或格式无效");
    }
    // Quota or private browsing restrictions must not discard a usable download.
    if (db) await saveModel(db, slot, { url, blob }).catch(() => {});
    return blob;
  } finally {
    db?.close();
  }
}

export function cachedModel(slot: string, url: string, signal: AbortSignal, progress: DownloadProgress): Promise<Blob> {
  const load = () => loadModel(slot, url, signal, progress);
  // Concurrent tabs recheck the stored version after the first download commits.
  if (navigator.locks) return navigator.locks.request("syan-model:" + slot, { signal }, load);
  return load();
}
