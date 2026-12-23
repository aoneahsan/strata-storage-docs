import type {Plugin} from '@docusaurus/types';

/**
 * The classic theme loads its code highlighter on every page, to teach it `additionalLanguages`. That start-up module is
 * left out here: the highlighter and its languages come with the first code block (src/theme/CodeBlock).
 */
export default function noGlobalHighlighter(): Plugin {
  return {
    name: 'no-global-highlighter',
    configureWebpack: () => ({resolve: {alias: {[require.resolve('@docusaurus/theme-classic/lib/prism-include-languages')]: false}}}),
  };
}
