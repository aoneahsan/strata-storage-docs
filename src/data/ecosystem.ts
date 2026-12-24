import roster from './ecosystem-roster.json';

/**
 * "More from Zaions" for the docs site: every other Zaions product, vendored from the central roster
 * (`ecosystem-roster.json` names the source commit). The lines are written for someone reading storage docs,
 * from roster facts only, and differ from the marketing site's lines for the same products.
 */
export type Platform = 'web' | 'android' | 'extension' | 'npm' | 'windows' | 'macos' | 'linux' | 'desktop' | 'flutter' | 'wordpress';
export interface EcosystemProduct { id: string; name: string; visitName?: string; url: string; docsUrl: string | null; platforms: Platform[]; main: boolean }

/** This product never shows itself. */
const CURRENT = 'strata-storage';

export const LINES: Record<string, string> = {
  'aoneahsan-portfolio': 'The developer behind Strata Storage, with 25 packages on npm.',
  slackvault: 'Slack messages copied into Firebase you own.',
  'native-update': 'Over-the-air web-bundle updates for Capacitor apps.',
  'capacitor-auth-manager': 'Google sign-in for Capacitor, web to iOS, no Firebase.',
  ztools: 'Browser tools for formatting, converting and encoding.',
  trizlink: 'Short links, link-in-bio pages and QR codes.',
  'linux-cleanup': 'Linux cache cleanup with a dry run first.',
  windowsweep: 'Windows cleanup from npx, every path named first.',
  macleanup: 'Mac cleanup in 28 sections you can preview.',
  'video-controls-plus': 'Speed, loop and frame-step for any HTML5 video.',
  clearhire: 'Resumes as real PDF and DOCX, plus career tools.',
  labflow: 'Samples, orders and results for diagnostic labs.',
  achat: 'Messaging by username or QR code, no phone number.',
  lifewell: 'People, family tree and notes in one place.',
  callvault: 'Android call recordings in a searchable library.',
  eatthis: 'Food by nutrient, feeling or time of day.',
  empora: 'WooCommerce modules in one WordPress plugin.',
  habitforge: 'Habits as a rope that thickens with each check-in.',
  netcage: 'Cut one Android app off the network.',
  pregnancypal: 'Week-by-week pregnancy tracking and logs.',
  rentparty: 'A pausable property-trading game for groups.',
  smsapp: 'SMS jobs sent through your own SIM, released from a web dashboard.',
  tilawah: 'Tajweed lessons and live recitation sessions.',
  waylock: 'Android stop ordering that opens Google Maps.',
};

export const ECOSYSTEM: EcosystemProduct[] = (roster.products as EcosystemProduct[]).filter((product) => product.id !== CURRENT);

/** The main products in the carousel above the footer, in the owner's order (2026-12-19); `/ecosystem/` lists them all. */
export const MAIN_PRODUCTS: EcosystemProduct[] = ECOSYSTEM.filter((product) => product.main);
export const ECOSYSTEM_CHECKED: string = roster.vendoredOn;
export const productPath = (id: string): string => `/ecosystem/${id}/`;
/** The product after this one, back to the first at the end, so every product page is linked from another. */
export const productAfter = (product: EcosystemProduct): EcosystemProduct =>
  ECOSYSTEM[(ECOSYSTEM.findIndex(({ id }) => id === product.id) + 1) % ECOSYSTEM.length];
export const visitNameOf = (product: EcosystemProduct): string => product.visitName ?? product.name;
