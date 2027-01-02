import { createElement, useEffect, useRef, useState } from "react";
import { Box, Minus, Plus, RotateCcw, X } from "lucide-react";
import type { ModelViewerElement } from "@google/model-viewer";
import { modelSource, type Asset } from "./catalog";
import { cachedModel } from "./model-cache";

export default function Viewer({
  asset,
  close,
}: {
  asset: Asset;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const model = useRef<ModelViewerElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [progress, setProgress] = useState(0);
  const [downloadPercent, setDownloadPercent] = useState<number>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    const el = model.current!;
    const controller = new AbortController();
    let objectUrl: string | undefined;
    setLoaded(false);
    setError(false);
    setProgress(0);
    setDownloadPercent(undefined);
    function onLoad() {
      setLoaded(true);
    }
    function onError() {
      setError(true);
    }
    function onProgress(e: Event) {
      setProgress(
        Math.round(
          (e as CustomEvent<{ totalProgress: number }>).detail.totalProgress *
            100,
        ),
      );
    }
    el.addEventListener("load", onLoad);
    el.addEventListener("error", onError);
    el.addEventListener("progress", onProgress);
    import("@google/model-viewer")
      .then(async ({ ModelViewerElement }) => {
        if (controller.signal.aborted) return;
        const source = modelSource(asset);
        const blob = await cachedModel(
          asset.id,
          new URL(source, document.baseURI).href,
          controller.signal,
          setDownloadPercent,
        );
        if (controller.signal.aborted) return;
        // Each opening uses a fresh object URL. Release its decoded scene on close.
        ModelViewerElement.modelCacheSize = 0;
        setDownloadPercent(undefined);
        objectUrl = URL.createObjectURL(blob);
        el.src = objectUrl;
      })
      .catch(() => {
        if (!controller.signal.aborted) onError();
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      el.removeEventListener("load", onLoad);
      el.removeEventListener("error", onError);
      el.removeEventListener("progress", onProgress);
    };
  }, [asset, attempt]);
  return (
    <dialog
      className="viewer-dialog"
      ref={dialog}
      onCancel={close}
      aria-labelledby="model-title"
    >
      <div className="viewer-head">
        <div>
          <span className="kicker">
            <Box size={14} /> 三维模型
          </span>
          <h2 id="model-title">{asset.name}</h2>
        </div>
        <button
          className="icon-btn"
          autoFocus
          onClick={close}
          aria-label="关闭模型"
        >
          <X />
        </button>
      </div>
      <div className="viewer-stage">
        {createElement(
          "model-viewer",
          {
            ref: model,
            key: attempt,
            alt: asset.name + "三维模型",
            "camera-controls": true,
            "touch-action": "none",
            "interaction-prompt": "none",
            "shadow-intensity": "0.7",
            "camera-orbit": "25deg 75deg auto",
            "min-camera-orbit": "auto 0deg 5%",
            "max-camera-orbit": "auto 180deg 400%",
          },
          <span
            slot="pan-target"
            className="viewer-pan-target"
            aria-hidden="true"
          />,
        )}
        {(!loaded || error) && (
          <div className="viewer-status" role="status">
            {error ? (
              <>
                模型加载失败{" "}
                <button onClick={() => setAttempt((n) => n + 1)}>
                  重新加载
                </button>
              </>
            ) : downloadPercent !== undefined ? (
              "正在读取模型文件 · " + downloadPercent + "%"
            ) : (
              progress ? "正在加载模型 · " + progress + "%" : "正在加载模型…"
            )}
          </div>
        )}
      </div>
      <div className="viewer-foot">
        <span>
          拖动旋转 · 滚轮或双指捏合缩放
          <br />
          右键拖动、按住 Shift 拖动或双指同向拖动可平移
        </span>
        <div>
          <button
            disabled={!loaded}
            className="icon-btn"
            aria-label="缩小模型"
            onClick={() => model.current?.zoom(-1)}
          >
            <Minus size={17} />
          </button>
          <button
            disabled={!loaded}
            className="icon-btn"
            aria-label="放大模型"
            onClick={() => model.current?.zoom(1)}
          >
            <Plus size={17} />
          </button>
          <button
            disabled={!loaded}
            className="icon-btn"
            aria-label="重置模型视角"
            onClick={() => {
              if (model.current) {
                model.current.cameraOrbit = "25deg 75deg auto";
                model.current.cameraTarget = "auto auto auto";
                model.current.fieldOfView = "auto";
              }
            }}
          >
            <RotateCcw size={16} />
          </button>
        </div>
      </div>
    </dialog>
  );
}
