import { localeRow } from '../src/i18n/locales';

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const textOf = (node: HastNode): string => node.value ?? node.children?.map(textOf).join('') ?? '';

/** A cell that holds only Latin names or code, with a sign at an end. In a right-to-left page the sign would jump to the other side. */
const signAtAnEnd = (text: string): boolean =>
  /[A-Za-z]/.test(text) && !/\p{Script=Arabic}/u.test(text) && /^[^\p{L}\p{N}]|[^\p{L}\p{N}]$/u.test(text);

function holdTogether(node: HastNode): void {
  if ((node.tagName === 'td' || node.tagName === 'th') && node.children && signAtAnEnd(textOf(node).trim())) {
    node.children = [{ type: 'element', tagName: 'bdi', properties: {}, children: node.children }];
    return;
  }
  node.children?.forEach(holdTogether);
}

/** Rehype plugin: table cells such as `@capacitor/preferences` keep their own direction in Arabic and Urdu. */
export default function rtlNames({ locale }: { locale: string }) {
  return (tree: HastNode): void => { if (localeRow(locale).dir === 'rtl') holdTogether(tree); };
}
