// Start registration while the model viewer is importing. If the browser blocks
// service workers, the viewer can still load the original URL directly.
let registration: Promise<void> | undefined;

export function prepareModelCache(): Promise<void> {
  if (!window.isSecureContext || !("serviceWorker" in navigator)) {
    return Promise.resolve();
  }
  const workers = navigator.serviceWorker;
  const script = new URL(
    import.meta.env.BASE_URL + "model-cache-sw.js",
    document.baseURI,
  );
  if (workers.controller?.scriptURL === script.href) return Promise.resolve();

  return (registration ??= new Promise<void>((resolve) => {
    function finish() {
      clearTimeout(timeout);
      workers.removeEventListener("controllerchange", onController);
      resolve();
    }
    function onController() {
      if (workers.controller?.scriptURL === script.href) finish();
    }
    const timeout = window.setTimeout(finish, 3000);
    workers.addEventListener("controllerchange", onController);
    workers.register(script).then(onController, finish);
  }).finally(() => {
    registration = undefined;
  }));
}
