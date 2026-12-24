import React, { useEffect, useRef, useState } from 'react';
import { translate } from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { useLocation } from '@docusaurus/router';
import { useAlternatePageUtils } from '@docusaurus/theme-common/internal';
import { localeRow } from '@site/src/i18n/locales';
import styles from './styles.module.css';

const GLOBE = 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18M3.6 9h16.8M3.6 15h16.8M12 3c5 5.4 5 12.6 0 18c-5-5.4-5-12.6 0-18';
const DOWN = 'M6 9l6 6l6-6';
const Icon = ({ path }: { readonly path: string }): React.ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d={path} /></svg>
);

/**
 * The language control: a globe in the header, a button with the language's name in the footer. Each opens the list of
 * languages, every one a link to this same page in that language. Nothing is drawn while the site speaks one language.
 */
export default function LanguageMenu({ place }: { readonly place: 'header' | 'footer' }): React.ReactElement | null {
  const { i18n } = useDocusaurusContext();
  const { search, hash } = useLocation();
  const { createUrl } = useAlternatePageUtils();
  const [open, setOpen] = useState(false);
  // The built page has no query or fragment, so both join the links once the list is opened.
  const kept = open ? search + hash : '';
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    box.current?.querySelector<HTMLAnchorElement>('[aria-current]')?.focus();
    const outside = (event: PointerEvent): void => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  if (i18n.locales.length < 2) return null;
  const { name } = localeRow(i18n.currentLocale);
  const label = place === 'footer'
    ? translate({ id: 'docs.language.current', message: 'Language: {language}' }, { language: name })
    : translate({ id: 'docs.language.label', message: 'Language' });

  const onKeyDown = (event: React.KeyboardEvent): void => {
    if (!open) return;
    if (event.key === 'Escape') { setOpen(false); button.current?.focus(); }
    const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (by === undefined) return;
    event.preventDefault();
    const links = [...(box.current?.querySelectorAll('a') ?? [])];
    links.at((links.indexOf(document.activeElement as HTMLAnchorElement) + by) % links.length)?.focus();
  };

  return (
    <div ref={box} className={`${styles.box} ${styles[place]}`} onKeyDown={onKeyDown}
      onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button ref={button} type="button" className={`clean-btn ${styles.button}`} aria-expanded={open} aria-label={label}
        title={place === 'header' ? label : undefined} onClick={() => setOpen(!open)}>
        <Icon path={GLOBE} />
        {place === 'footer' && <><span lang={i18n.currentLocale}>{name}</span><Icon path={DOWN} /></>}
      </button>
      <ul className={styles.list} hidden={!open}>
        {i18n.locales.map((code) => {
          const row = localeRow(code);
          return (
            <li key={code}>
              <a href={createUrl({ locale: code, fullyQualified: false }) + kept} lang={code} hrefLang={code}
                aria-current={code === i18n.currentLocale ? 'true' : undefined}><span dir={row.dir}>{row.name}</span></a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
