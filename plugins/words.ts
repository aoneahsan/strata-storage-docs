import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { LoadContext, Plugin } from '@docusaurus/types';
import type english from '../src/words/en.json';

export type Words = typeof english;

/** The words of the pages written in code, for one language: `src/words/en.json` or `i18n/<code>/words.json`. */
export function wordsFile(siteDir: string, locale: string): string {
  const file = locale === 'en' ? path.join(siteDir, 'src/words/en.json') : path.join(siteDir, 'i18n', locale, 'words.json');
  if (!existsSync(file)) throw new Error(`words: ${file} is missing`);
  return file;
}
export const readWords = (siteDir: string, locale: string): Words => JSON.parse(readFileSync(wordsFile(siteDir, locale), 'utf8')) as Words;

/** Points `@words` at the language being built, so a page downloads one language's words and no other. */
export default function words(context: LoadContext): Plugin {
  const file = wordsFile(context.siteDir, context.i18n.currentLocale);
  return {
    name: 'words',
    getPathsToWatch: () => [file],
    configureWebpack: () => ({ resolve: { alias: { '@words': file } } }),
  };
}
