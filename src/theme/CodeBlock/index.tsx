import {startTransition, useEffect, useRef, useState, type ComponentProps, type ComponentType, type PointerEvent, type ReactNode} from 'react';
import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {useColorMode, useThemeConfig} from '@docusaurus/theme-common';
import {afterQuietStart} from '@site/src/clientModules/quietStart';
import type CodeBlockType from '@theme/CodeBlock';

import styles from './styles.module.css';

type Props = ComponentProps<typeof CodeBlockType>;

let original: ComponentType<Props> | undefined;

/**
 * The theme's code block, its highlighter and `themeConfig.prism.additionalLanguages`, evaluated the first time a page
 * needs them. A require, not an import: an import runs with this module. Nothing waits on a download, so the page's
 * HTML is what it was.
 */
function loadOriginal(): ComponentType<Props> {
  if (!original) {
    const {Prism} = require('prism-react-renderer') as typeof import('prism-react-renderer');
    (require('@theme/prism-include-languages') as {default: (prism: typeof Prism) => void}).default(Prism);
    original = (require('@theme-original/CodeBlock') as {default: ComponentType<Props>}).default;
  }
  return original;
}

const waiting = new Set<() => void>();

function next(): void {
  const [start] = waiting;
  if (start === undefined) return;
  waiting.delete(start);
  start();
  if (waiting.size > 0) whenIdle();
}

function whenIdle(): void {
  // Safari has no requestIdleCallback.
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(next);
  else window.setTimeout(next, 100);
}

/** Starts blocks one at a time, each in an idle moment, once the page has opened. Returns how to leave the queue. */
function inTurn(start: () => void): () => void {
  let left = false;
  void afterQuietStart().then(() => {
    if (left) return;
    if (waiting.size === 0) whenIdle();
    waiting.add(start);
  });
  return () => {
    left = true;
    waiting.delete(start);
  };
}

/** Tells React the block's HTML is not its own. One object for all: a new one would make React write the empty text. */
const AS_SERVED = {__html: ''};

/**
 * The theme's code block, kept as it was served while the page opens.
 *
 * The served page has every block coloured already. Starting them all with the page held a slowed phone for about
 * 200 ms, and drew each one twice. They start one by one after that, for their Copy and wrap buttons: sooner when a
 * reader reaches for one, and at once when the page is not in the colours it was served in. A page opened from a link
 * draws its own.
 */
export default function CodeBlock(props: Props): ReactNode {
  const [live, setLive] = useState(useIsBrowser());
  const {colorMode} = useColorMode();
  const {defaultMode} = useThemeConfig().colorMode;
  const block = useRef<HTMLDivElement>(null);
  const focused = useRef(false);

  useEffect(() => {
    if (live) {
      if (focused.current) block.current?.querySelector('pre')?.focus();
      return undefined;
    }
    const start = (): void => {
      focused.current = block.current?.contains(document.activeElement) ?? false;
      startTransition(() => setLive(true));
    };
    if (document.documentElement.dataset.theme !== defaultMode) {
      start();
      return undefined;
    }
    return inTurn(start);
  }, [live, colorMode, defaultMode]);

  if (!live && ExecutionEnvironment.canUseDOM) {
    const reach = (event: PointerEvent): void => {
      if (event.pointerType === 'mouse') startTransition(() => setLive(true));
    };
    return <div key="served" ref={block} className={styles.block} onPointerEnter={reach} suppressHydrationWarning dangerouslySetInnerHTML={AS_SERVED} />;
  }
  const Original = loadOriginal();
  return (
    <div key="live" ref={block} className={styles.block}>
      <Original {...props} />
    </div>
  );
}
