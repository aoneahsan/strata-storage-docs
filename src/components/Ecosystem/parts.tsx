import React from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import WORDS from '@words';
import { productPath, visitNameOf, type EcosystemProduct } from '@site/src/data/ecosystem';
import { ecosystemWords, platformNames } from './words';
import styles from './styles.module.css';

/** The product's one line, in the page's language. */
export const lineOf = ({ id }: EcosystemProduct): string => WORDS.products[id as keyof typeof WORDS.products].line;

type ProductProps = { readonly product: EcosystemProduct };

export function Mark({ product }: ProductProps): React.ReactElement {
  return <span className={styles.mark}><img src={useBaseUrl(`/img/ecosystem/${product.id}.svg`)} alt="" width="36" height="36" loading="lazy" /></span>;
}

/** Ours, so it stays followed: `noopener` only, in a new tab. */
export function OwnLink({ href, className, children }: { readonly href: string; readonly className?: string; readonly children: React.ReactNode }): React.ReactElement {
  return <a className={className} href={href} target="_blank" rel="noopener">{children}<span className={styles.srOnly}> ({ecosystemWords().newTab})</span></a>;
}

export function Actions({ product }: ProductProps): React.ReactElement {
  const words = ecosystemWords();
  return (
    <div className={styles.actions}>
      <OwnLink href={product.url}>{words.visit(visitNameOf(product))}</OwnLink>
      <Link to={productPath(product.id)}>{words.details}<span className={styles.srOnly}> {words.detailsAbout(product.name)}</span></Link>
    </div>
  );
}

export function Card({ product }: ProductProps): React.ReactElement {
  return (
    <>
      <div className={styles.cardHead}><Mark product={product} /><strong>{product.name}</strong></div>
      <p>{lineOf(product)}</p>
      <p className={styles.platforms}>{platformNames(product.platforms)}</p>
      <Actions product={product} />
    </>
  );
}
