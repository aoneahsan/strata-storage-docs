/**
 * The docs home's FAQ: one list that renders the visible questions and the FAQPage JSON-LD, so the two never
 * disagree. Every answer restates src/../docs/reference/faq.md or the package README; nothing here is new.
 */
export interface HomeQuestion { question: string; answer: string; href: string; link: string }

export const HOME_FAQ: readonly HomeQuestion[] = [
  {
    question: 'Is Strata Storage free?',
    answer: 'Yes. The npm package is MIT-licensed and free for any project, commercial ones included. The website lists an optional supporter licence for people who want to fund the work; nothing in the package needs it.',
    href: 'https://stratastorage.aoneahsan.com/pricing',
    link: 'What the supporter licence is',
  },
  {
    question: 'Which runtimes does it support?',
    answer: 'Browsers get memory, localStorage, sessionStorage, IndexedDB, cookies and a Cache-backed JSON adapter. Capacitor iOS and Android apps can register Preferences, Secure, SQLite and Filesystem adapters. React Native is not a supported native runtime, and Node or SSR code cannot assume browser globals exist.',
    href: '/api/adapters/',
    link: 'Compare the adapters',
  },
  {
    question: 'Is data encrypted by default?',
    answer: 'No. Encryption is configured on the instance and needs a password supplied by your app at write time. Never bundle a fixed password in browser JavaScript. The native Secure adapter uses the iOS Keychain or Android EncryptedSharedPreferences.',
    href: '/guides/features/encryption/',
    link: 'Read the encryption guide',
  },
  {
    question: 'Does a value written on one device appear on another?',
    answer: 'No. Every adapter stores values on the device that wrote them. Cross-tab sync can tell another browser tab about a change, but it is not cross-device sync and does not settle concurrent writes.',
    href: '/guides/features/sync/',
    link: 'How cross-tab sync works',
  },
  {
    question: 'What values can I store?',
    answer: 'JSON-serialisable values: strings, numbers, booleans, arrays, plain objects and null. Functions, symbols, undefined and circular references are not supported, and a Date comes back as a string.',
    href: '/reference/faq/',
    link: 'All frequently asked questions',
  },
];
