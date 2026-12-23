import type {ComponentProps, ComponentType, ReactNode} from 'react';
import type CodeBlockType from '@theme/CodeBlock';

type Props = ComponentProps<typeof CodeBlockType>;

let original: ComponentType<Props> | undefined;

/**
 * The theme's code block, its highlighter and `themeConfig.prism.additionalLanguages`, evaluated the first time a page
 * shows code. They ran at start-up on every page, while most pages have none. A require, not an import: an import runs
 * with this module. Nothing waits on a download, so the page's HTML is what it was.
 */
function loadOriginal(): ComponentType<Props> {
  if (!original) {
    const {Prism} = require('prism-react-renderer') as typeof import('prism-react-renderer');
    (require('@theme/prism-include-languages') as {default: (prism: typeof Prism) => void}).default(Prism);
    original = (require('@theme-original/CodeBlock') as {default: ComponentType<Props>}).default;
  }
  return original;
}

/** The theme's code block, loaded on first use. */
export default function CodeBlock(props: Props): ReactNode {
  const Original = loadOriginal();
  return <Original {...props} />;
}
