import React from 'react';
import { useHistory, useLocation } from '@docusaurus/router';
import useIsBrowser from '@docusaurus/useIsBrowser';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import WORDS from '@words';
import { dayIn } from '@site/src/i18n/locales';
import { useSite } from '@site/src/i18n/useSite';
import { ECOSYSTEM, ECOSYSTEM_CHECKED } from '@site/src/data/ecosystem';
import { Actions, Card, lineOf, Mark } from '@site/src/components/Ecosystem/parts';
import { ecosystemWords, platformNames } from '@site/src/components/Ecosystem/words';
import styles from '@site/src/components/Ecosystem/styles.module.css';

const VIEWS = ['grid', 'list', 'table'] as const;
type View = (typeof VIEWS)[number];

function Products({ view }: { readonly view: View }): React.ReactElement {
  const words = ecosystemWords();
  if (view === 'list') {
    return <ul className={styles.rows}>{ECOSYSTEM.map((product) => (
      <li key={product.id}><Mark product={product} /><div><strong>{product.name}</strong><p>{lineOf(product)}</p></div><p className={styles.platforms}>{platformNames(product.platforms)}</p><Actions product={product} /></li>
    ))}</ul>;
  }
  if (view === 'table') {
    return (
      <div className={styles.tableWrap} tabIndex={0} role="region" aria-label={words.products}><table>
        <thead><tr>{words.columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
        <tbody>{ECOSYSTEM.map((product) => (
          <tr key={product.id}><th scope="row">{product.name}</th><td>{lineOf(product)}</td><td>{platformNames(product.platforms)}</td><td><Actions product={product} /></td></tr>
        ))}</tbody>
      </table></div>
    );
  }
  return <ul className={styles.cards}>{ECOSYSTEM.map((product) => <li key={product.id} className={styles.card}><Card product={product} /></li>)}</ul>;
}

/** /ecosystem/: every other product from the same developer, as cards, a list or a table; `?view=` keeps the choice. */
export default function EcosystemPage(): React.ReactElement {
  const words = ecosystemWords();
  const { locale } = useSite();
  const { pathname, search } = useLocation();
  const history = useHistory();
  // The built HTML has no query, so the asked-for view is read only once the page is running.
  const asked = useIsBrowser() ? new URLSearchParams(search).get('view') : null;
  const view = VIEWS.find((name) => name === asked) ?? 'grid';
  return (
    <Layout title={WORDS.ecosystem.title} description={WORDS.ecosystem.description}>
      <main className="container margin-vert--lg">
        <Heading as="h1">{WORDS.ecosystem.title}</Heading>
        <p className={styles.lead}>{WORDS.ecosystem.lead.replace('{count}', String(ECOSYSTEM.length))}</p>
        <div className={styles.views} role="group" aria-label={words.view}>
          {VIEWS.map((name) => <button type="button" key={name} aria-pressed={name === view} onClick={() => history.replace({ pathname, search: name === 'grid' ? '' : `?view=${name}` })}>{words.views[name]}</button>)}
        </div>
        <Products view={view} />
        <p>{WORDS.ecosystem.checked.replace('{date}', dayIn(ECOSYSTEM_CHECKED, locale))}</p>
      </main>
    </Layout>
  );
}
