import { v2 as cloudinary } from "cloudinary";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { albums, type Album } from "../photography";
import { cloudName, getGalleryPhotos } from "./gallery";

type FolderPage = { folders: { name: string; path?: string }[]; next_cursor?: string };

async function listFolders(cloud: string) {
  // The v2 SDK accepts options first, despite the callback-first declaration.
  const rootFolders = cloudinary.api.root_folders as unknown as (options: {
    cloud_name: string; timeout: number; max_results: number; next_cursor?: string;
  }) => Promise<FolderPage>;
  const folders = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await rootFolders({
      cloud_name: cloud, timeout: 8000, max_results: 500, next_cursor: cursor,
    });
    for (const { name, path } of page.folders) {
      if (name && (!path || path === name) && !name.includes("/")) folders.add(name);
    }
    cursor = page.next_cursor;
  } while (cursor);
  return [...folders].sort();
}

function albumFromFolder(folder: string) {
  const match = folder.match(/^(.+?)(?<!\d)(\d{4})$/u);
  if (!match) return;
  const title = match[1]
    .replace(/[_-]+/g, " ")
    .replace(/(\p{Ll})(\p{Lu}\p{Ll})/gu, "$1 $2")
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, "$1 $2")
    .replace(/\s+/g, " ").trim();
  if (!/[\p{L}\p{N}]/u.test(title)) return;
  const base = title.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  return { slug: `${base}-${match[2]}`, album: { folder, title, year: Number(match[2]) } };
}

const configured = new Map<string, Album>(Object.entries(albums));
const existingFolders = new Set(Object.values(albums).map(({ folder }) => folder.toLowerCase()));

// Bound concurrent Admin API requests when a new set of albums is published.
export async function mapAlbums<T>(catalog: Map<string, Album>, load: (slug: string, album: Album) => Promise<T>) {
  const entries = [...catalog];
  const results: T[] = [];
  let incomplete = false;
  for (let start = 0; start < entries.length; start += 4) {
    const batch = await Promise.allSettled(entries.slice(start, start + 4).map(([slug, album]) => load(slug, album)));
    for (const result of batch) {
      if (result.status === "fulfilled") results.push(result.value);
      else incomplete = true;
    }
  }
  return { results, incomplete };
}

async function discoverAlbums(cloud: string) {
  const candidates = new Map<string, Album>();
  for (const folder of await listFolders(cloud)) {
    if (existingFolders.has(folder.toLowerCase())) continue;
    const entry = albumFromFolder(folder);
    if (!entry) continue;
    let slug = entry.slug;
    for (let suffix = 2; candidates.has(slug) || configured.has(slug); suffix++) {
      slug = `${entry.slug}-${suffix}`;
    }
    candidates.set(slug, entry.album);
  }

  // Keep empty and restricted folders out of every public route, including Gear.
  const { results, incomplete } = await mapAlbums(candidates, async (slug, album) => {
    const photos = await getGalleryPhotos(album);
    return photos.length ? { slug, album } : null;
  });
  return { published: results.filter((entry) => entry !== null), incomplete };
}

const refreshSeconds = 60;

export const getAlbums = cache(async () => {
  const catalog = new Map(configured);
  try {
    // Pages and API handlers can have separate caches. A shared time window
    // prevents a stale API response when a visitor opens a newly listed album.
    const windowId = Math.floor(Date.now() / (refreshSeconds * 1000));
    const readCatalog = unstable_cache(
      discoverAlbums, ["cloudinary-published-folders", String(windowId)], { revalidate: refreshSeconds },
    );
    const { published, incomplete } = await readCatalog(cloudName());
    for (const { slug, album } of published) catalog.set(slug, album);
    return { catalog, incomplete };
  } catch {
    // Keep the original album links usable during a Cloudinary outage.
    return { catalog, incomplete: true };
  }
});

export async function getAlbum(slug: string) {
  return configured.get(slug) ?? (await getAlbums()).catalog.get(slug);
}
