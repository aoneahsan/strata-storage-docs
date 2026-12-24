/**
 * `docusaurus build`, once per language and each in a process of its own. The search plugin picks its word rules once per
 * process, so in a shared one every language after English gets an index made with English rules, and Chinese stops.
 * English goes first: its build empties `build/`, and the others are written into folders inside it.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RELEASED_LOCALES, SOURCE_LOCALE } from '../src/i18n/locales.ts';

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cli = path.join(siteDir, 'node_modules/@docusaurus/core/bin/docusaurus.mjs');
/** Languages to add before their release: `DOCS_LANGUAGE=ar` or `ar,ur`. */
const extra = process.env.DOCS_LANGUAGE?.split(',') ?? [];

for (const locale of new Set<string>([SOURCE_LOCALE, ...RELEASED_LOCALES, ...extra])) {
  const { status } = spawnSync(process.execPath, ['--no-experimental-webstorage', cli, 'build', '--locale', locale], { cwd: siteDir, stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}
