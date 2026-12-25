import React from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import WORDS from '@words';
import { websiteAddress } from '@site/src/i18n/locales';
import { useSite } from '@site/src/i18n/useSite';
import { HOME_FAQ } from '@site/src/data/docs-home';

/**
 * The docs home's questions as visible text, with the matching FAQPage JSON-LD built from the same list.
 * Docusaurus prerenders both into the page's HTML.
 */
export default function DocsHomeFaq(): React.ReactElement {
  const { locale } = useSite();
  const graph = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: HOME_FAQ.map(({ id }) => ({
      '@type': 'Question',
      name: WORDS.faq[id].question,
      acceptedAnswer: { '@type': 'Answer', text: WORDS.faq[id].answer },
    })),
  };
  return (
    <>
      <Head>
        <script type="application/ld+json">{JSON.stringify(graph)}</script>
      </Head>
      {HOME_FAQ.map(({ id, href }) => (
        <section key={id}>
          <h3>{WORDS.faq[id].question}</h3>
          <p>{WORDS.faq[id].answer} <Link to={websiteAddress(href, locale)}>{WORDS.faq[id].link}</Link></p>
        </section>
      ))}
    </>
  );
}
