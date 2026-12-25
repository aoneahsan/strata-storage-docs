/**
 * The docs' languages, in the order the language list shows them; the same ten as the website. The config, the build
 * plugins and the pages read this file, so it imports nothing.
 */
export const LOCALES = [
  { code: 'en', name: 'English', dir: 'ltr', format: 'en-GB' },
  { code: 'zh-Hans', name: '简体中文', dir: 'ltr', format: 'zh-Hans-CN' },
  { code: 'hi', name: 'हिन्दी', dir: 'ltr', format: 'hi-IN-u-nu-latn' },
  { code: 'es', name: 'Español', dir: 'ltr', format: 'es-419' },
  { code: 'ar', name: 'العربية', dir: 'rtl', format: 'ar-u-ca-gregory-nu-latn' },
  { code: 'fr', name: 'Français', dir: 'ltr', format: 'fr-FR' },
  { code: 'pt-BR', name: 'Português (Brasil)', dir: 'ltr', format: 'pt-BR' },
  { code: 'ru', name: 'Русский', dir: 'ltr', format: 'ru-RU' },
  { code: 'ja', name: '日本語', dir: 'ltr', format: 'ja-JP' },
  { code: 'ur', name: 'اردو', dir: 'rtl', format: 'ur-PK-u-ca-gregory-nu-latn' },
] as const;

export type LocaleCode = (typeof LOCALES)[number]['code'];
export const SOURCE_LOCALE = 'en';

/** The languages the site is built in. One joins when `yarn i18n:check` finds nothing missing in `i18n/<code>`. */
export const RELEASED_LOCALES: readonly LocaleCode[] = LOCALES.map((row) => row.code);

export const WEBSITE = 'https://stratastorage.aoneahsan.com';

/** A link to our website in the reader's language: it has every page in the same ten. Its files, and links elsewhere, stay as they are. */
export function websiteAddress(href: string, code: string): string {
  const rest = href.slice(WEBSITE.length);
  if (code === SOURCE_LOCALE || !href.startsWith(WEBSITE) || !/^(?:[/?#]|$)/.test(rest) || /^[^?#]*\.\w+$/.test(rest)) return href;
  return `${WEBSITE}/${code}${rest === '/' ? '' : rest}`;
}

export const localeRow = (code: string): (typeof LOCALES)[number] => LOCALES.find((row) => row.code === code) ?? LOCALES[0];

/** A day such as `2026-12-24` in a language's own words. */
export const dayIn = (iso: string, code: string, month: 'short' | 'long' = 'long'): string =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString(localeRow(code).format, { day: 'numeric', month, year: 'numeric', timeZone: 'UTC' });
