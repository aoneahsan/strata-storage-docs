/**
 * `/about-developer/` on the docs site: who builds Strata Storage, his brief, and the dated release record
 * (aoneahsan-cccs-about-developer). The brief comes only from `strata-storage-root/docs/OWNER-VISION.md`
 * (owner, 2026-11-07); each journey row keeps its source for the next editor and never prints it.
 */

/** The day these words last changed: the printed date, `dateModified` and the sitemap lastmod. */
export const ABOUT_DEVELOPER_UPDATED = '2026-12-24';

export interface Milestone { date: string; tag: string; title: string; body: string; source: string }

export const JOURNEY: readonly Milestone[] = [
  { date: '2025-07-31', tag: '1.0.0', title: 'First publish', body: 'strata-storage reaches npm, and five more minor versions follow the same day.', source: 'npm time 1.0.0 2025-07-31T07:33Z; 1.1.0 to 1.5.0 the same day' },
  { date: '2025-08-03', tag: '2.0.0', title: 'Nothing at runtime', body: 'The 2.x line starts with a core that has no runtime dependencies. It still has none.', source: 'npm time 2.0.0 2025-08-03T08:17Z; CHANGELOG [2.0.0]' },
  { date: '2026-05-26', tag: '2.5.0', title: 'defineStorage() and the sync API', body: 'One instance you can import anywhere without a Provider, plus getSync() and setSync().', source: 'CHANGELOG [2.5.0] 2026-05-26; npm time 2.5.0' },
  { date: '2026-06-27', tag: '2.8.0', title: 'Public on GitHub, under MIT', body: 'The source goes public and the licence moves from Apache-2.0 to MIT.', source: 'strata-storage 5560f7f 2026-06-27; CHANGELOG [2.8.0]; npm time 2.8.0' },
  { date: '2026-07-25', tag: 'docs', title: 'This site', body: 'The documentation leaves the package repository and becomes this Docusaurus site.', source: 'strata-storage-docs c924f77 2026-07-25 12:43 +05:00' },
  { date: '2026-09-01', tag: '3.0.0', title: 'The strata: prefix', body: 'Web keys are written under strata:, and pre-3.0 keys migrate on their first read.', source: 'CHANGELOG [3.0.0] 2026-09-01; npm time 3.0.0' },
  { date: '2026-11-02', tag: 'website', title: 'The website, rebuilt', body: 'stratastorage.aoneahsan.com goes live on Cloudflare Pages in its rebuilt form.', source: 'root DECISIONS-LOG OD-038 2026-11-02; website df2ac80, 9178c37' },
  { date: '2026-12-01', tag: '4.0.0', title: 'Capacitor 9', body: 'The native plugin needs Capacitor 9, Android API 26 or newer and iOS 16 or newer.', source: 'CHANGELOG [4.0.0] 2026-12-01; npm time 4.0.0' },
  { date: '2026-12-03', tag: '4.0.1', title: 'Toolchain upkeep', body: 'Newer Android build tools; the API and data formats are unchanged.', source: 'CHANGELOG [4.0.1] 2026-12-03; npm time 4.0.1' },
  { date: '2026-12-24', tag: '5.0.0', title: 'A failed read throws', body: 'A read that fails now throws, where it used to answer null. Android keys live in the Android Keystore.', source: 'CHANGELOG [5.0.0] 2026-12-24; npm time 5.0.0' },
];

/** His other pages. All ours, so every link is followed. */
export const ELSEWHERE: readonly { href: string; label: string; line: string }[] = [
  { href: 'https://stratastorage.aoneahsan.com/ecosystem', label: 'Products from Zaions', line: 'Native Update, Capacitor Auth Manager and his apps.' },
  { href: 'https://aoneahsan.com/projects', label: 'aoneahsan.com/projects', line: 'His project list.' },
  { href: 'https://aoneahsan.com/projects/com.aoneahsan.stratastorage', label: 'Strata Storage on aoneahsan.com', line: 'The portfolio entry for this package.' },
  { href: 'https://zaions.com/', label: 'zaions.com', line: 'Where his apps and packages are published.' },
  { href: 'https://github.com/aoneahsan/', label: 'github.com/aoneahsan', line: 'The package source and his other public code.' },
  { href: 'https://www.linkedin.com/in/aoneahsan', label: 'LinkedIn', line: 'His professional profile.' },
];
