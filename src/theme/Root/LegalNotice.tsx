import React, { useEffect, useRef, useState } from 'react';
import Translate, { translate } from '@docusaurus/Translate';
import { useLocation } from '@docusaurus/router';
import { defineStorage } from 'strata-storage';
import { websiteAddress } from '@site/src/i18n/locales';
import { useSite } from '@site/src/i18n/useSite';
import { afterQuietStart } from '@site/src/clientModules/quietStart';

const SITE = 'https://stratastorage.aoneahsan.com';
const KEY = 'legal-notice-seen';
const STAYS_MS = 10_000;
const storage = defineStorage({ namespace: 'strata-storage-docs', keyPrefix: false, defaultStorages: ['localStorage', 'memory'] });
const local = { storage: 'localStorage' as const };

/** Marks the browser as told, and says whether this is its first time. One that can't be read is never told twice. */
function firstTimeHere(): boolean {
  try {
    if (storage.getSync<boolean>(KEY, local) === true) return false;
    storage.setSync(KEY, true, local);
    return true;
  } catch { return false; }
}

/** The first-visit line: one sentence about the terms, one about counting pages. Ten seconds, once per browser. */
export default function LegalNotice(): React.ReactNode {
  const { pathname } = useLocation();
  const { locale } = useSite();
  const [showing, setShowing] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  // The search page is a task in hand; the line waits for the next page.
  const waits = /^(?:\/[a-z]{2}(?:-[A-Za-z]+)?)?\/search(?:\/|$)/.test(pathname);

  useEffect(() => {
    if (waits) return;
    let active = true;
    void afterQuietStart().then(() => {
      if (active && !document.querySelector('.docs-release-notice, .docs-release-gate') && firstTimeHere()) setShowing(true);
    });
    return () => { active = false; };
  }, [waits]);

  useEffect(() => {
    if (!showing) return;
    const close = () => setShowing(false);
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    timer.current = window.setTimeout(close, STAYS_MS);
    window.addEventListener('keydown', onKeyDown);
    return () => { window.clearTimeout(timer.current); window.removeEventListener('keydown', onKeyDown); };
  }, [showing]);

  const hold = () => window.clearTimeout(timer.current);
  const release = () => { hold(); timer.current = window.setTimeout(() => setShowing(false), STAYS_MS); };

  return (
    <div className="legal-notice" role="status" aria-live="polite">
      {showing && (
        <div className="legal-notice-bar" onMouseEnter={hold} onMouseLeave={release} onFocus={hold}
          onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) release(); }}>
          <p>
            <Translate id="docs.legalNotice.body" values={{
              privacy: <a href={websiteAddress(`${SITE}/privacy`, locale)}>{translate({ id: 'docs.legalNotice.privacy', message: 'Privacy Policy' })}</a>,
              terms: <a href={websiteAddress(`${SITE}/terms`, locale)}>{translate({ id: 'docs.legalNotice.terms', message: 'Terms of Service' })}</a>,
            }}>
              {'By using the Strata Storage docs, you agree to our {privacy} and {terms}. We count page views to see which guides help.'}
            </Translate>
          </p>
          <button type="button" className="button button--secondary" onClick={() => setShowing(false)}>
            <Translate id="docs.legalNotice.okay">Okay</Translate>
          </button>
        </div>
      )}
    </div>
  );
}
