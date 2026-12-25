import { websiteAddress } from '../src/i18n/locales';

/**
 * Rehype plugin for every docs page and blog post: the link law (owner, 2026-11-25). A link to our own products,
 * sites and profiles stays followed; a link to anyone else opens separately and passes no ranking signal
 * (`nofollow`). It started on the comparison guides under `docs/compare/` and now covers the whole site.
 * A link to our website opens in the page's language.
 */
const OWNED_DOMAINS = ['aoneahsan.com', 'zaions.com', 'trizlink.com'];
const OWNED_PREFIXES = [
  'https://github.com/aoneahsan/',
  'https://www.npmjs.com/package/strata-storage',
  'https://www.npmjs.com/package/native-update',
  'https://www.npmjs.com/package/capacitor-auth-manager',
  'https://www.linkedin.com/in/aoneahsan',
  'https://play.google.com/store/apps/details?id=com.aoneahsan.',
];

interface HastNode {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

/**
 * Whether a link leaves the project's own sites.
 *
 * @param href - the link's address
 * @returns true for an absolute http(s) link to a site that is not ours
 */
function isThirdParty(href: unknown): boolean {
  if (typeof href !== 'string' || !/^https?:\/\//.test(href)) return false;
  const host = new URL(href).hostname;
  if (OWNED_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`))) return false;
  return !OWNED_PREFIXES.some((prefix) => href.startsWith(prefix));
}

/**
 * Applies the policy to every link below a node.
 *
 * @param node - the node to walk
 * @param locale - the language being built
 */
function applyPolicy(node: HastNode, locale: string): void {
  if (node.tagName === 'a' && typeof node.properties?.href === 'string') node.properties.href = websiteAddress(node.properties.href, locale);
  if (node.tagName === 'a' && node.properties && isThirdParty(node.properties.href)) {
    node.properties.target = '_blank';
    node.properties.rel = 'noopener noreferrer nofollow';
  }
  node.children?.forEach((child) => applyPolicy(child, locale));
}

/** @returns the transformer Docusaurus runs on each docs page */
export default function compareLinkPolicy({ locale }: { locale: string }) {
  return (tree: HastNode, file: { path?: string }): void => {
    if (file.path !== undefined) applyPolicy(tree, locale);
  };
}
