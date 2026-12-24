import useDocusaurusContext from '@docusaurus/useDocusaurusContext';

/** The language being read, its name for `inLanguage`, and an absolute address in it: `at('/ecosystem/')`. */
export function useSite(): { locale: string; lang: string; at: (path: string) => string } {
  const { siteConfig, i18n } = useDocusaurusContext();
  const base = siteConfig.url + siteConfig.baseUrl.replace(/\/$/, '');
  return { locale: i18n.currentLocale, lang: i18n.currentLocale, at: (path) => base + path };
}
