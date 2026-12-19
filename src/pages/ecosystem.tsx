import React from 'react';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import { DEVELOPER_IDS, ECOSYSTEM, ECOSYSTEM_CHECKED, LINES, type EcosystemProduct } from '@site/src/data/ecosystem';
import styles from './ecosystem.module.css';

const checkedOn = new Date(`${ECOSYSTEM_CHECKED}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** One product: what it is, what it does, and its own site and docs. Ours, so the links are followed. */
function Product({ product }: { product: EcosystemProduct }): React.ReactElement {
  return (
    <li className={styles.row}>
      <Heading as="h3" id={product.id} className={styles.name}>{product.name}</Heading>
      <p>{LINES[product.id]}</p>
      <ul>{product.facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
      <p className={styles.links}>
        <a href={product.url} target="_blank" rel="noopener">Visit {product.visitName ?? product.name}</a>
        {product.docsUrl ? <a href={product.docsUrl} target="_blank" rel="noopener">{product.name} docs</a> : null}
      </p>
    </li>
  );
}

/** /ecosystem/: every other product from the same developer, the ones for developers first. */
export default function EcosystemPage(): React.ReactElement {
  const tools = ECOSYSTEM.filter((product) => DEVELOPER_IDS.includes(product.id));
  const apps = ECOSYSTEM.filter((product) => !DEVELOPER_IDS.includes(product.id));
  return (
    <Layout title="Products from Zaions" description="The other products Ahsan Mahmood builds besides Strata Storage: Capacitor packages and developer tools first, then the apps, each with its site and docs.">
      <main className="container margin-vert--lg">
        <Heading as="h1">Products from Zaions</Heading>
        <p className={styles.lead}>
          Ahsan Mahmood wrote Strata Storage and {ECOSYSTEM.length} other things. Native Update and Capacitor Auth
          Manager are the two you could install next to it in a Capacitor app; the rest are tools and apps in their
          own right.
        </p>
        <Heading as="h2" id="developer-tools">Packages and developer tools</Heading>
        <ul className={styles.list}>{tools.map((product) => <Product key={product.id} product={product} />)}</ul>
        <Heading as="h2" id="apps">Apps, and the developer’s own site</Heading>
        <ul className={styles.list}>{apps.map((product) => <Product key={product.id} product={product} />)}</ul>
        <p>Checked on {checkedOn}.</p>
      </main>
    </Layout>
  );
}
