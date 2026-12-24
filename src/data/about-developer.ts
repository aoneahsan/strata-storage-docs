/**
 * `/about-developer/` on the docs site: who builds Strata Storage, his brief, and the dated release record
 * (aoneahsan-cccs-about-developer). The brief comes only from `strata-storage-root/docs/OWNER-VISION.md`
 * (owner, 2026-11-07); each journey row keeps its source for the next editor and never prints it.
 * The words are `about`, `journey` and `elsewhere` in `src/words/en.json`.
 */

/** The day these words last changed: the printed date, `dateModified` and the sitemap lastmod. */
export const ABOUT_DEVELOPER_UPDATED = '2026-12-24';

export interface Milestone { date: string; tag: string; source: string }

export const JOURNEY: readonly Milestone[] = [
  { date: '2025-07-31', tag: '1.0.0', source: 'npm time 1.0.0 2025-07-31T07:33Z; 1.1.0 to 1.5.0 the same day' },
  { date: '2025-08-03', tag: '2.0.0', source: 'npm time 2.0.0 2025-08-03T08:17Z; CHANGELOG [2.0.0]' },
  { date: '2026-05-26', tag: '2.5.0', source: 'CHANGELOG [2.5.0] 2026-05-26; npm time 2.5.0' },
  { date: '2026-06-27', tag: '2.8.0', source: 'strata-storage 5560f7f 2026-06-27; CHANGELOG [2.8.0]; npm time 2.8.0' },
  { date: '2026-07-25', tag: 'docs', source: 'strata-storage-docs c924f77 2026-07-25 12:43 +05:00' },
  { date: '2026-09-01', tag: '3.0.0', source: 'CHANGELOG [3.0.0] 2026-09-01; npm time 3.0.0' },
  { date: '2026-11-02', tag: 'website', source: 'root DECISIONS-LOG OD-038 2026-11-02; website df2ac80, 9178c37' },
  { date: '2026-12-01', tag: '4.0.0', source: 'CHANGELOG [4.0.0] 2026-12-01; npm time 4.0.0' },
  { date: '2026-12-03', tag: '4.0.1', source: 'CHANGELOG [4.0.1] 2026-12-03; npm time 4.0.1' },
  { date: '2026-12-24', tag: '5.0.0', source: 'CHANGELOG [5.0.0] 2026-12-24; npm time 5.0.0' },
];

/** His other pages. All ours, so every link is followed. */
export const ELSEWHERE = [
  { id: 'ecosystem', href: 'https://stratastorage.aoneahsan.com/ecosystem' },
  { id: 'projects', href: 'https://aoneahsan.com/projects' },
  { id: 'project', href: 'https://aoneahsan.com/projects/com.aoneahsan.stratastorage' },
  { id: 'zaions', href: 'https://zaions.com/' },
  { id: 'github', href: 'https://github.com/aoneahsan/' },
  { id: 'linkedin', href: 'https://www.linkedin.com/in/aoneahsan' },
] as const;
