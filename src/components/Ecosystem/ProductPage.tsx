import React from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import WORDS from '@words';
import { useSite } from '@site/src/i18n/useSite';
import { productAfter, productPath, visitNameOf, type EcosystemProduct } from '@site/src/data/ecosystem';
import { Mark, OwnLink } from './parts';
import { ecosystemWords, platformNames } from './words';
import styles from './styles.module.css';

const SITE = 'https://stratastorage-docs.aoneahsan.com';
type ProductWords = (typeof WORDS.products)['lifewell'];
const PERSON = 'https://aoneahsan.com/#person';

/** The page about the product (or, for his portfolio, about the person) and its crumbs. */
function graph(product: EcosystemProduct, page: ProductWords, { lang, at }: ReturnType<typeof useSite>): object {
  const url = at(productPath(product.id));
  const about = product.visitName ? PERSON : `${product.url}/#app`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': product.visitName ? 'ProfilePage' : 'WebPage', '@id': `${url}#webpage`, url, name: page.title, description: page.description, inLanguage: lang, isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': about }, mainEntity: { '@id': about }, breadcrumb: { '@id': `${url}#breadcrumb` } },
      ...(product.visitName ? [] : [{ '@type': 'SoftwareApplication', '@id': about, name: product.name, url: product.url, description: page.line, applicationCategory: product.platforms.includes('npm') ? 'DeveloperApplication' : 'WebApplication', operatingSystem: platformNames(product.platforms), author: { '@id': PERSON } }]),
      {
        '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
        itemListElement: [[WORDS.about.docs, at('/')], [WORDS.ecosystem.title, at('/ecosystem/')], [product.name, url]]
          .map(([name, item], index) => ({ '@type': 'ListItem', position: index + 1, name, item })),
      },
    ],
  };
}

/** `/ecosystem/<id>/`: how to start with one sibling product, and what to know before you do. */
export default function ProductPage({ page }: { readonly page: { product: EcosystemProduct; words: ProductWords } }): React.ReactElement {
  const { product, words: text } = page;
  const words = ecosystemWords();
  const site = useSite();
  const next = productAfter(product);
  return (
    <Layout title={text.title} description={text.description}>
      <Head>
        <title>{text.title}</title>
        <script type="application/ld+json">{JSON.stringify(graph(product, text, site))}</script>
      </Head>
      <main className="container margin-vert--lg"><div className={styles.product}>
        <div className={styles.productHead}>
          <Mark product={product} />
          <Heading as="h1">{text.title}</Heading>
          <p>{text.lead}</p>
          <p className={styles.platforms}>{words.runsOn(platformNames(product.platforms))}</p>
          <OwnLink className="button button--primary" href={product.url}>{words.visit(visitNameOf(product))}</OwnLink>
        </div>
        <Heading as="h2" id="start">{words.start}</Heading>
        <p>{text.start}</p>
        <Heading as="h2" id="know">{words.know}</Heading>
        <p>{text.know}</p>
        <div className={styles.next}>
          {product.docsUrl ? <OwnLink className="button button--secondary" href={product.docsUrl}>{words.docs}</OwnLink> : null}
          <Link to="/ecosystem/">{words.allProducts}</Link>
          <Link to={productPath(next.id)}>{words.nextProduct(next.name)}</Link>
        </div>
      </div></main>
    </Layout>
  );
}
