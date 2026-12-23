import {themes, type PrismTheme} from 'prism-react-renderer';

/** GitHub's light code colours that miss 4.5:1 on the code background, each darkened within its own hue. */
const READABLE: Record<string, string> = {
  '#999988': '#66665a',
  '#e3116c': '#c00f5b',
  '#36acaa': '#1b706e',
  '#00a4db': '#006c91',
  '#d73a49': '#b8293a',
};

const {github} = themes;

/** GitHub's light theme with every colour readable (WCAG 1.4.3). */
export const lightCode: PrismTheme = {
  ...github,
  styles: github.styles.map((rule) => {
    const color = rule.style.color && READABLE[rule.style.color.toLowerCase()];
    return color ? {...rule, style: {...rule.style, color}} : rule;
  }),
};
