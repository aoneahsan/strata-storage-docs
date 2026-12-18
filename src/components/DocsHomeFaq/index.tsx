import React from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import { HOME_FAQ } from '@site/src/data/docs-home';

/**
 * The docs home's questions as visible text, with the matching FAQPage JSON-LD built from the same list.
 * Docusaurus prerenders both into the page's HTML.
 */
export default function DocsHomeFaq(): React.ReactElement {
  const graph = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: HOME_FAQ.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
  return (
    <>
      <Head>
        <script type="application/ld+json">{JSON.stringify(graph)}</script>
      </Head>
      {HOME_FAQ.map(({ question, answer, href, link }) => (
        <section key={question}>
          <h3>{question}</h3>
          <p>
            {answer} <Link to={href}>{link}</Link>.
          </p>
        </section>
      ))}
    </>
  );
}
