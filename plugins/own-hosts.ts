import roster from '../src/data/ecosystem-roster.json' with { type: 'json' };

/**
 * Domains that are ours, subdomains included. The roster names each product with a domain of its own;
 * an address with a path, such as a package page on npm, sits on somebody else's domain.
 */
const OWN_DOMAINS = ['aoneahsan.com', 'zaions.com', ...roster.products
  .map(({ url }) => new URL(url)).filter(({ pathname }) => pathname === '/').map(({ hostname }) => hostname)];

/** Whether a host is one of our own sites. */
export const isOwnHost = (host: string): boolean => OWN_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
