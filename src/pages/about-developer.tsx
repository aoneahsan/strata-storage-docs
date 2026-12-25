import React from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import WORDS from '@words';
import { ABOUT_DEVELOPER_UPDATED, ELSEWHERE, JOURNEY } from '@site/src/data/about-developer';
import { dayIn, websiteAddress } from '@site/src/i18n/locales';
import Rich from '@site/src/i18n/Rich';
import { useSite } from '@site/src/i18n/useSite';
import styles from './about-developer.module.css';

const SITE = 'https://stratastorage-docs.aoneahsan.com';
const PERSON = 'https://aoneahsan.com/#person';
const words = WORDS.about;
const milestone = (tag: string) => WORDS.journey[tag as keyof typeof WORDS.journey];

/** AboutPage + BreadcrumbList; the Person they point at is the site-wide graph's (url and sameAs from the owner profile). */
function graph({ lang, at }: ReturnType<typeof useSite>): object {
  const url = at('/about-developer/');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage', '@id': `${url}#about`, url, name: words.title, description: words.description, inLanguage: lang,
        dateModified: ABOUT_DEVELOPER_UPDATED, mainEntity: { '@id': PERSON }, about: { '@id': PERSON },
        isPartOf: { '@id': `${SITE}/#website` }, breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: words.docs, item: at('/') },
          { '@type': 'ListItem', position: 2, name: words.kicker, item: url },
        ],
      },
    ],
  };
}

/** Ours and off-site: followed, new tab. */
function Own({ href, children, className }: { href: string; children: React.ReactNode; className?: string }): React.ReactElement {
  const { locale } = useSite();
  return <a className={className} href={websiteAddress(href, locale)} target="_blank" rel="noopener">{children}</a>;
}

/** `/about-developer/`: the developer, his brief, the release record, what the package is made of, and where to ask. */
export default function AboutDeveloperPage(): React.ReactElement {
  const site = useSite();
  const to = (path: string) => ({ link: (inner: string) => <Link to={path}>{inner}</Link> });
  const own = (href: string) => (inner: string) => <Own href={href}>{inner}</Own>;
  return (
    <Layout title={words.title} description={words.description}>
      <Head><script type="application/ld+json">{JSON.stringify(graph(site))}</script></Head>
      <main className="container margin-vert--lg">
        <p className={styles.kicker}>{words.kicker}</p>
        <Heading as="h1">{words.heading}</Heading>
        <p className={styles.lead}>{words.lead}</p>
        <p className={styles.actions}>
          <Own className="button button--primary" href="https://aoneahsan.com/">{words.portfolio}</Own>
          <Own className="button button--secondary" href="https://zaions.com/">zaions.com</Own>
        </p>

        <Heading as="h2" id="the-brief">{words.briefTitle}</Heading>
        <p className={styles.lead}><Rich text={words.brief} parts={{ code: (inner) => <code>{inner}</code> }} /></p>

        <Heading as="h2" id="release-record">{words.recordTitle}</Heading>
        <p>{words.record}</p>
        <ol className={styles.journey}>
          {JOURNEY.map((step) => (
            <li key={step.date + step.tag}>
              <p className={styles.meta}><strong>{step.tag}</strong> <time dateTime={step.date}>{dayIn(step.date, site.locale, 'short')}</time></p>
              <Heading as="h3" id={`release-${step.tag.replaceAll('.', '-')}`}>{milestone(step.tag).title}</Heading>
              <p>{milestone(step.tag).body}</p>
            </li>
          ))}
        </ol>

        <Heading as="h2" id="how-it-is-built">{words.builtTitle}</Heading>
        <ul>
          <li><Rich text={words.built.core} parts={to('/installation')} /></li>
          <li><Rich text={words.built.adapters} parts={to('/api/adapters')} /></li>
          <li><Rich text={words.built.native} parts={to('/guides/platforms/device-verification')} /></li>
          <li><Rich text={words.built.features} parts={to('/guides/features/encryption')} /></li>
          <li><Rich text={words.built.licence} parts={{ link: own('https://stratastorage.aoneahsan.com/pricing') }} /></li>
        </ul>

        <Heading as="h2" id="more-from-ahsan-and-zaions">{words.moreTitle}</Heading>
        <ul className={styles.links}>
          {ELSEWHERE.map(({ id, href }) => <li key={id}><Own href={href}>{WORDS.elsewhere[id].label}</Own> {WORDS.elsewhere[id].line}</li>)}
        </ul>

        <Heading as="h2" id="contact">{words.contactTitle}</Heading>
        <p>
          <Rich text={words.contact} parts={{
            issue: own('https://github.com/aoneahsan/strata-storage/issues'), page: own('https://stratastorage.aoneahsan.com/contact'),
          }} />
        </p>
        <p className={styles.meta}>{words.written.replace('{date}', dayIn(ABOUT_DEVELOPER_UPDATED, site.locale))}</p>
      </main>
    </Layout>
  );
}
