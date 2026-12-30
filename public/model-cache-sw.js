const cacheName = "syan-glb-v1:" + self.registration.scope;
const day = 24 * 60 * 60 * 1000;

self.addEventListener("install", (event) =>
  event.waitUntil(self.skipWaiting()),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (
    request.method !== "GET" ||
    request.headers.has("range") ||
    request.cache === "no-store" ||
    !new URL(request.url).pathname.toLowerCase().endsWith(".glb")
  )
    return;
  event.respondWith(loadModel(event));
});

function isFresh(response) {
  const storedAt = Number(response.headers.get("x-syan-stored-at"));
  const maxAge = /(?:^|,)\s*max-age=(\d+)/i.exec(
    response.headers.get("cache-control") || "",
  );
  const lifetime = maxAge ? Math.min(Number(maxAge[1]) * 1000, day) : day;
  return Date.now() - storedAt < lifetime;
}

async function storeModel(cache, request, response) {
  // Validate the binary header and declared size before saving. A truncated
  // download or an HTML error page must never replace a usable model.
  const file = await response.blob();
  if (file.size < 12) return;
  const header = new DataView(await file.slice(0, 12).arrayBuffer());
  if (
    header.getUint32(0) !== 0x676c5446 ||
    header.getUint32(4, true) !== 2 ||
    header.getUint32(8, true) !== file.size
  )
    return;

  const headers = new Headers(response.headers);
  headers.set("x-syan-stored-at", String(Date.now()));
  headers.delete("content-encoding");
  headers.set("content-length", String(file.size));
  await cache.put(request, new Response(file, { headers }));
}

async function loadModel(event) {
  const request = event.request;
  let cache, cached;
  try {
    cache = await caches.open(cacheName);
    cached = await cache.match(request);
  } catch {
    return fetch(request);
  }
  if (
    cached &&
    isFresh(cached) &&
    !["reload", "no-cache"].includes(request.cache)
  ) {
    return cached;
  }

  let response;
  try {
    response = cached
      ? await fetch(request, { cache: "no-cache" })
      : await fetch(request);
  } catch (error) {
    if (cached) return cached;
    throw error;
  }
  if (cached && response.status >= 500) return cached;
  if (
    response.status === 404 ||
    response.status === 410 ||
    /\b(no-store|no-cache)\b/i.test(response.headers.get("cache-control") || "")
  ) {
    if (cached) event.waitUntil(cache.delete(request).catch(() => {}));
  } else if (response.status === 200) {
    // Keep the original stream available for viewer progress and rendering,
    // even when storage is full or private browsing rejects the cache write.
    event.waitUntil(
      storeModel(cache, request, response.clone()).catch(() => {}),
    );
  }
  return response;
}
