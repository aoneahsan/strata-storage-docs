/** What custom.css keeps out of the first layout. */
const LATER = '.markdown > :nth-child(n + 8), [data-later]';
const DONE = 'data-laid-out';
/** The longest one turn may take, in ms, so it never holds up a tap. */
const TURN_MS = 6;

/** Safari has no `requestIdleCallback`; a short wait does the same job there. */
function whenIdle(run: () => void): void {
  if ('requestIdleCallback' in window) window.requestIdleCallback(run, {timeout: 1000});
  else setTimeout(run, 50);
}

/**
 * Gives the lower blocks of the first page their real heights in turns, each in an idle moment after the page has loaded.
 *
 * A block holds a guessed height until then, so a link to a section further down would land in the wrong place. A press on
 * such a link therefore lays out the rest at once: this listener runs before the link's own. An address that already
 * names a section never waits (`:has(:target)` in custom.css), and pages opened afterwards are laid out whole.
 */
if (typeof document !== 'undefined') {
  const root = document.documentElement;
  const onClick = (event: MouseEvent): void => {
    if (event.target instanceof Element && event.target.closest('a[href*="#"]')) finish();
  };
  const finish = (): void => {
    root.setAttribute(DONE, 'whole');
    document.removeEventListener('click', onClick, true);
  };
  document.addEventListener('click', onClick, true);

  const start = (): void => {
    const waiting = [...document.querySelectorAll<HTMLElement>(LATER)];
    const turn = (): void => {
      if (root.hasAttribute(DONE)) return;
      const from = performance.now();
      do {
        const block = waiting.shift();
        if (!block) {
          finish();
          return;
        }
        block.setAttribute(DONE, '');
        // Reading the height lays out this one block now, so the turns never add up to one long task.
        block.getBoundingClientRect();
      } while (performance.now() - from < TURN_MS);
      whenIdle(turn);
    };
    whenIdle(turn);
  };
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, {once: true});
}

export {};
