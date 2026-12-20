import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import japanCityscape from "../../public/photography/japan-cityscape.webp";
import Navbar from "../components/navbar";
import { equipment, type GearSlug } from "./equipment";
import styles from "./gear.module.css";

export const metadata: Metadata = {
  title: "My Camera Story — Brandon Sullivan",
  description: "My photography gear from the Nikon D3200 I started with in 2013 to my Sony A7R VI and full-spectrum Nikon kit today.",
};

const cameras: { year: number; item: GearSlug; note?: string }[] = [
  { year: 2013, item: "nikon-d3200" },
  { year: 2022, item: "sony-a7r-iii", note: "My move from Nikon to Sony." },
  { year: 2023, item: "sony-a7r-v" },
  { year: 2024, item: "fuji-x100vi", note: "My time with Fujifilm. I’ve since moved on from this camera." },
  { year: 2026, item: "sony-a7r-vi" },
];

const lenses: { items: GearSlug[]; note: string; gallery?: string }[] = [
  {
    items: ["nikon-18-55", "nikon-70-200"],
    note: "The two kit lenses I started with on the D3200.",
  },
  {
    items: ["sony-28-70", "sony-24-105"],
    note: "I quickly returned the 28–70mm kit zoom and went with the 24–105mm F4.",
  },
  {
    items: ["sony-35-gm"],
    note: "My first proper lens, and one I still use every day. Great focal length, sharp as hell, and small in size.",
  },
  {
    items: ["sony-200-600"],
    note: "I picked up this lens to photograph the 2024 solar eclipse, and things like the SpaceX launch.",
    gallery: "/gallery/eclipse",
  },
  {
    items: ["sony-20-g"],
    note: "I added the 20mm for wide shots, and stars.",
  },
];

function GearLink({ item, short = false }: { item: GearSlug; short?: boolean }) {
  const { name } = equipment[item];
  return (
    <Link className={styles.gearLink} href={`/gear/${item}`} aria-label={`Photos taken with ${name}`}>
      {short ? name.replace(/^Sony /, "") : name}
      <span aria-hidden="true">→</span>
    </Link>
  );
}

export default function Gear() {
  return (
    <>
      <Navbar current="/gear" />
      <main className={styles.page}>
        <header className={`${styles.cover} enter`}>
          <div className={styles.coverCopy}>
            <h1>My camera story</h1>
            <p>
              I started in 2013 with a Nikon D3200 and two kit zooms. This is how
              my gear changed as I got into wide shots, long lenses, and full-spectrum photography.
            </p>
            <nav className={styles.jumpLinks} aria-label="On this page">
              <a href="#current-kit">Current kit</a>
              <a href="#camera-timeline">Camera timeline</a>
              <a href="#lenses">Lenses</a>
            </nav>
          </div>
          <figure className={styles.coverPhoto}>
            <Link href="/gallery/japan" aria-label="Explore the Japan 2023 gallery">
              <Image
                src={japanCityscape}
                alt="A view over a Japanese city stretching to the horizon"
                fill
                preload
                sizes="(max-width: 760px) calc(100vw - 3rem), (max-width: 1300px) 48vw, 590px"
              />
            </Link>
            <figcaption>Japan · 2023</figcaption>
          </figure>
        </header>

        <section className={styles.currentKit} id="current-kit" aria-labelledby="kit-title">
          <h2 id="kit-title">What’s in my bag</h2>
          <p className={styles.browseHint}>Choose a camera or lens to see the photos I took with it.</p>
          <div className={styles.kitGrid}>
            <article className={styles.kitCard}>
              <h3><GearLink item="sony-a7r-vi" /></h3>
              <p>I got it in 2026 and still haven’t used it. These are the Sony lenses I’ve kept.</p>
              <ul className={styles.lensList} aria-label="Current Sony lenses">
                <li><GearLink item="sony-35-gm" short /></li>
                <li><GearLink item="sony-20-g" short /></li>
                <li><GearLink item="sony-200-600" short /></li>
              </ul>
            </article>
            <article className={styles.kitCard}>
              <h3><GearLink item="nikon-d3200" /></h3>
              <p>My original camera, still in use after a full-spectrum conversion.</p>
              <ul className={styles.lensList} aria-label="Current Nikon lens">
                <li><GearLink item="kyoei-35" /></li>
              </ul>
            </article>
          </div>
        </section>

        <div className={styles.storyGrid}>
          <section className={styles.storyCard} id="camera-timeline" aria-labelledby="camera-title">
            <h2 id="camera-title">Camera timeline</h2>
            <ol className={styles.timeline} role="list">
              {cameras.map(({ year, item, note }) => (
                <li key={year}>
                  <time dateTime={String(year)}>{year}</time>
                  <div>
                    <h3><GearLink item={item} /></h3>
                    {note && <p>{note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
          <section className={styles.storyCard} id="lenses" aria-labelledby="lens-title">
            <h2 id="lens-title">Lens progression</h2>
            <ol className={styles.lensStory} role="list">
              {lenses.map(({ items, note, gallery }) => (
                <li key={items[0]}>
                  <h3>{items.map((item) => <GearLink key={item} item={item} />)}</h3>
                  <p>{note}</p>
                  {gallery && <Link href={gallery}>See the eclipse photos</Link>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>
    </>
  );
}
