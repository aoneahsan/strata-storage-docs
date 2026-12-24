/**
 * Every place Strata Storage is released — the ONLY place a store or surface URL lives in this docs site
 * (standard aoneahsan-cccs-platform-links). Each surface passed its release proof on `verified`:
 * npm answers `npm view strata-storage version`, the website and this site answered 200.
 */
export type PlatformId = 'npm' | 'web' | 'docs';

export interface Platform {
  id: PlatformId;
  href: string;
  primary?: boolean;
  verified: string;
}

export const PLATFORMS: readonly Platform[] = [
  {id: 'npm', href: 'https://www.npmjs.com/package/strata-storage', primary: true, verified: '2026-12-24'},
  {id: 'web', href: 'https://stratastorage.aoneahsan.com', verified: '2026-12-24'},
  {id: 'docs', href: 'https://stratastorage-docs.aoneahsan.com', verified: '2026-12-24'},
];

/** This site is the docs surface. */
export const CURRENT_SURFACE: PlatformId = 'docs';
export const OTHER_PLATFORMS: readonly Platform[] = PLATFORMS.filter((platform) => platform.id !== CURRENT_SURFACE);
export function platformHref(id: PlatformId): string {
  const found = PLATFORMS.find((platform) => platform.id === id);
  if (!found) throw new Error(`Unknown platform: ${id}`);
  return found.href;
}
