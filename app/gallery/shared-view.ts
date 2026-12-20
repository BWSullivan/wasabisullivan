import type { AlbumPhoto } from "../photography";

// Fractions of the original image stay independent of screen size and pixel density.
export type ImageRegion = { x: number; y: number; width: number; height: number };

export function visibleRegion(bounds: ImageRegion, photo: AlbumPhoto): ImageRegion | undefined {
  const x = Math.max(0, bounds.x / photo.width);
  const y = Math.max(0, bounds.y / photo.height);
  const right = Math.min(1, (bounds.x + bounds.width) / photo.width);
  const bottom = Math.min(1, (bounds.y + bounds.height) / photo.height);
  if (right <= x || bottom <= y) return;
  return { x, y, width: right - x, height: bottom - y };
}

export function readRegion(value?: string): ImageRegion | undefined {
  if (!value || value.length > 80 || !/^\d+(?:\.\d+)?(?:,\d+(?:\.\d+)?){3}$/.test(value)) return;
  const [x, y, width, height] = value.split(",").map(Number);
  if (width < 0.00001 || height < 0.00001 || x + width > 1.000001 || y + height > 1.000001) return;
  return { x, y, width, height };
}

export function viewLink(photo: AlbumPhoto, region: ImageRegion) {
  const url = new URL(`/gallery/${encodeURIComponent(photo.album)}`, window.location.origin);
  url.searchParams.set("photo", photo.assetId || photo.src);
  const { x, y, width, height } = region;
  url.searchParams.set("view", [x, y, width, height].map((n) => n.toFixed(7)).join(","));
  return url.href;
}
