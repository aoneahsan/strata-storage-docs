/**
 * Compares a language in `i18n/<code>/` with the English it translates. `yarn build` runs it for every released language
 * and stops on a gap; a translator runs it for one: `yarn i18n:check ar`.
 *
 * - Labels (`code.json`, menus, categories, blog options) and `words.json`: every text is there, keeps its placeholders,
 *   tags and numbers, and isn't still English.
 * - Pages: every page is there with the same front matter keys, headings, code blocks, tables and links, and has every
 *   number the English has.
 * - `sources.json` remembers which English each page was translated from, so an English change shows up here until the
 *   translation follows. `yarn i18n:check ar --accept` writes it, and gives each heading the English heading's id, so
 *   links to a section work in every language.
 *
 * `docusaurus write-translations --locale en` runs first and leaves the English labels in `i18n/en`, removed at the end.
 * `--labels=<folder>` reads a copy of them instead, so several languages can be checked at the same time.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSlugger } from '@docusaurus/utils';
import { RELEASED_LOCALES, SOURCE_LOCALE } from '../src/i18n/locales.ts';

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...parts: string[]): string => path.join(siteDir, ...parts);
const config = readFileSync(at('docusaurus.config.ts'), 'utf8');
const quoted = (name: string): string[] => [...(new RegExp(`const ${name} = \\[([^\\]]*)\\]`).exec(config)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
const internal = new Set([...quoted('INTERNAL_FILES'), ...quoted('INTERNAL_DIRS')]);
const released = RELEASED_LOCALES.filter((code) => code !== SOURCE_LOCALE);
/** Names, code and addresses that read the same in every language. */
const same = JSON.parse(readFileSync(at('src/i18n/same-in.json'), 'utf8')) as { texts: string[]; patterns: string[]; locales: Record<string, string[]> };
let language = '';
const isSame = (text: string): boolean => !/\p{L}{2}/u.test(text) || same.texts.includes(text) || (same.locales[language] ?? []).includes(text) || same.patterns.some((pattern) => new RegExp(`^(?:${pattern})$`).test(text));

const args = process.argv.slice(2);
const copied = args.find((arg) => arg.startsWith('--labels='))?.slice('--labels='.length);
const labels = copied ? path.resolve(copied) : at('i18n/en');

const problems: string[] = [];
const sorted = (text: string, pattern: RegExp): string => [...text.matchAll(pattern)].map((m) => m[0]).sort().join(' ');
/** In a right-to-left sentence the sign of a name such as `@capacitor/preferences` jumps to its far end. U+200E before it holds the two together. */
const LOOSE_NAME = /(?:^|[^\w/.\u200E\u2068])@[a-z][\w-]*\//;

/** Between two Latin words an Arabic comma follows them left to right and lands on the wrong side. U+200F after it keeps it in the sentence. */
const STRAY_COMMA = /[A-Za-z0-9)»*_\]>]،(?= (?:[*_[(«"]|<\w+>)*[A-Za-z])/;
const PLACEHOLDER = /\{\w+\}/g;
const TAG = /<\/?\w+>/g;
const NUMBER = /\d+(?:\.\d+)*/g;
/** Every number in a text, whatever the language groups it with: 1,684 is 1.684 in Brazil and 1 684 in France, and 0,1 is 0.1. */
const numbers = (text: string): string =>
  sorted(text.replace(/(?<=\d)[,.\u00a0\u202f](?=\d{3}(?!\d))/g, '').replace(/(\d),(\d)/g, '$1.$2'), NUMBER);

/** Text without code and link targets, which keep their own direction. */
const readable = (text: string): string => text.replace(/`[^`]*`|\]\([^)]*\)|https?:\S+/g, ' ');

/** The English numbers a translation leaves out or changes. It may add some: July is 7月 in Chinese, and eleven can be 11. */
function lostNumbers(english: string, theirs: string): string[] {
  const left = theirs.split(' ');
  return english.split(' ').filter((number) => {
    const index = left.indexOf(number);
    if (index >= 0) left.splice(index, 1);
    return number !== '' && index < 0;
  });
}

function checkText(where: string, english: string, theirs: unknown): void {
  if (typeof theirs !== 'string' || theirs.trim() === '') return void problems.push(`${where}: missing`);
  if (STRAY_COMMA.test(theirs)) problems.push(`${where}: comma between two Latin words without U+200F after it`);
  if (/\p{Script=Arabic}/u.test(theirs) && LOOSE_NAME.test(readable(theirs))) problems.push(`${where}: package name without U+200E before its @`);
  if (theirs === english && !isSame(english)) problems.push(`${where}: still English, "${english.slice(0, 60)}"`);
  for (const [name, pattern] of [['placeholders', PLACEHOLDER], ['tags', TAG]] as const) {
    // A plural message repeats its placeholder once per form.
    const unique = (text: string): string => [...new Set(sorted(text, pattern).split(' '))].join(' ');
    const [a, b] = english.includes('|') ? [unique(english), unique(theirs)] : [sorted(english, pattern), sorted(theirs, pattern)];
    if (a !== b) problems.push(`${where}: ${name} differ (${a || 'none'} → ${b || 'none'})`);
  }
  const lost = english.includes('|') ? [] : lostNumbers(numbers(english), numbers(theirs));
  if (lost.length > 0) problems.push(`${where}: numbers missing (${lost.join(', ')})`);
}

function checkTree(where: string, english: unknown, theirs: unknown): void {
  if (typeof english === 'string') return checkText(where, english, theirs);
  const mine = english as Record<string, unknown>;
  const other = (theirs ?? {}) as Record<string, unknown>;
  for (const key of Object.keys(mine)) checkTree(`${where}.${key}`, mine[key], other[key]);
  for (const key of Object.keys(other)) if (!(key in mine)) problems.push(`${where}.${key}: not in English`);
}

const json = (file: string): Record<string, unknown> => (existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>) : {});

function checkLabels(code: string, file: string): void {
  const english = json(path.join(labels, file)) as Record<string, { message: string }>;
  const theirs = json(at('i18n', code, file)) as Record<string, { message?: string }>;
  const themed = json(at('node_modules/@docusaurus/theme-translations/locales', code, 'theme-common.json')) as Record<string, string>;
  for (const [key, { message }] of Object.entries(english)) {
    // What Docusaurus already says in this language needs no copy here.
    if (!(key in theirs) && key in themed) continue;
    checkText(`${file} ${key}`, message, theirs[key]?.message);
  }
  for (const key of Object.keys(theirs)) if (!(key in english)) problems.push(`${file} ${key}: not in English`);
}

interface Page { front: Map<string, string>; prose: string[]; headings: { line: number; level: number; text: string; id: string }[]; code: string[]; inline: string; links: string; rows: string }

/** A page as the parts a translation must keep. */
function readPage(source: string): Page {
  const [, frontText = '', body = ''] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(source) ?? ['', '', source];
  const front = new Map([...frontText.matchAll(/^(\w+):[ \t]*(.*)$/gm)].map(([, key, value]) => [key, value.replace(/^["']|["']$/g, '')]));
  // A post's byline sits indented under `authors:`.
  for (const [, key, value] of frontText.matchAll(/^ +(?:- )?(name|title):[ \t]*(.*)$/gm)) front.set(`author ${key}`, value);
  const page: Page = { front, prose: [], headings: [], code: [], inline: '', links: '', rows: '' };
  const bodyStart = source.slice(0, source.length - body.length).split('\n').length - 1;
  const slugger = createSlugger();
  const prose: string[] = [];
  let fence: string | null = null;
  source.split('\n').forEach((text, line) => {
    const mark = /^\s*(`{3,}|~{3,})/.exec(text)?.[1];
    if (fence !== null) {
      if (mark?.startsWith(fence) && text.trim() === mark) { fence = null; return; }
      page.code[page.code.length - 1] += `${text}\n`;
      return;
    }
    if (mark) { fence = mark; page.code.push(`${text}\n`); return; }
    prose.push(text);
    const heading = /^(#{1,6})\s+(.*?)(?:\s*\{(?:\/\* )?#([\w-]+)(?: \*\/)?\})?\s*$/.exec(text);
    if (!heading || line < bodyStart) return;
    const plain = heading[2].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '');
    page.headings.push({ line, level: heading[1].length, text: heading[2], id: heading[3] ?? slugger.slug(plain) });
  });
  const text = prose.join('\n').replace(/^---\n[\s\S]*?\n---\n/, '');
  page.prose = text.split('\n').map((line) => line.replace(/\s*\{(?:\/\* )?#[\w-]+(?: \*\/)?\}\s*$/, '').trim());
  page.inline = [...new Set([...text.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]))].sort().join('\n');
  page.links = [...text.matchAll(/\]\(([^)\s]+)/g), ...text.matchAll(/(?:href|to)="([^"]+)"/g)].map((m) => m[1]).sort().join('\n');
  page.rows = [...text.matchAll(/^\|.*$/gm)].map((m) => (m[0].match(/(?<!\\)\|/g) ?? []).length).join(' ');
  return page;
}

/** Front matter a reader sees; every other field is copied as it is. */
const READ = new Set(['title', 'description', 'sidebar_label', 'pagination_label', 'author name', 'author title']);

/** The numbers a reader sees: titles, descriptions and text, without code, link targets, tags and heading ids. */
const pageNumbers = (page: Page): string =>
  numbers([...[...READ].map((key) => page.front.get(key) ?? ''), ...page.prose].join('\n').replace(/`[^`\n]*`|\]\([^)]*\)|<[^>]+>|https?:\S+/g, ' '));

function firstDifference(a: string, b: string): string {
  const [mine, other] = [a.split('\n'), b.split('\n')];
  const lost = mine.filter((item) => !other.includes(item));
  const added = other.filter((item) => !mine.includes(item));
  return `${mine.length} → ${other.length}${lost.length ? `, without ${lost.slice(0, 4).join(' · ')}` : ''}${added.length ? `, with ${added.slice(0, 4).join(' · ')}` : ''}`;
}

function checkPage(name: string, english: Page, theirs: Page): void {
  for (const [key, value] of english.front) {
    const other = theirs.front.get(key);
    if (other === undefined) problems.push(`${name}: front matter without ${key}`);
    else if (READ.has(key) ? other === value && !isSame(value) : other !== value) problems.push(`${name}: front matter ${key} ${READ.has(key) ? 'is still English' : 'changed'}`);
  }
  if (english.headings.map((h) => h.level).join() !== theirs.headings.map((h) => h.level).join()) problems.push(`${name}: headings differ (${english.headings.length} → ${theirs.headings.length})`);
  if (english.code.length !== theirs.code.length) problems.push(`${name}: ${english.code.length} code blocks → ${theirs.code.length}`);
  else english.code.forEach((block, index) => { if (block !== theirs.code[index]) problems.push(`${name}: code block ${index + 1} changed`); });
  if (english.inline !== theirs.inline) problems.push(`${name}: code in the text differs (${firstDifference(english.inline, theirs.inline)})`);
  if (english.links !== theirs.links) problems.push(`${name}: links differ (${firstDifference(english.links, theirs.links)})`);
  const untouched = english.prose.filter((line) => theirs.prose.includes(line) && !isSame(line) && (line.replace(/`[^`]*`|\]\([^)]*\)|<[^>]+>|https?:\S+/g, ' ').match(/\p{L}{3,}/gu) ?? []).length > 5);
  if (untouched.length > 0) problems.push(`${name}: ${untouched.length} line(s) still English, "${untouched[0].slice(0, 70)}"`);
  const lost = lostNumbers(pageNumbers(english), pageNumbers(theirs));
  if (lost.length > 0) problems.push(`${name}: numbers missing (${lost.slice(0, 8).join(', ')})`);
  if (english.rows !== theirs.rows) problems.push(`${name}: tables differ`);
  const rtl = theirs.prose.some((line) => /\p{Script=Arabic}/u.test(line));
  const loose = rtl && [...theirs.front.values(), ...theirs.prose].find((line) => !line.startsWith('import ') && LOOSE_NAME.test(readable(line)));
  if (loose) problems.push(`${name}: package name without U+200E before its @: "${loose.slice(0, 60)}"`);
  const comma = [...theirs.front.values(), ...theirs.prose].find((line) => STRAY_COMMA.test(line));
  if (comma) problems.push(`${name}: comma between two Latin words without U+200F after it: "${comma.slice(0, 60)}"`);
  // Markdown can't close bold between full-width punctuation and a letter, so the reader would see the asterisks.
  const open = theirs.prose.find((line) => line.replace(/`[^`]*`/g, 'x').split('**').some((part, index, parts) =>
    index % 2 === 1 && index < parts.length - 1 && /[。、！？：；）」』]$/.test(part) && /^\p{L}/u.test(parts[index + 1])));
  if (open) problems.push(`${name}: bold ends after punctuation, put the mark outside: "${open.slice(0, 40)}"`);
}

const pagesIn = (dir: string): string[] => (readdirSync(at(dir), { recursive: true }) as string[])
  .filter((name) => /\.mdx?$/.test(name) && !internal.has(name.split(path.sep)[0]) && !name.split(path.sep).some((part) => part.startsWith('_'))).sort();
const hash = (text: string): string => createHash('sha256').update(text).digest('hex').slice(0, 16);

function check(code: string, accept: boolean): void {
  language = code;
  checkTree('words.json', json(at('src/words/en.json')), json(at('i18n', code, 'words.json')));
  for (const file of (readdirSync(labels, { recursive: true }) as string[]).filter((name) => name.endsWith('.json'))) checkLabels(code, file);
  const sourcesFile = at('i18n', code, 'sources.json');
  const sources = json(sourcesFile) as Record<string, string>;
  const now: Record<string, string> = {};
  for (const [dir, folder] of [['docs', 'docusaurus-plugin-content-docs/current'], ['blog', 'docusaurus-plugin-content-blog']]) {
    for (const name of pagesIn(dir)) {
      const page = `${dir}/${name}`;
      const file = at('i18n', code, folder, name);
      if (!existsSync(file)) { problems.push(`${page}: missing`); continue; }
      const source = readFileSync(at(dir, name), 'utf8');
      const theirs = readFileSync(file, 'utf8');
      const [english, translated] = [readPage(source), readPage(theirs)];
      const before = problems.length;
      checkPage(page, english, translated);
      now[page] = accept && problems.length > before ? '' : hash(source);
      if (accept && problems.length === before) {
        const lines = theirs.split('\n');
        translated.headings.forEach(({ line, level, text }, index) => { if (level > 1) lines[line] = `${'#'.repeat(level)} ${text} ${name.endsWith('.mdx') ? `{/* #${english.headings[index].id} */}` : `{#${english.headings[index].id}}`}`; });
        writeFileSync(file, lines.join('\n'));
      } else if (!accept && sources[page] !== now[page]) problems.push(`${page}: ${sources[page] ? 'the English changed after this translation' : 'not accepted yet (--accept)'}`);
    }
    for (const name of existsSync(at('i18n', code, folder)) ? (readdirSync(at('i18n', code, folder), { recursive: true }) as string[]).filter((file) => /\.mdx?$/.test(file)) : []) {
      if (!existsSync(at(dir, name))) problems.push(`${dir}/${name}: not in English`);
    }
  }
  if (accept) writeFileSync(sourcesFile, `${JSON.stringify(Object.fromEntries(Object.entries(now).filter(([, value]) => value !== '')), null, 2)}\n`);
}

const codes = args.filter((arg) => !arg.startsWith('--'));
for (const code of codes.length > 0 ? codes : released) {
  const before = problems.length;
  check(code, args.includes('--accept'));
  for (let index = before; index < problems.length; index += 1) problems[index] = `${code}: ${problems[index]}`;
}
if (!copied) rmSync(labels, { recursive: true, force: true });
if (problems.length > 0) {
  process.stderr.write(`i18n: ${problems.length} problem(s)\n${problems.slice(0, copied ? undefined : 120).join('\n')}\n`);
  process.exit(1);
}
process.stdout.write(`i18n: ${(codes.length > 0 ? codes : released).join(', ') || 'English only'}: nothing missing\n`);
