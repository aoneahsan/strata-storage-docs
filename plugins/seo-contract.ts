/**
 * The build-output SEO contract: the build fails here instead of a search console finding it a month later.
 * `yarn build` runs it last (`yarn seo:contract`) on the files GitHub Pages will serve. It is a separate step
 * because Docusaurus runs plugins' `postBuild` hooks concurrently, so the redirect pages might not exist yet.
 *
 * - `trailingSlash: true` and `onBrokenLinks: 'throw'`: every page is `<route>/index.html` (SA-P26).
 * - Every page: one `<title>`, one description, one self-canonical in the slashed form, no `noindex` except the
 *   404 page and `/search`, every JSON-LD block parses, one entity graph naming the owner, Zaions and the package
 *   (SA-P24, P29, P30), and the "More from Zaions" band with at least eight sibling sites.
 * - Every `sitemap.xml` URL is slashed and exists; no generated tag or author page is built (SA-P32), and every
 *   retired path in `seo-removed-paths.json` still redirects (SA-P31).
 * - The docs home meets the docs standard; `llms.txt` and `robots.txt` are current.
 */
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import { RELEASED_LOCALES, SOURCE_LOCALE, WEBSITE, websiteAddress } from '../src/i18n/locales.ts';

const PAGE_EXCEPTIONS = /^(?:[a-z]{2}(?:-[A-Za-z]+)?\/)?(?:404\.html|search\/index\.html)$/;
/** The home's sections by the id every language keeps. */
const HOME_SECTIONS = ['start-here', 'popular-guides', 'questions-people-ask-first'];
/** Strata Storage's page on the builder's portfolio, linked do-follow from the footer of every page. */
const PROJECT_PAGE_URL = 'https://aoneahsan.com/projects/com.aoneahsan.stratastorage';
const SIBLING_HOST = /^https:\/\/(?:[a-z0-9-]+\.)*(?:aoneahsan\.com|zaions\.com|trizlink\.com)\b/;
/** Our own addresses outside those domains: followed, like the sibling sites (link law, 2026-11-25). */
const OWNED_PREFIX = /^https:\/\/(?:github\.com\/aoneahsan\/|www\.npmjs\.com\/package\/(?:strata-storage|native-update|capacitor-auth-manager)|www\.linkedin\.com\/in\/aoneahsan|play\.google\.com\/store\/apps\/details\?id=com\.aoneahsan\.)/;

interface Redirect { readonly to: string; readonly from: readonly string[] }

function htmlFiles(dir: string, base = dir): string[] {
  return readdirSync(dir, {withFileTypes: true}).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(full, base);
    return entry.name.endsWith('.html') ? [path.relative(base, full)] : [];
  });
}

const count = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;
const isRedirectPage = (html: string): boolean => /http-equiv=["']?refresh/i.test(html);

/** The text a reader sees in the page body: scripts, styles, SVG and `<noscript>` removed. */
export function visibleWords(html: string): number {
  const body = (html.split('<body')[1] ?? '').replace(/<(script|style|svg|noscript)[\s\S]*?<\/\1>/g, ' ');
  return body.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').split(/\s+/).filter((word) => /\w/.test(word)).length;
}

/** The distinct sibling hosts (our other products and sites) a page links to. */
function siblingHosts(html: string, siteUrl: string): Set<string> {
  const hosts = new Set<string>();
  for (const [, href = ''] of html.matchAll(/<a[^>]+href=["']?([^"'\s>]+)/g)) {
    if (SIBLING_HOST.test(href) && !href.startsWith(siteUrl)) hosts.add(new URL(href).host);
  }
  return hosts;
}

/** Every JSON-LD node on the page, `@graph` arrays flattened. Throws on a block that does not parse. */
function jsonLdTypes(html: string): string[] {
  const types: string[] = [];
  for (const [, json = ''] of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    const data = JSON.parse(json) as Record<string, unknown>;
    const nodes = Array.isArray(data['@graph']) ? (data['@graph'] as Record<string, unknown>[]) : [data];
    for (const node of nodes) types.push(...[node['@type']].flat().map(String));
  }
  return types;
}

/**
 * Checks one built page against the contract.
 *
 * @param html - the page's HTML
 * @param file - its path relative to the build folder
 * @param siteUrl - the site origin
 * @returns the problems found, empty when the page passes
 */
export function pageProblems(html: string, file: string, siteUrl: string): string[] {
  if (PAGE_EXCEPTIONS.test(file) || isRedirectPage(html)) return [];
  const problems: string[] = [];
  const titles = count(html, /<title[\s>]/g);
  const descriptions = count(html, /<meta[^>]+name=["']?description["']?[\s>/]/g);
  const canonicals = [...html.matchAll(/<link[^>]+rel=["']?canonical["']?[^>]*>/g)];
  if (titles !== 1) problems.push(`${titles} <title> tags`);
  if (descriptions !== 1) problems.push(`${descriptions} meta descriptions`);
  if (canonicals.length !== 1) problems.push(`${canonicals.length} canonicals`);
  const href = /href=["']?([^"'\s>]+)/.exec(canonicals[0]?.[0] ?? '')?.[1] ?? '';
  if (canonicals.length === 1 && href.startsWith(siteUrl) && !href.endsWith('/')) problems.push(`canonical ${href} is not in the slashed form`);
  if (/<meta[^>]+name=["']?robots["']?[^>]+noindex/i.test(html)) problems.push('noindex on a public page');
  try {
    const types = jsonLdTypes(html);
    for (const type of ['Person', 'Organization', 'SoftwareSourceCode', 'SoftwareApplication']) {
      if (!types.includes(type)) problems.push(`no ${type} in the JSON-LD`);
    }
    if (types.includes('SearchAction')) problems.push('a SearchAction without a search results route');
  } catch {
    problems.push('a JSON-LD block does not parse');
  }
  const body = (html.split('<body')[1] ?? '').replace(/<script[\s\S]*?<\/script>/g, ' ');
  for (const [anchor, href = ''] of body.matchAll(/<a\s[^>]*href=["']?(https?:\/\/[^"'\s>]+)[^>]*>/g)) {
    if (!SIBLING_HOST.test(href) && !OWNED_PREFIX.test(href) && !/rel=["']?[^"'>]*nofollow/.test(anchor)) {
      problems.push(`followed third-party link ${href} (needs rel="nofollow")`);
    }
  }
  if (!html.includes('id="more-from-zaions"') && !html.includes('id=more-from-zaions')) problems.push('no "More from Zaions" band');
  // Search-audit "raise indexing odds", part 3: every page links the aoneahsan.com project page, do-follow.
  const projectLink = [...body.matchAll(/<a\s[^>]*>/g)].map(([anchor]) => anchor).find((anchor) => new RegExp(`href=["']?${PROJECT_PAGE_URL}["'\\s>]`).test(anchor));
  if (!projectLink) problems.push('no link to the Strata Storage project page');
  else if (/rel=["']?[^"'>]*(?:nofollow|ugc|sponsored)/.test(projectLink)) problems.push('the project page link is not followed');
  // A reader keeps their language when they cross to the website, which has every page in it. Its files exist once.
  const locale = RELEASED_LOCALES.find((code) => file.startsWith(`${code}/`)) ?? SOURCE_LOCALE;
  for (const [, href = ''] of body.matchAll(/<a\s[^>]*href=["']?([^"'\s>]+)/g)) {
    if (websiteAddress(href, locale) !== href && !href.startsWith(`${WEBSITE}/${locale}`)) problems.push(`${href} opens the website in English`);
  }
  const hosts = siblingHosts(html, siteUrl).size;
  if (hosts < 8) problems.push(`links ${hosts} sibling sites (at least 8)`);
  return problems.map((problem) => `${file}: ${problem}`);
}

/** The file GitHub Pages serves for a route under `trailingSlash: true`. */
const servedFile = (outDir: string, route: string): string => path.join(outDir, route.replace(/^\/|\/$/g, ''), 'index.html');

/**
 * Checks the docs home against the docs standard: words, the standard sections, FAQPage, a last-updated date
 * and body links to the website, the install page and the npm package.
 */
export function homeProblems(html: string, marketingUrl: string, base = ''): string[] {
  const problems: string[] = [];
  // Words are counted by their spaces and Latin letters, so only in English.
  const words = base === '' ? visibleWords(html) : 500;
  if (words < 500) problems.push(`shows ${words} words (at least 500)`);
  for (const section of HOME_SECTIONS) {
    if (!new RegExp(`<h2[^>]*id=["']?${section}["'\\s>]`).test(html)) problems.push(`no "${section}" section`);
  }
  if (!jsonLdTypes(html).includes('FAQPage')) problems.push('no FAQPage JSON-LD');
  if (!/<time/i.test(html)) problems.push('no last-updated date');
  const article = html.split('<article')[1] ?? '';
  const links = [base === '' ? `${marketingUrl}/` : `${marketingUrl}${base}`, 'https://www.npmjs.com/package/strata-storage', `${base}/installation/`];
  for (const link of links) if (!article.includes(`href=${link}`) && !article.includes(`href="${link}"`)) problems.push(`no body link to ${link}`);
  const guides = (html.split(/<h2[^>]*id=["']?popular-guides/)[1] ?? '').split('<h2')[0] ?? '';
  const guideLinks = count(guides, /<a /g);
  if (guideLinks < 8 || guideLinks > 14) problems.push(`Popular guides lists ${guideLinks} links (8 to 12 guides)`);
  return problems.map((problem) => `${base}/ (home): ${problem}`);
}

/**
 * Checks the whole build folder.
 *
 * @returns the problems found
 */
export function checkBuild({outDir, siteUrl, marketingUrl, redirects}: {
  outDir: string; siteUrl: string; marketingUrl: string; redirects: readonly Redirect[];
}): string[] {
  const problems: string[] = [];
  for (const file of htmlFiles(outDir)) {
    const relative = file.split(path.sep).join('/');
    if (!relative.endsWith('index.html') && !PAGE_EXCEPTIONS.test(relative)) {
      problems.push(`${relative}: a page outside <route>/index.html is a 404 for its slashed address`);
    }
    if (/^(tags|blog\/tags|blog\/authors)\/(?!index\.html$)/.test(relative) && !isRedirectPage(readFileSync(path.join(outDir, file), 'utf8'))) {
      problems.push(`${relative}: a generated tag or author page (SA-P32)`);
    }
    problems.push(...pageProblems(readFileSync(path.join(outDir, file), 'utf8'), relative, siteUrl));
  }
  for (const [, loc = ''] of readFileSync(path.join(outDir, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) {
    if (!loc.startsWith(siteUrl)) continue;
    if (!loc.endsWith('/') && !/\.[a-z]+$/.test(loc)) problems.push(`sitemap: ${loc} is not in the slashed form`);
    if (/\/(tags|authors)\//.test(loc)) problems.push(`sitemap: ${loc} is a tag or author page`);
    const route = loc.slice(siteUrl.length);
    if (!/\.[a-z]+$/.test(route) && !existsSync(servedFile(outDir, route))) problems.push(`sitemap: ${loc} has no page in the output`);
  }
  for (const {to, from} of redirects) {
    if (!existsSync(servedFile(outDir, to))) problems.push(`redirect target ${to} has no page`);
    for (const source of from) {
      const file = servedFile(outDir, source);
      if (!existsSync(file) || !isRedirectPage(readFileSync(file, 'utf8'))) problems.push(`redirect ${source} → ${to} was not written`);
    }
  }
  const languages = readdirSync(outDir).filter((name) => existsSync(path.join(outDir, name, 'search', 'index.html')));
  for (const base of ['', ...languages.map((name) => `/${name}`)]) {
    const home = readFileSync(path.join(outDir, base, 'index.html'), 'utf8');
    problems.push(...homeProblems(home, marketingUrl, base));
    // Each language's pages name every language, themselves included, and x-default.
    const alternates = count(home, /<link[^>]+rel=["']?alternate["']?[^>]+hreflang=/gi);
    if (languages.length > 0 && alternates !== languages.length + 2) problems.push(`${base}/ names ${alternates} languages, not ${languages.length + 2}`);
  }
  const llms = readFileSync(path.join(outDir, 'llms.txt'), 'utf8');
  const version = (JSON.parse(readFileSync(path.join(outDir, '..', 'node_modules', 'strata-storage', 'package.json'), 'utf8')) as {version: string}).version;
  if (!llms.includes(`Version: ${version}`)) problems.push(`llms.txt does not name the installed package version ${version}`);
  if (!llms.includes('## Who builds this')) problems.push('llms.txt has no "Who builds this" section');
  if (!existsSync(path.join(outDir, 'llms-full.txt'))) problems.push('no llms-full.txt');
  const robots = readFileSync(path.join(outDir, 'robots.txt'), 'utf8');
  for (const bot of ['GPTBot', 'ClaudeBot', 'Claude-SearchBot', 'OAI-SearchBot', 'PerplexityBot']) {
    if (!robots.includes(`User-agent: ${bot}\nAllow: /`)) problems.push(`robots.txt has no allow group for ${bot}`);
  }
  if (!robots.includes(`Sitemap: ${siteUrl}/sitemap.xml`)) problems.push('robots.txt does not name the sitemap');
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const config = readFileSync(path.join(siteDir, 'docusaurus.config.ts'), 'utf8');
  const siteUrl = /const SITE_URL = '([^']+)'/.exec(config)?.[1] ?? '';
  const marketingUrl = 'https://stratastorage.aoneahsan.com';
  const problems: string[] = [];
  if (!/^\s*trailingSlash: true,/m.test(config)) problems.push('trailingSlash must be true: GitHub Pages 404s the slashed form otherwise');
  if (!/^\s*onBrokenLinks: 'throw',/m.test(config)) problems.push("onBrokenLinks must be 'throw'");
  const {redirects} = JSON.parse(readFileSync(path.join(siteDir, 'plugins', 'seo-removed-paths.json'), 'utf8')) as {redirects: Redirect[]};
  problems.push(...checkBuild({outDir: path.join(siteDir, 'build'), siteUrl, marketingUrl, redirects}));
  if (problems.length > 0) {
    process.stderr.write(`seo-contract: ${problems.length} problem(s)\n${problems.slice(0, 60).join('\n')}\n`);
    process.exit(1);
  }
  process.stdout.write('seo-contract: the build passes\n');
}
