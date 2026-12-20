import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "../../components/navbar";
import styles from "../../gallery/gallery.module.css";
import { getEquipment } from "../equipment";
import GearPhotos from "../gear-photos";

type GearProps = { params: Promise<{ item: string }> };

export async function generateMetadata({ params }: GearProps): Promise<Metadata> {
  const item = getEquipment((await params).item);
  if (!item) notFound();
  return { title: `Shot with ${item.name} — Brandon Sullivan` };
}

export default async function GearGallery({ params }: GearProps) {
  const { item: slug } = await params;
  const item = getEquipment(slug);
  if (!item) notFound();
  return (
    <>
      <Navbar current="/gear" />
      <main className={styles.page}>
        <header className={`${styles.heading} enter`}>
          <Link href="/gear#current-kit" className={styles.back}>My camera story</Link>
          <h1><span>Shot with</span> {item.name}</h1>
        </header>
        <GearPhotos key={slug} slug={slug} />
      </main>
    </>
  );
}
