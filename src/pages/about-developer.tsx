import React from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import { ABOUT_DEVELOPER_UPDATED, ELSEWHERE, JOURNEY } from '@site/src/data/about-developer';
import styles from './about-developer.module.css';

const SITE = 'https://stratastorage-docs.aoneahsan.com';
const URL = `${SITE}/about-developer/`;
const PERSON = 'https://aoneahsan.com/#person';
const TITLE = 'About the developer: Ahsan Mahmood';
const DESCRIPTION = 'Who writes Strata Storage: Ahsan Mahmood at Zaions, the one-library brief he set for it, and every dated release from 1.0.0 in July 2025 to 4.0.1.';

const day = (iso: string, month: 'short' | 'long'): string =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month, year: 'numeric', timeZone: 'UTC' });

/** AboutPage + BreadcrumbList; the Person they point at is the site-wide graph's (url and sameAs from the owner profile). */
const GRAPH = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'AboutPage', '@id': `${URL}#about`, url: URL, name: TITLE, description: DESCRIPTION, inLanguage: 'en',
      dateModified: ABOUT_DEVELOPER_UPDATED, mainEntity: { '@id': PERSON }, about: { '@id': PERSON },
      isPartOf: { '@id': `${SITE}/#website` }, breadcrumb: { '@id': `${URL}#breadcrumb` },
    },
    {
      '@type': 'BreadcrumbList', '@id': `${URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Strata Storage docs', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'About the developer', item: URL },
      ],
    },
  ],
};

/** Ours and off-site: followed, new tab. */
function Own({ href, children, className }: { href: string; children: React.ReactNode; className?: string }): React.ReactElement {
  return <a className={className} href={href} target="_blank" rel="noopener">{children}</a>;
}

/** `/about-developer/`: the developer, his brief, the release record, what the package is made of, and where to ask. */
export default function AboutDeveloperPage(): React.ReactElement {
  return (
    <Layout title={TITLE} description={DESCRIPTION}>
      <Head><script type="application/ld+json">{JSON.stringify(GRAPH)}</script></Head>
      <main className="container margin-vert--lg">
        <p className={styles.kicker}>About the developer</p>
        <Heading as="h1">Built by Ahsan Mahmood</Heading>
        <p className={styles.lead}>
          Ahsan Mahmood (aoneahsan) writes and maintains Strata Storage at Zaions, and these docs with it. He set out
          to make one package that handles every place a web or mobile app keeps a value.
        </p>
        <p className={styles.actions}>
          <Own className="button button--primary" href="https://aoneahsan.com/">Visit Ahsan&apos;s portfolio</Own>
          <Own className="button button--secondary" href="https://zaions.com/">zaions.com</Own>
        </p>

        <Heading as="h2" id="the-brief">The brief</Heading>
        <p className={styles.lead}>
          In his words, Strata Storage is about storage on the web or in a mobile app: <code>localStorage</code>,
          IndexedDB, session storage, cookies, URL parameters, Android and iOS secure storage, the Keychain and
          preferences, all through one simple library. It is one of his three package products, beside Native Update
          and Capacitor Auth Manager.
        </p>

        <Heading as="h2" id="release-record">Release record</Heading>
        <p>Dates come from the npm registry, the changelog and the git history. A step we can&apos;t date isn&apos;t listed.</p>
        <ol className={styles.journey}>
          {JOURNEY.map((step) => (
            <li key={step.date + step.tag}>
              <p className={styles.meta}><strong>{step.tag}</strong> <time dateTime={step.date}>{day(step.date, 'short')}</time></p>
              <Heading as="h3" id={`release-${step.tag.replaceAll('.', '-')}`}>{step.title}</Heading>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>

        <Heading as="h2" id="how-it-is-built">How it is built</Heading>
        <ul>
          <li>A TypeScript core with no runtime dependencies; React, Vue, Angular, Capacitor and Firebase are optional peers. See <Link to="/installation">Installation</Link>.</li>
          <li>11 adapters behind one API, seven in the browser and four through Capacitor: the <Link to="/api/adapters">adapter reference</Link> lists them.</li>
          <li>Native code in Swift and Java. A browser can&apos;t prove a native read, so follow <Link to="/guides/platforms/device-verification">device verification</Link>.</li>
          <li>Encryption, compression and expiry are opt-in; start with <Link to="/guides/features/encryption">encryption</Link>.</li>
          <li>Free under MIT. An optional <Own href="https://stratastorage.aoneahsan.com/pricing">supporter licence</Own> pays for development and changes nothing about package access.</li>
        </ul>

        <Heading as="h2" id="more-from-ahsan-and-zaions">More from Ahsan and Zaions</Heading>
        <ul className={styles.links}>
          {ELSEWHERE.map((item) => <li key={item.href}><Own href={item.href}>{item.label}</Own> {item.line}</li>)}
        </ul>

        <Heading as="h2" id="contact">Contact</Heading>
        <p>
          Package bugs and questions go to a <Own href="https://github.com/aoneahsan/strata-storage/issues">GitHub issue</Own>;
          the <Own href="https://stratastorage.aoneahsan.com/contact">contact page</Own> also covers private security reports.
        </p>
        <p className={styles.meta}>Page written {day(ABOUT_DEVELOPER_UPDATED, 'long')}.</p>
      </main>
    </Layout>
  );
}
