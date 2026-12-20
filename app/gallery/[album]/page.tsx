import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "../../components/navbar";
import { getAlbum } from "../../api/albums";
import PhotoGrid from "../photo-grid";
import styles from "../gallery.module.css";

type AlbumPageProps = {
  params: Promise<{ album: string }>;
  searchParams: Promise<{ photo?: string | string[]; view?: string | string[] }>;
};

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: AlbumPageProps): Promise<Metadata> {
  const album = await getAlbum((await params).album);
  if (!album) notFound();
  return { title: `${album.title} ${album.year} — Brandon Sullivan` };
}

export default async function AlbumPage({ params, searchParams }: AlbumPageProps) {
  const { album: slug } = await params;
  const album = await getAlbum(slug);
  if (!album) notFound();
  const { photo, view } = await searchParams;
  const photoId = typeof photo === "string" ? photo : undefined;

  return (
    <>
      <Navbar />
      <main className={styles.page}>
        <header className={`${styles.heading} enter`}>
          <Link className={styles.back} href="/gallery">All photography</Link>
          <h1>{album.title} <span>{album.year}</span></h1>
          {album.description && <p>{album.description}</p>}
        </header>
        <PhotoGrid
          key={JSON.stringify([slug, photoId, view])}
          album={slug}
          sharedPhoto={photoId}
          sharedView={typeof view === "string" ? view : undefined}
        />
      </main>
    </>
  );
}
