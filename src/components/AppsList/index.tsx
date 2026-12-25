import type { ReactNode } from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import WORDS from '@words';
import { CURRENT_SURFACE, PLATFORMS } from '@site/src/data/platforms';
import { websiteAddress } from '@site/src/i18n/locales';
import { useSite } from '@site/src/i18n/useSite';
import styles from './styles.module.css';

const APP = 'https://stratastorage.aoneahsan.com/#software';
/** One entry per released surface, in the cards' order. The package is the app; the other two are its sites. */
const SURFACES = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: WORDS.apps.listName,
  numberOfItems: PLATFORMS.length,
  itemListElement: PLATFORMS.map(({ id, href }, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    item: id === 'npm'
      ? { '@type': 'SoftwareApplication', '@id': APP, name: 'Strata Storage on npm', url: href, installUrl: href, downloadUrl: href }
      : { '@type': 'WebSite', '@id': `${href}/#website`, name: WORDS.platforms[id].name, url: `${href}/`, about: { '@id': APP } },
  })),
};

/** The `/apps` cards: every released surface, from `src/data/platforms.ts`. */
export default function AppsList(): ReactNode {
  const { locale } = useSite();
  return (
    <div className={styles.grid}>
      <Head><script type="application/ld+json">{JSON.stringify(SURFACES)}</script></Head>
      {PLATFORMS.map((platform) => {
        const words = WORDS.platforms[platform.id];
        const current = platform.id === CURRENT_SURFACE;
        return (
          <article key={platform.id} className={styles.card}>
            <span className={styles.kicker}>{words.name}</span>
            <Heading as="h2" className={styles.title}>{words.title}</Heading>
            <p>{words.text}</p>
            {current
              ? <span className={styles.here}>{WORDS.apps.here}</span>
              : <Link className={platform.primary ? 'button button--primary' : 'button button--secondary'} href={websiteAddress(platform.href, locale)}>{words.cta}</Link>}
          </article>
        );
      })}
    </div>
  );
}
