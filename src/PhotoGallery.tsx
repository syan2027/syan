import { useLayoutEffect, useRef, useState } from "react";
import { defaultOss } from "./paths.js";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

type GalleryProps = { photos: string[]; name: string };

function Photo({ src, alt, thumbnail = false }: { src: string; alt: string; thumbnail?: boolean }) {
  const preview = thumbnail && src.startsWith(defaultOss)
    ? src + "?x-oss-process=image/auto-orient,1/resize,l_480"
    : src;
  const [failed, setFailed] = useState(false);
  return failed ? (
    <span className="photo-error">照片暂时无法加载</span>
  ) : (
    <img
      src={preview}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={({ currentTarget }) => {
        if (currentTarget.src !== src) currentTarget.src = src;
        else setFailed(true);
      }}
    />
  );
}

function PhotoViewer({
  photos,
  name,
  initialIndex,
  onClose,
}: GalleryProps & { initialIndex: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(initialIndex);

  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    track.current!.scrollLeft = initialIndex * track.current!.clientWidth;
    return () => modal.close();
  }, [initialIndex]);

  function step(delta: number) {
    const strip = track.current!;
    strip.scrollLeft += delta * strip.clientWidth;
  }

  return (
    <dialog
      ref={dialog}
      className="photo-viewer"
      aria-label={name + "实景照片"}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialog.current) dialog.current.close();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          step(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div className="photo-toolbar">
        <strong>{name}</strong>
        <span aria-live="polite">
          {index + 1} / {photos.length}
        </span>
        <button
          type="button"
          className="icon-btn"
          aria-label="关闭大图"
          autoFocus
          onClick={() => dialog.current!.close()}
        >
          <X size={20} />
        </button>
      </div>
      <div className="photo-stage">
        <div
          className="photo-track"
          ref={track}
          onScroll={(event) => {
            const strip = event.currentTarget;
            setIndex(Math.round(strip.scrollLeft / strip.clientWidth));
          }}
        >
          {photos.map((src, i) => (
            <div
              className="photo-slide"
              key={src + i}
              aria-hidden={i !== index}
            >
              <Photo src={src} alt={name + "实景照片 " + (i + 1)} />
            </div>
          ))}
        </div>
        {photos.length > 1 && (
          <>
            <button
              type="button"
              className="photo-arrow previous"
              aria-label="上一张照片"
              disabled={index === 0}
              onClick={() => step(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              type="button"
              className="photo-arrow next"
              aria-label="下一张照片"
              disabled={index === photos.length - 1}
              onClick={() => step(1)}
            >
              <ChevronRight />
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}

export default function PhotoGallery({ photos, name }: GalleryProps) {
  const [opened, setOpened] = useState<number | null>(null);
  return (
    <section className="photo-gallery" aria-label="建筑实景照片">
      <h4>实景照片</h4>
      <div className="photo-grid">
        {photos.map((src, i) => (
          <button
            type="button"
            key={src + i}
            aria-label={"放大第 " + (i + 1) + " 张照片"}
            aria-haspopup="dialog"
            onClick={() => setOpened(i)}
          >
            <Photo thumbnail src={src} alt={name + "实景照片 " + (i + 1)} />
          </button>
        ))}
      </div>
      {opened !== null && (
        <PhotoViewer
          photos={photos}
          name={name}
          initialIndex={opened}
          onClose={() => setOpened(null)}
        />
      )}
    </section>
  );
}
