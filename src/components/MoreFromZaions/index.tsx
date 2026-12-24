import React, { useEffect, useRef, useState } from 'react';
import Link from '@docusaurus/Link';
import { ECOSYSTEM, MAIN_PRODUCTS } from '@site/src/data/ecosystem';
import { Card } from '@site/src/components/Ecosystem/parts';
import { ecosystemWords } from '@site/src/components/Ecosystem/words';
import styles from '@site/src/components/Ecosystem/styles.module.css';

const TURN_MS = 10_000;
const ICONS = { back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', pause: 'M9 5v14M15 5v14', play: 'M8 5l11 7-11 7z' };
const Icon = ({ name }: { readonly name: keyof typeof ICONS }): React.ReactElement => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>;
const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The scroll offset of a slide from the first one; negative in a right-to-left page, as `scrollLeft` is. */
const offsetOf = (track: HTMLElement, index: number): number =>
  (track.children[index] as HTMLElement).offsetLeft - (track.children[0] as HTMLElement).offsetLeft;

/** The slide nearest the start edge. */
function positionOf(track: HTMLElement): number {
  let nearest = 0;
  for (let index = 1; index < track.children.length; index += 1) {
    if (Math.abs(offsetOf(track, index) - track.scrollLeft) < Math.abs(offsetOf(track, nearest) - track.scrollLeft)) nearest = index;
  }
  return nearest;
}

function step(track: HTMLElement | null, by: 1 | -1): void {
  if (!track) return;
  const now = positionOf(track);
  const atEnd = Math.abs(track.scrollLeft) + track.clientWidth >= track.scrollWidth - 4;
  const to = by > 0 && atEnd ? 0 : by < 0 && now === 0 ? track.children.length - 1 : now + by;
  track.scrollTo({ left: offsetOf(track, to), behavior: reducedMotion() ? 'auto' : 'smooth' });
}

/**
 * The "More from Zaions" carousel above the docs footer, on every page. Docusaurus prerenders it, so the links are in
 * the HTML a crawler receives. It turns by itself while it's on screen, and stops for a pointer, focus, the button, a
 * hidden tab or reduced motion.
 */
export default function MoreFromZaions(): React.ReactElement {
  const words = ecosystemWords();
  const band = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const held = useRef({ pointer: false, focus: false });
  const [at, setAt] = useState(0);
  const [stopped, setStopped] = useState(false);
  const total = MAIN_PRODUCTS.length;

  useEffect(() => { if (reducedMotion()) setStopped(true); }, []);
  useEffect(() => {
    if (stopped || !band.current) return undefined;
    let timer: number | undefined;
    const watcher = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      if (entry?.isIntersecting) timer = window.setInterval(() => {
        if (!held.current.pointer && !held.current.focus && !document.hidden) step(track.current, 1);
      }, TURN_MS);
    });
    watcher.observe(band.current);
    return () => { watcher.disconnect(); window.clearInterval(timer); };
  }, [stopped]);

  return (
    <section
      data-later ref={band} className={styles.band} aria-roledescription={words.carousel} aria-labelledby="more-from-zaions"
      onPointerEnter={() => { held.current.pointer = true; }} onPointerLeave={() => { held.current.pointer = false; }}
      onFocus={() => { held.current.focus = true; }} onBlur={() => { held.current.focus = false; }}
    >
      <div className="container">
        <div className={styles.bandHead}>
          <div><h2 id="more-from-zaions" className={styles.title}>{words.title}</h2><p className={styles.intro}>{words.intro}</p></div>
          <div className={styles.controls}>
            <button type="button" className={styles.step} aria-label={words.previous} onClick={() => step(track.current, -1)}><Icon name="back" /></button>
            <p className={styles.position}>{words.position(at + 1, total)}</p>
            <button type="button" className={styles.step} aria-label={words.next} onClick={() => step(track.current, 1)}><Icon name="next" /></button>
            <button type="button" aria-label={stopped ? words.play : words.pause} onClick={() => setStopped(!stopped)}><Icon name={stopped ? 'play' : 'pause'} /></button>
          </div>
        </div>
        <div role="group" className={styles.track} ref={track} tabIndex={0} aria-label={words.products} aria-live={stopped ? 'polite' : 'off'} onScroll={(event) => setAt(positionOf(event.currentTarget))}>
          {MAIN_PRODUCTS.map((product, index) => (
            <div key={product.id} className={styles.card} role="group" aria-roledescription={words.slide} aria-label={words.position(index + 1, total)}><Card product={product} /></div>
          ))}
        </div>
        <p className={styles.more}><Link to="/ecosystem/">{words.all(ECOSYSTEM.length)}</Link></p>
      </div>
    </section>
  );
}
