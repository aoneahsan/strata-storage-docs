import {themes, type PrismTheme} from 'prism-react-renderer';

/** GitHub's light code colours that miss 4.5:1 on the code background, each darkened within its own hue. */
const READABLE: Record<string, string> = {
  '#999988': '#66665a',
  '#e3116c': '#c00f5b',
  '#36acaa': '#1b706e',
  '#00a4db': '#006c91',
  '#d73a49': '#b8293a',
};

const {github, dracula} = themes;

/** Swaps a theme's colours, and stops the build when one it names is no longer in the theme. */
function recolour(theme: PrismTheme, colours: Record<string, string>): PrismTheme {
  const used = new Set<string>();
  const styles = theme.styles.map((rule) => {
    const from = rule.style.color?.toLowerCase() ?? '';
    if (!colours[from]) return rule;
    used.add(from);
    return {...rule, style: {...rule.style, color: colours[from]}};
  });
  const missing = Object.keys(colours).filter((colour) => !used.has(colour));
  if (missing.length > 0) throw new Error(`Code theme no longer has ${missing.join(', ')}: check its colours for contrast again`);
  return {...theme, styles};
}

const light = recolour(github, READABLE);

/**
 * GitHub's light theme with every colour readable (WCAG 1.4.3). The rule that gives punctuation the text colour is left
 * out: the text already has it, and repeating it on every bracket put 18 KB on the longest code page.
 */
export const lightCode: PrismTheme = {...light, styles: light.styles.filter(({style}) => style.color !== light.plain.color)};
/** Dracula with its comments, the one colour under 4.5:1 on its background, lifted from 3.0 to 5.1. */
export const darkCode: PrismTheme = recolour(dracula, {'rgb(98, 114, 164)': '#8d9ac6'});
