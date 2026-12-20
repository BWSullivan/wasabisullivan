"use client";

import OpenSeadragon from "openseadragon";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cloudinaryTransform, photoPreview, type AlbumPhoto, type Photo } from "../photography";
import PhotoSettings from "./photo-settings";
import { readRegion, viewLink, visibleRegion, type ImageRegion } from "./shared-view";
import styles from "./gallery.module.css";

const tileSize = 512;

function photoTiles(photo: Photo) {
  const maxLevel = Math.ceil(Math.log2(Math.max(photo.width, photo.height)));
  return {
    width: photo.width,
    height: photo.height,
    tileSize,
    minLevel: Math.min(maxLevel, Math.log2(tileSize)),
    maxLevel,
    getTileUrl(level: number, column: number, row: number) {
      // Crop from the original at every level. At 1:1 the crop is never resized.
      const step = 2 ** (maxLevel - level);
      const x = column * tileSize * step;
      const y = row * tileSize * step;
      const width = Math.min(tileSize * step, photo.width - x);
      const height = Math.min(tileSize * step, photo.height - y);
      const crop = `c_crop,x_${x},y_${y},w_${width},h_${height}`;
      const resize = step === 1 ? "" : `/c_scale,w_${Math.ceil(width / step)},h_${Math.ceil(height / step)}`;
      return cloudinaryTransform(photo.original, `${crop}${resize}/f_auto,q_auto:best`);
    },
  };
}

function ZoomablePhoto({ photo, sharedView }: { photo: AlbumPhoto; sharedView?: string }) {
  const container = useRef<HTMLDivElement>(null);
  const viewer = useRef<OpenSeadragon.Viewer | null>(null);
  const sharedRegion = useRef<ImageRegion | undefined>(undefined);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [manualLink, setManualLink] = useState("");

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  useEffect(() => {
    const element = container.current;
    if (!element) return;

    const instance = OpenSeadragon({
      element,
      tileSources: photoTiles(photo),
      drawer: "canvas",
      crossOriginPolicy: "Anonymous",
      showNavigationControl: false,
      gestureSettingsTouch: { pinchToZoom: true, dblClickToZoom: true },
      maxZoomPixelRatio: 1,
      maxImageCacheCount: 48,
      imageLoaderLimit: 4,
      tileRetryMax: 1,
      tileRetryDelay: 750,
      blendTime: 0,
    });
    sharedRegion.current = readRegion(sharedView);
    const restoreView = () => {
      const region = sharedRegion.current;
      if (!region || !instance.isOpen()) return;
      const viewport = instance.viewport;
      const bounds = viewport.imageToViewportRectangle(
        region.x * photo.width, region.y * photo.height,
        region.width * photo.width, region.height * photo.height,
      );
      viewport.fitBoundsWithConstraints(bounds, true);
      // Letterbox only the shared crop until the visitor starts exploring.
      const start = viewport.pixelFromPoint(bounds.getTopLeft(), true);
      const end = viewport.pixelFromPoint(bounds.getBottomRight(), true);
      const size = viewport.getContainerSize();
      element.style.clipPath = `inset(${start.y}px ${size.x - end.x}px ${size.y - end.y}px ${start.x}px)`;
    };
    instance.addOnceHandler("open", restoreView);
    instance.addHandler("after-resize", restoreView);
    instance.addOnceHandler("tile-loaded", () => setReady(true));
    instance.addHandler("tile-load-failed", ({ maxReached }) => {
      if (maxReached) setError(true);
    });
    viewer.current = instance;

    return () => {
      viewer.current = null;
      instance.destroy();
    };
  }, [photo, sharedView]);

  function explore() {
    sharedRegion.current = undefined;
    if (container.current) container.current.style.clipPath = "";
    setManualLink("");
    setCopied(false);
  }

  function zoom(factor: number) {
    explore();
    viewer.current?.viewport.zoomBy(factor).applyConstraints();
  }

  async function share() {
    const viewport = viewer.current?.viewport;
    if (!viewport) return;
    const region = sharedRegion.current ??
      visibleRegion(viewport.viewportToImageRectangle(viewport.getBounds(true)), photo);
    if (!region) return;
    const url = viewLink(photo, region);
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: photo.alt, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setManualLink(url);
    }
  }

  return (
    <>
      <div className={styles.stage}>
        {!ready && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img className={styles.viewerPreview} src={photoPreview(photo.original, 640)} alt="" />
        )}
        <div
          ref={container}
          className={styles.viewerCanvas}
          role="group"
          aria-label={photo.alt}
          onPointerDownCapture={explore}
          onWheelCapture={explore}
          onKeyDownCapture={explore}
        />
        {error && (
          <p role="status" className={styles.tileError}>
            Some detail couldn’t load. The original file is still available below.
          </p>
        )}
      </div>
      <div className={styles.zoomControls} aria-label="Zoom controls" role="group">
        <button className={styles.control} type="button" aria-label="Zoom out" onClick={() => zoom(0.5)}>−</button>
        <button className={styles.control} type="button" aria-label="Zoom in" onClick={() => zoom(2)}>+</button>
        <button className={styles.control} type="button" onClick={() => {
          explore();
          viewer.current?.viewport.goHome();
        }}>Fit</button>
        <button
          className={styles.control}
          type="button"
          aria-label="View actual pixels"
          onClick={() => {
            explore();
            const viewport = viewer.current?.viewport;
            viewport?.zoomTo(viewport.imageToViewportZoom(1)).applyConstraints();
          }}
        >
          1:1
        </button>
        <button type="button" className={`${styles.control} ${styles.share}`} onClick={share} disabled={!ready}>
          <span aria-live="polite">{copied ? "Link copied" : "Share this view"}</span>
        </button>
        {manualLink && (
          <label className={styles.manualLink}>
            Copy this link
            <input readOnly value={manualLink} onFocus={(event) => event.currentTarget.select()} />
          </label>
        )}
      </div>
    </>
  );
}

export default function PhotoViewer({
  sharedView,
  photos,
  index,
  onNavigate,
  onClose,
}: {
  sharedView?: string;
  photos: AlbumPhoto[];
  index: number;
  onNavigate: (index: number) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const detailsButton = useRef<HTMLButtonElement>(null);
  const detailsId = useId();
  const [showDetails, setShowDetails] = useState(false);
  const photo = photos[index];

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function close() {
    dialog.current?.close();
    onClose();
  }

  function move(offset: number) {
    onNavigate((index + offset + photos.length) % photos.length);
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      data-photo-viewer
      aria-label="Photograph viewer"
      onCancel={(event) => {
        event.preventDefault();
        if (showDetails) {
          setShowDetails(false);
          detailsButton.current?.focus();
          return;
        }
        close();
      }}
    >
      <div className={styles.viewer}>
        <header className={styles.viewerHeader}>
          <p aria-live="polite">
            <strong>{photo.alt}</strong>
            <span>{index + 1} / {photos.length} · {photo.width} × {photo.height}</span>
          </p>
          <button className={styles.control} type="button" onClick={close} autoFocus>Close</button>
        </header>
        <ZoomablePhoto key={photo.original} photo={photo} sharedView={sharedView} />
        <footer className={styles.viewerFooter}>
          {photos.length > 1 && (
            <div className={styles.viewerNavigation}>
              <button className={styles.control} type="button" onClick={() => move(-1)}>Previous</button>
              <button className={styles.control} type="button" onClick={() => move(1)}>Next</button>
            </div>
          )}
          <div className={styles.viewerActions}>
            <button
              ref={detailsButton}
              className={styles.control}
              type="button"
              aria-expanded={showDetails}
              aria-controls={detailsId}
              onClick={() => setShowDetails(!showDetails)}
            >
              Details
            </button>
            <a className={styles.control} href={cloudinaryTransform(photo.original, "fl_attachment,fl_original")}>
              Download original
            </a>
          </div>
          <section
            className={styles.detailsPanel}
            id={detailsId}
            aria-label="Camera settings"
            hidden={!showDetails}
          >
            <h2>Camera settings</h2>
            {showDetails && <PhotoSettings key={photo.original} album={photo.album} photo={photo} />}
          </section>
        </footer>
      </div>
    </dialog>
  );
}
