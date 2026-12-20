import { NextResponse } from "next/server";
import { getEquipment, matchesGear } from "../../../gear/equipment";
import type { AlbumPhoto } from "../../../photography";
import { getAlbums } from "../../albums";
import { getGalleryPhotos, settingsForPhoto } from "../../gallery";

// Only read EXIF after a visitor selects equipment. Reuse the Details cache
// and limit each request to three small groups of Cloudinary lookups.
const batchSize = 12;
const parallelism = 4;

export async function GET(request: Request, { params }: { params: Promise<{ item: string }> }) {
  const item = getEquipment((await params).item);
  if (!item) return NextResponse.json({ error: "Unknown equipment." }, { status: 404 });

  const { catalog, incomplete } = await getAlbums();
  const slugs = [...catalog.keys()];
  const query = new URL(request.url).searchParams;
  const slug = query.get("album") ?? slugs[0];
  const album = catalog.get(slug);
  const offset = Number(query.get("offset") ?? 0);
  if (!album || !Number.isSafeInteger(offset) || offset < 0 || offset % batchSize !== 0) {
    return NextResponse.json({ error: "Invalid album or position." }, { status: 400 });
  }

  const matches: AlbumPhoto[] = [];
  let partial = incomplete;
  let nextAlbum = slugs[slugs.indexOf(slug) + 1];
  let nextOffset = 0;
  try {
    const photos = await getGalleryPhotos(album);
    const batch = photos.slice(offset, offset + batchSize);
    const field = "camera" in item ? "camera" : "lens";
    for (let i = 0; i < batch.length; i += parallelism) {
      if (request.signal.aborted) return new Response(null, { status: 499 });
      const group = batch.slice(i, i + parallelism);
      const results = await Promise.allSettled(group.map(async (photo) => {
        const overrides = photo.cameraOverrides;
        const settings = overrides?.[field] ? overrides : await settingsForPhoto(photo);
        return matchesGear(item, settings) ? { ...photo, album: slug } : null;
      }));
      for (const result of results) {
        if (result.status === "rejected") partial = true;
        else if (result.value) matches.push(result.value);
      }
    }
    if (offset + batchSize < photos.length) {
      nextAlbum = slug;
      nextOffset = offset + batchSize;
    }
  } catch {
    partial = true;
  }
  return NextResponse.json({
    matches, partial,
    next: nextAlbum ? { album: nextAlbum, offset: nextOffset } : null,
  });
}
