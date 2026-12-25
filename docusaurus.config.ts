import { darkCode, lightCode } from './plugins/code-colours';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import { readFileSync } from 'node:fs';
import llmsFull from './plugins/llms-full';
import sitePages, { withLastmod } from './plugins/site-pages';
import words, { readWords } from './plugins/words';
import { LOCALES, RELEASED_LOCALES, SOURCE_LOCALE, websiteAddress } from './src/i18n/locales';
import compareLinkPolicy from './plugins/compare-link-policy';
import { OTHER_PLATFORMS, platformHref } from './src/data/platforms';
import rtlNames from './plugins/rtl-names';
import removedPaths from './plugins/seo-removed-paths.json';
import owner from './src/data/owner-profile.json';
import noGlobalHighlighter from './plugins/no-global-highlighter';
import reactApart from './plugins/react-apart';

/** The docs site's own address. `static/CNAME` holds the same host for GitHub Pages. */
const SITE_URL = 'https://stratastorage-docs.aoneahsan.com';
const MARKETING_URL = platformHref('web');
const GITHUB_URL = 'https://github.com/aoneahsan/strata-storage';
const NPM_URL = platformHref('npm');

/** The release notes' route: the blog plugin's `routeBasePath` below, with its leading slash. */
const BLOG_PATH = '/blog';
const DOCS_VERSION = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version as string;
const RELEASE_CHANNEL = process.env.DOCS_RELEASE_CHANNEL === 'test' ? 'docs_test' : 'docs';
const RELEASE_ENDPOINT = 'https://ttehmrpntwcligdzehue.supabase.co/functions/v1/release-check';

/** Internal docs files that must never ship: excluded from the docs plugin and from `/llms-full.txt` alike. */
const INTERNAL_FILES = ['MANUAL-TASKS.md', 'PACKAGES.md', 'REPORTED-ISSUES.md', 'RESOLVED-ISSUES.md'];
/** Internal docs folders (search-console records, feature trackers): never pages, never in `/llms-full.txt`. */
const INTERNAL_DIRS = ['search-consoles', 'features'];

/** Each generated category index (an indexed URL, kept) → the docs folder it lists, for its sitemap lastmod. */
const CATEGORY_ROOTS = {
  '/category/api-reference': '/api',
  '/category/guides': '/guides',
  '/category/examples': '/examples',
  '/category/reference': '/reference',
};

/** Docusaurus builds one language at a time and names it here; `yarn start` without `--locale` is English. */
const LOCALE = process.env.DOCUSAURUS_CURRENT_LOCALE ?? SOURCE_LOCALE;
const BASE = LOCALE === SOURCE_LOCALE ? '/' : `/${LOCALE}/`;
const WORDS = readWords(__dirname, LOCALE);
/** The search's word splitting per language, always with English for the code terms. Urdu has none of its own: Arabic's letters cover it. */
const SEARCH_LANGUAGE: Readonly<Record<string, string>> = { 'zh-Hans': 'zh', hi: 'hi', es: 'es', ar: 'ar', fr: 'fr', 'pt-BR': 'pt', ru: 'ru', ja: 'ja', ur: 'ar' };
/** Scripts the reader's device may not carry get their own font, in that language's pages only. */
const SCRIPT_FONTS = ['zh-Hans', 'hi', 'ar', 'ja', 'ur'];

// Page counting. The ID comes from a git-ignored `.env` (see `.env.example`); without one nothing is counted.
try {
  process.loadEnvFile('.env');
} catch {
  // no .env: the site builds without page counting
}
const gaMeasurementId = process.env.GA_MEASUREMENT_ID?.trim() ?? '';

const config: Config = {
  title: 'Strata Storage',
  tagline: 'Zero-dependency universal storage for web, Android, and iOS — one unified API',
  favicon: 'img/favicon.svg',

  url: SITE_URL,
  baseUrl: '/',
  // A white-label docs build sets WHITE_LABEL_KEY; ours leaves it empty, so the licence check never runs here.
  customFields: { pageCount: { id: gaMeasurementId }, docsVersion: DOCS_VERSION, releaseChannel: RELEASE_CHANNEL, releaseEndpoint: RELEASE_ENDPOINT, whiteLabelKey: process.env.WHITE_LABEL_KEY?.trim() ?? '' },

  organizationName: 'aoneahsan',
  projectName: 'strata-storage-docs',

  future: { v4: true },

  // The build is the link checker: a broken link, anchor or route fails it.
  onBrokenLinks: 'throw',
  // The "did not load properly" banner carries a followed docusaurus.io link inside every page's HTML.
  baseUrlIssueBanner: false,
  onBrokenAnchors: 'throw',
  onDuplicateRoutes: 'throw',

  trailingSlash: true,

  i18n: {
    defaultLocale: SOURCE_LOCALE,
    // `DOCS_LANGUAGE=ar,ur yarn build` adds languages that are not released yet.
    locales: [...new Set([...RELEASED_LOCALES, ...(process.env.DOCS_LANGUAGE?.split(',') ?? [])])],
    // `baseUrl` is spelled out because each language is built alone (`plugins/build-languages.ts`), where Docusaurus would
    // otherwise put every one of them at `/`.
    localeConfigs: Object.fromEntries(LOCALES.map(({ code, name, dir }) =>
      [code, { label: name, direction: dir, htmlLang: code === SOURCE_LOCALE ? 'en-US' : code, baseUrl: code === SOURCE_LOCALE ? '/' : `/${code}/` }])),
  },

  markdown: {
    // Parse `.md` as CommonMark (not MDX) so TypeScript generics like `Map<K, V>` and `{ ... }` object literals in
    // prose don't break compilation.
    format: 'detect',
    hooks: {
      onBrokenMarkdownLinks: 'throw',
      onBrokenMarkdownImages: 'throw',
    },
  },

  presets: [
    [
      'classic',
      {
        docs: {
          path: './docs',
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
          editUrl: 'https://github.com/aoneahsan/strata-storage-docs/edit/main/',
          showLastUpdateTime: true,
          // The site speaks as the Strata Storage team, so no person's name is shown on a page.
          showLastUpdateAuthor: false,
          rehypePlugins: [[compareLinkPolicy, { locale: LOCALE }], [rtlNames, { locale: LOCALE }]],
          // Topics replace tags (SA-P32): no tag front matter and an empty tags file keep /tags/* from being generated.
          tags: 'tags.yml',
          onInlineTags: 'throw',
          // `exclude` REPLACES the plugin defaults, so the defaults are restated here.
          exclude: [
            '**/_*.{js,jsx,ts,tsx,md,mdx}',
            '**/_*/**',
            '**/*.test.{js,jsx,ts,tsx}',
            '**/__tests__/**',
            ...INTERNAL_FILES,
            ...INTERNAL_DIRS.map((dir) => `${dir}/**`),
          ],
        },
        blog: {
          path: 'blog',
          rehypePlugins: [[compareLinkPolicy, { locale: LOCALE }], [rtlNames, { locale: LOCALE }]],
          routeBasePath: 'blog',
          blogTitle: 'Strata Storage release notes',
          blogDescription: 'Every Strata Storage release note, newest first: what changed in each version, which fixes it carries, and any migration steps to take before you update.',
          // Every release on one page: a second page would repeat this one's title and description.
          postsPerPage: 'ALL',
          blogSidebarTitle: 'Recent releases',
          showReadingTime: false,
          // A post's last update comes from git: shown under the post, and its sitemap lastmod. No name is shown.
          showLastUpdateTime: true,
          showLastUpdateAuthor: false,
          // One team byline, written inline in each post: no authors.yml, so no /blog/authors page (SA-P32).
          onInlineAuthors: 'ignore',
          tags: 'tags.yml',
          onInlineTags: 'throw',
          onUntruncatedBlogPosts: 'throw',
          feedOptions: {
            type: ['rss', 'atom'],
            xslt: true,
            title: 'Strata Storage release notes',
            description: 'Every Strata Storage release, newest first.',
            copyright: 'Made by the Strata Storage team.',
            language: LOCALE === SOURCE_LOCALE ? 'en-US' : LOCALE,
          },
        },
        pages: { path: 'src/pages' },
        theme: {
          customCss: ['./src/css/custom.css', ...(SCRIPT_FONTS.includes(LOCALE) ? [`./src/css/scripts/${LOCALE}.css`] : [])],
        },
        sitemap: {
          // Every URL carries a truthful lastmod and nothing else: search engines ignore changefreq and priority.
          lastmod: 'date',
          changefreq: null,
          priority: null,
          filename: 'sitemap.xml',
          ignorePatterns: ['**/tags/**', '**/blog/archive/**', '**/blog/authors/**', '**/search', '**/search/**'],
          // A page git cannot date (the release list, a category index, /sitemap, /feed) takes the newest date it lists.
          createSitemapItems: async ({ defaultCreateSitemapItems, ...params }) =>
            withLastmod(await defaultCreateSitemapItems(params), BLOG_PATH, CATEGORY_ROOTS),
        },
      } satisfies Preset.Options,
    ],
  ],

  // `/sitemap` and `/feed` for people, `/feed.xml` beside `/sitemap.xml` for machines, `/llms-full.txt` for LLMs.
  clientModules: ['./src/clientModules/pageCount.ts', './src/clientModules/quietPrefetch.ts', './src/clientModules/layOutInTurns.ts'],
  plugins: [
    reactApart,
    noGlobalHighlighter,
    words, sitePages({ blogPath: BLOG_PATH }), llmsFull({ skipFiles: [...INTERNAL_FILES, ...INTERNAL_DIRS] }),
    // Retired tag and author pages keep working links (SA-P31/P32); plugins/seo-contract.ts checks every one.
    // They were English pages, so only the English build writes them.
    ...(LOCALE === SOURCE_LOCALE ? [['@docusaurus/plugin-client-redirects', { redirects: removedPaths.redirects }] as [string, object]] : []),
  ],

  themes: [
    [
      '@easyops-cn/docusaurus-search-local',
      {
        hashed: true,
        language: LOCALE === SOURCE_LOCALE ? ['en'] : ['en', SEARCH_LANGUAGE[LOCALE]],
        indexDocs: true,
        indexBlog: true,
        indexPages: false,
        docsRouteBasePath: '/',
        blogRouteBasePath: '/blog',
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
        searchResultLimits: 8,
        searchResultContextMaxLength: 60,
      },
    ],
  ],

  // 🔴 Never a canonical here: the theme emits one per route, and a global one doubles every page's (SA-P01).
  headTags: [
    { tagName: 'meta', attributes: { name: 'yandex-verification', content: 'bfb02722189028cf' } },
    {
      tagName: 'script',
      attributes: { type: 'application/ld+json' },
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        // One entity graph on every page, the same Person and Zaions nodes the website and every other product
        // carry (values from src/data/owner-profile.json, vendored from the central owner profile).
        '@graph': [
          {
            '@type': 'Person',
            '@id': 'https://aoneahsan.com/#person',
            name: owner.person.name,
            alternateName: owner.person.alternateName,
            url: owner.person.url,
            jobTitle: owner.person.jobTitle,
            sameAs: owner.person.sameAs,
            worksFor: { '@id': 'https://zaions.com/#organization' },
          },
          {
            '@type': 'Organization',
            '@id': 'https://zaions.com/#organization',
            name: owner.organization.name,
            alternateName: owner.organization.alternateName,
            url: owner.organization.url,
            logo: owner.organization.logo,
            sameAs: owner.organization.sameAs,
            founder: { '@id': 'https://aoneahsan.com/#person' },
          },
          {
            '@type': 'WebSite',
            '@id': `${SITE_URL}/#website`,
            url: `${SITE_URL}/`,
            name: WORDS.graph.website,
            description: WORDS.graph.websiteDescription,
            publisher: { '@id': 'https://zaions.com/#organization' },
            creator: { '@id': 'https://aoneahsan.com/#person' },
            inLanguage: RELEASED_LOCALES.length > 1 ? [...RELEASED_LOCALES] : SOURCE_LOCALE,
          },
          {
            '@type': 'SoftwareApplication',
            '@id': `${MARKETING_URL}/#software`,
            name: 'Strata Storage',
            url: `${MARKETING_URL}/`,
            applicationCategory: 'DeveloperApplication',
            operatingSystem: WORDS.graph.platforms,
            downloadUrl: NPM_URL,
            license: 'https://opensource.org/license/mit',
            isAccessibleForFree: true,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', url: NPM_URL, description: WORDS.graph.offer },
            author: { '@id': 'https://aoneahsan.com/#person' },
            publisher: { '@id': 'https://zaions.com/#organization' },
          },
          {
            '@type': 'SoftwareSourceCode',
            '@id': `${SITE_URL}/#software`,
            name: 'Strata Storage',
            description: WORDS.graph.source,
            codeRepository: GITHUB_URL,
            programmingLanguage: ['TypeScript', 'Swift', 'Java'],
            runtimePlatform: ['Web', 'Android', 'iOS', 'Capacitor'],
            license: 'https://opensource.org/license/mit',
            author: { '@id': 'https://aoneahsan.com/#person' },
            publisher: { '@id': 'https://zaions.com/#organization' },
            targetProduct: { '@id': `${MARKETING_URL}/#software` },
            url: NPM_URL,
            sameAs: [GITHUB_URL, NPM_URL],
            keywords:
              'storage, capacitor, ionic, react, vue, angular, localStorage, indexedDB, sqlite, keychain, preferences, zero-dependencies, cross-platform',
          },
        ],
      }),
    },
  ],

  themeConfig: {
    image: 'img/social-card.png',
    metadata: [
      {
        name: 'keywords',
        content:
          `strata storage, capacitor storage, indexeddb, sqlite, keychain, cross-platform storage, ${owner.keywords}`,
      },
      { name: 'author', content: 'Ahsan Mahmood (aoneahsan)' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { property: 'og:type', content: 'website' },
    ],
    colorMode: {
      defaultMode: 'light',
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'Strata Storage',
      logo: {
        alt: 'Strata Storage logo',
        src: 'img/logo.svg',
        srcDark: 'img/logo-dark.svg',
        // The mark is square and Infima draws it 2rem tall; stating the size lets the browser reserve the box.
        width: 32,
        height: 32,
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'tutorialSidebar',
          position: 'left',
          label: 'Documentation',
        },
        { to: '/quick-start', label: 'Quick Start', position: 'left' },
        { to: '/api', label: 'API', position: 'left' },
        { to: BLOG_PATH, label: 'Releases', position: 'left' },
        { to: '/ai', label: 'For AI', position: 'left' },
        {
          type: 'dropdown',
          label: 'Get Strata Storage',
          position: 'right',
          items: [
            ...OTHER_PLATFORMS.map((platform) => ({ label: WORDS.platforms[platform.id].name, href: websiteAddress(platform.href, LOCALE) })),
            { label: 'All apps', to: '/apps' },
          ],
        },
        { type: 'custom-language', position: 'right' },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Get Strata Storage',
          items: [
            ...OTHER_PLATFORMS.map((platform) => ({ label: WORDS.platforms[platform.id].name, href: websiteAddress(platform.href, LOCALE) })),
            { label: 'All apps', to: '/apps' },
          ],
        },
        {
          title: 'Docs',
          items: [
            { label: 'Introduction', to: '/' },
            { label: 'Installation', to: '/installation' },
            { label: 'Quick Start', to: '/quick-start' },
            { label: 'API Reference', to: '/api' },
            { label: 'For AI Agents', to: '/ai' },
            { label: 'White-label & licensing', to: '/white-label/overview' },
          ],
        },
        {
          title: 'Support',
          items: [
            { label: 'Strata Storage website', href: websiteAddress(`${MARKETING_URL}/`, LOCALE) },
            { label: 'Is it free? Supporter licence', href: websiteAddress(`${MARKETING_URL}/pricing`, LOCALE) },
            { label: 'Contact / Support', href: websiteAddress(`${MARKETING_URL}/contact`, LOCALE) },
            { label: 'Email', href: 'mailto:aoneahsan@gmail.com' },
            { label: 'GitHub issues', href: `${GITHUB_URL}/issues` },
          ],
        },
        {
          title: 'Site',
          // Files written after the pages are built (feeds, sitemap, llms.txt) are invisible to the link checker, so
          // they use `pathname://`, which links to the file as it is without routing. The last two exist once, at the root.
          items: [
            { label: 'Release notes', to: BLOG_PATH },
            { label: 'Feed', to: '/feed' },
            { label: 'Sitemap', to: '/sitemap' },
            { label: 'feed.xml', href: `pathname://${BASE}feed.xml` },
            { label: 'sitemap.xml', href: 'pathname:///sitemap.xml', autoAddBaseUrl: false },
            { label: 'llms.txt', href: 'pathname:///llms.txt', autoAddBaseUrl: false },
          ],
        },
        {
          title: 'More',
          items: [
            { label: 'npm', href: NPM_URL },
            { label: 'GitHub', href: GITHUB_URL },
            { label: 'More from Zaions', to: '/ecosystem/' },
            { label: 'About the developer', to: '/about-developer/' },
            { label: 'Ahsan Mahmood', href: 'https://aoneahsan.com/' },
            { label: 'The Strata Storage project page', href: 'https://aoneahsan.com/projects/com.aoneahsan.stratastorage' },
          ],
        },
      ],
      copyright: `Strata Storage — developed with love by the Zaions team · © ${new Date().getFullYear()} Strata Storage · Built with Docusaurus`,
    },
    prism: {
      theme: lightCode,
      darkTheme: darkCode,
      additionalLanguages: ['swift', 'kotlin', 'java', 'bash', 'json'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
