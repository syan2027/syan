// Keep the old script URL so installed workers can update and retire.
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    await caches.delete("syan-glb-v1:" + self.registration.scope);
    await self.registration.unregister();
  })());
});
