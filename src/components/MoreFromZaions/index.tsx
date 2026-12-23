import React from 'react';
import Link from '@docusaurus/Link';
import { ECOSYSTEM_BAND, LINES } from '@site/src/data/ecosystem';
import styles from './styles.module.css';

/**
 * The "More from Zaions" band above the docs footer, on every page. Docusaurus prerenders it, so the links are in
 * the HTML a crawler receives. Every link is one of our own sites, so it stays followed (`noopener` only).
 */
export default function MoreFromZaions(): React.ReactElement {
  return (
    <section data-later className={styles.band} aria-labelledby="more-from-zaions">
      <div className="container">
        <h2 id="more-from-zaions" className={styles.title}>More from Zaions</h2>
        <p className={styles.intro}>Other apps and packages by Ahsan Mahmood, published by Zaions.</p>
        <ul className={styles.grid}>
          {ECOSYSTEM_BAND.map((product) => (
            <li key={product.id}>
              <a href={product.url} target="_blank" rel="noopener">{product.name}</a>
              <span>{LINES[product.id]}</span>
            </li>
          ))}
        </ul>
        <p className={styles.more}><Link to="/ecosystem/">See all products from Zaions</Link></p>
      </div>
    </section>
  );
}
