/**
 * The docs home's FAQ, in order: where each answer links. The questions and answers are `faq` in `src/words/en.json`;
 * every answer restates `docs/reference/faq.md` or the package README.
 */
export const HOME_FAQ = [
  { id: 'free', href: 'https://stratastorage.aoneahsan.com/pricing' },
  { id: 'runtimes', href: '/api/adapters/' },
  { id: 'encryption', href: '/guides/features/encryption/' },
  { id: 'devices', href: '/guides/features/sync/' },
  { id: 'values', href: '/reference/faq/' },
] as const;
