/** What counts as a reader starting to use the page. Never `scroll`: a link to a section scrolls by itself. */
const FIRST_TOUCH = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

/** How long a page nobody has touched is left alone after it has loaded. */
const QUIET_MS = 8_000;

let quiet: Promise<void> | null = null;

/**
 * Settles at the first touch, key or wheel turn, when the tab is hidden, or 8 seconds after the page has loaded,
 * whichever comes first. Work the reader is not waiting for starts here, so it never competes with the page opening.
 */
export function afterQuietStart(): Promise<void> {
  quiet ??= new Promise((resolve) => {
    const release = (): void => {
      for (const name of FIRST_TOUCH) window.removeEventListener(name, release, true);
      document.removeEventListener('visibilitychange', onHidden);
      resolve();
    };
    const onHidden = (): void => {
      if (document.visibilityState === 'hidden') release();
    };
    for (const name of FIRST_TOUCH)
      window.addEventListener(name, release, { capture: true, passive: true });
    document.addEventListener('visibilitychange', onHidden);
    const count = (): void => void window.setTimeout(release, QUIET_MS);
    if (document.readyState === 'complete') count();
    else window.addEventListener('load', count, { once: true });
  });
  return quiet;
}
