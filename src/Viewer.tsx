import { createElement, useEffect, useRef, useState } from "react";
import { Box, Minus, Plus, RotateCcw, X } from "lucide-react";
import type { ModelViewerElement } from "@google/model-viewer";
import { modelSource, type Asset } from "./catalog";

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
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    const el = model.current!;
    let active = true;
    setLoaded(false);
    setError(false);
    setProgress(0);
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
      .then(({ ModelViewerElement }) => {
        if (!active) return;
        const mobile = window.matchMedia("(any-pointer: coarse)").matches;
        if (mobile) ModelViewerElement.modelCacheSize = 0;
        el.src = modelSource(asset, mobile);
      })
      .catch(() => {
        if (active) onError();
      });
    return () => {
      active = false;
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
        {createElement("model-viewer", {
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
        })}
        {(!loaded || error) && (
          <div className="viewer-status" role="status">
            {error ? (
              <>
                模型加载失败{" "}
                <button onClick={() => setAttempt((n) => n + 1)}>
                  重新加载
                </button>
              </>
            ) : (
              "正在加载模型 · " + progress + "%"
            )}
          </div>
        )}
      </div>
      <div className="viewer-foot">
        <span>拖动旋转 · 滚轮或双指缩放</span>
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
