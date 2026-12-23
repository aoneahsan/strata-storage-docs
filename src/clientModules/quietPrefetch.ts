/**
 * Fetches the pages behind the links on screen one at a time, each in a quiet moment.
 *
 * Docusaurus asks for all of them in one go as soon as the page has started, and working out each link's files adds up:
 * about 100 ms on a slowed phone, while the reader is already trying to scroll. Pointing at a link still fetches its page
 * at once: that is `preload`, which this leaves alone.
 */
const waiting = new Set<string>();
let fetchPage: ((path: string) => unknown) | null = null;

function next(): void {
  const [path] = waiting;
  if (path === undefined) return;
  waiting.delete(path);
  void fetchPage?.(path);
  if (waiting.size > 0) whenQuiet();
}

function whenQuiet(): void {
  // Safari has no requestIdleCallback.
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(next);
  else window.setTimeout(next, 200);
}

/** Runs before the links on the first page start watching the screen. */
export function onRouteDidUpdate(): void {
  if (fetchPage !== null) return;
  const {docusaurus} = window;
  fetchPage = docusaurus.prefetch;
  window.docusaurus = {
    ...docusaurus,
    prefetch: (path) => {
      if (waiting.size === 0) whenQuiet();
      waiting.add(path);
      return false;
    },
  };
}
