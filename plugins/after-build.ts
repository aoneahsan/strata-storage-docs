/**
 * The step after `docusaurus build`, which builds each language on its own:
 * - one `/sitemap.xml` for every language, each page listing the others (`hreflang`), instead of a file per language;
 * - files that belong to the site's root (CNAME, robots.txt, llms.txt, key files) are taken out of the language folders;
 * - `/sw.mjs`, one worker for the whole site, named after everything the build wrote. It caches nothing. Cloudflare keeps
 *   `.js` files for hours and leaves `.mjs` alone, so an open tab sees a release at once. `/sw.js` is the same worker for
 *   tabs that registered it before 2026-12-25.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const build = path.join(siteDir, 'build');
const SOURCE_LOCALE = 'en';
const WORKERS = ['sw.mjs', 'sw.js'];
/** The other languages this build holds: each is a folder with a sitemap of its own. */
const others = readdirSync(build).filter((name) => existsSync(path.join(build, name, 'sitemap.xml')));

/** Every page's dates by language, from the sitemap Docusaurus wrote for that language: `/x/` → `<lastmod>`. */
function pagesOf(code: string): Map<string, string> {
  const xml = readFileSync(path.join(build, code === SOURCE_LOCALE ? '' : code, 'sitemap.xml'), 'utf8');
  return new Map([...xml.matchAll(/<url><loc>https:\/\/[^/<]+([^<]*)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map(([, at = '/', day = '']) =>
    [code === SOURCE_LOCALE ? at : at.slice(code.length + 1), day]));
}

function joinSitemaps(): void {
  if (others.length === 0) return;
  const file = path.join(build, 'sitemap.xml');
  const origin = /<loc>(https:\/\/[^/<]+)/.exec(readFileSync(file, 'utf8'))?.[1];
  if (!origin) throw new Error('after-build: no address in sitemap.xml');
  const languages = [SOURCE_LOCALE, ...others].map((code) => ({ code, prefix: code === SOURCE_LOCALE ? '' : `/${code}`, pages: pagesOf(code) }));
  const urls = [...languages[0].pages.keys()].flatMap((page) => {
    const missing = languages.filter(({ pages }) => !pages.has(page)).map(({ code }) => code);
    if (missing.length > 0) throw new Error(`after-build: ${page} is not in ${missing.join(', ')}`);
    const links = [...languages.map(({ code, prefix }) => [code, prefix]), ['x-default', '']]
      .map(([code, prefix]) => `<xhtml:link rel="alternate" hreflang="${code}" href="${origin}${prefix}${page}"/>`).join('');
    return languages.map(({ prefix, pages }) => `<url><loc>${origin}${prefix}${page}</loc><lastmod>${pages.get(page)}</lastmod>${links}</url>`);
  });
  writeFileSync(file, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>`);
}

function clearLanguageFolders(): void {
  const rootOnly = ['sitemap.xml', ...readdirSync(path.join(siteDir, 'static')).filter((name) => statSync(path.join(siteDir, 'static', name)).isFile())];
  for (const code of others) for (const name of rootOnly) rmSync(path.join(build, code, name), { force: true });
}

function writeWorker(): void {
  const { version } = JSON.parse(readFileSync(path.join(siteDir, 'package.json'), 'utf8')) as { version: string };
  const revision = createHash('sha256');
  for (const name of (readdirSync(build, { recursive: true }) as string[]).sort()) {
    const file = path.join(build, name);
    if (WORKERS.includes(name) || !statSync(file).isFile()) continue;
    revision.update(name);
    revision.update(readFileSync(file));
  }
  const worker = `/* Strata Storage docs ${version}; build ${revision.digest('hex')} */\n` +
    `self.addEventListener('install', () => self.skipWaiting());\n` +
    `self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));\n` +
    `self.addEventListener('message', (event) => { if (event.data?.type === 'SKIP_WAITING') self.skipWaiting(); });\n` +
    `self.addEventListener('fetch', (event) => { if (event.request.mode === 'navigate') event.respondWith(fetch(event.request, { cache: 'no-store' })); });\n`;
  for (const name of WORKERS) writeFileSync(path.join(build, name), worker);
}

joinSitemaps();
clearLanguageFolders();
writeWorker();
process.stdout.write(`after-build: ${others.length + 1} language(s) in one sitemap, one worker\n`);
