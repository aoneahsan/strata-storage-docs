import roster from './ecosystem-roster.json';

/**
 * "More from Zaions" for the docs site: every other Zaions product, vendored from the central roster
 * (`ecosystem-roster.json` names the source commit). Its words are `products` in `src/words/en.json`.
 */
export type Platform = 'web' | 'android' | 'extension' | 'npm' | 'windows' | 'macos' | 'linux' | 'desktop' | 'flutter' | 'wordpress';
export interface EcosystemProduct { id: string; name: string; visitName?: string; url: string; docsUrl: string | null; platforms: Platform[]; main: boolean }

/** This product never shows itself. */
const CURRENT = 'strata-storage';

export const ECOSYSTEM: EcosystemProduct[] = (roster.products as EcosystemProduct[]).filter((product) => product.id !== CURRENT);

/** The main products in the carousel above the footer, in the owner's order (2026-12-19); `/ecosystem/` lists them all. */
export const MAIN_PRODUCTS: EcosystemProduct[] = ECOSYSTEM.filter((product) => product.main);
export const ECOSYSTEM_CHECKED: string = roster.vendoredOn;
export const productPath = (id: string): string => `/ecosystem/${id}/`;
/** The product after this one, back to the first at the end, so every product page is linked from another. */
export const productAfter = (product: EcosystemProduct): EcosystemProduct =>
  ECOSYSTEM[(ECOSYSTEM.findIndex(({ id }) => id === product.id) + 1) % ECOSYSTEM.length];
export const visitNameOf = (product: EcosystemProduct): string => product.visitName ?? product.name;
