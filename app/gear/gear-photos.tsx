"use client";

import { useEffect, useState } from "react";
import { PhotoCollection } from "../gallery/photo-grid";
import styles from "../gallery/gallery.module.css";
import type { AlbumPhoto } from "../photography";

type GearBatch = {
  matches: AlbumPhoto[];
  partial: boolean;
  next: { album: string; offset: number } | null;
};

export default function GearPhotos({ slug }: { slug: string }) {
  const [photos, setPhotos] = useState<AlbumPhoto[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "partial">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function loadMatches() {
      const matches = new Map<string, AlbumPhoto>();
      const endpoint = `/api/gear/${encodeURIComponent(slug)}`;
      let url = endpoint;
      let partial = false;
      try {
        while (!controller.signal.aborted) {
          const response = await fetch(url, { signal: controller.signal });
          if (!response.ok) throw new Error("Unable to load photo settings");
          const batch: GearBatch = await response.json();
          if (controller.signal.aborted) return;
          partial ||= batch.partial;
          if (batch.matches.length) {
            for (const photo of batch.matches) matches.set(photo.original, photo);
            setPhotos([...matches.values()]);
          }
          if (!batch.next) break;
          const { album, offset } = batch.next;
          url = `${endpoint}?${new URLSearchParams({ album, offset: String(offset) })}`;
        }
        if (!controller.signal.aborted) setStatus(partial ? "partial" : "ready");
      } catch {
        if (!controller.signal.aborted) setStatus("partial");
      }
    }
    void loadMatches();
    return () => controller.abort();
  }, [slug, attempt]);

  return (
    <>
      {photos.length > 0 && <PhotoCollection photos={photos} />}
      <div className={styles.status} role="status">
        {status === "loading" && "Looking through photo settings…"}
        {status === "ready" && !photos.length && "No published photos list this equipment yet."}
        {status === "partial" && (
          <>
            Some photo settings couldn’t be checked.
            <button className={styles.control} type="button" onClick={() => {
              setStatus("loading");
              setPhotos([]);
              setAttempt(attempt + 1);
            }}>Try again</button>
          </>
        )}
      </div>
    </>
  );
}
