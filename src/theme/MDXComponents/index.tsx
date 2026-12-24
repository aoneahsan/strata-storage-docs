import type {ComponentProps, ReactNode} from 'react';
import MDXComponents from '@theme-original/MDXComponents';

/** A Markdown table in a box of its own: a wide one scrolls there, by touch or by keyboard, and stays a real table to a screen reader. */
function ScrollTable(props: ComponentProps<'table'>): ReactNode {
  return <div className="table-scroll" tabIndex={0}><table {...props} /></div>;
}

export default {...MDXComponents, table: ScrollTable};
