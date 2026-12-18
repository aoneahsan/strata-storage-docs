import React from 'react';
import { ECOSYSTEM, LINES, WEBSITE_ECOSYSTEM } from '@site/src/data/ecosystem';
import styles from './styles.module.css';

/**
 * The "More from Zaions" band above the docs footer, on every page. Docusaurus prerenders it, so the links are in
 * the HTML a crawler receives. Every link is one of our own sites, so it stays followed (`noopener` only).
 */
export default function MoreFromZaions(): React.ReactElement {
  return (
    <section className={styles.band} aria-labelledby="more-from-zaions">
      <div className="container">
        <h2 id="more-from-zaions" className={styles.title}>More from Zaions</h2>
        <p className={styles.intro}>Other apps and packages by Ahsan Mahmood, published by Zaions.</p>
        <ul className={styles.grid}>
          {ECOSYSTEM.map((product) => (
            <li key={product.id}>
              <a href={product.url} target="_blank" rel="noopener">{product.name}</a>
              <span>{LINES[product.id]}</span>
            </li>
          ))}
        </ul>
        <p className={styles.more}><a href={WEBSITE_ECOSYSTEM} target="_blank" rel="noopener">See all products from Zaions</a></p>
      </div>
    </section>
  );
}
