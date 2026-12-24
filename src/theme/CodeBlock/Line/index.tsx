import type { ReactNode } from 'react';
import Line from '@theme-original/CodeBlock/Line';
import type { Props } from '@theme/CodeBlock/Line';
import type { LineInputProps } from 'prism-react-renderer';

/** The `<pre>` around a line already sets the text colour, so a line doesn't repeat it. On a long page that is 10 KB. */
export default function CodeBlockLine({ getLineProps, ...props }: Props): ReactNode {
  return <Line {...props} getLineProps={(input: LineInputProps) => ({ ...getLineProps(input), style: undefined })} />;
}
