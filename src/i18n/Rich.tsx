import React from 'react';

/**
 * A sentence from the word file with its `<name>…</name>` parts drawn by `parts`, so a language can put a link wherever
 * its sentence needs it. A name `parts` does not know throws, and the build stops.
 */
export default function Rich({ text, parts }: { readonly text: string; readonly parts: Readonly<Record<string, (inner: string) => React.ReactNode>> }): React.ReactElement {
  const out = text.split(/(<(\w+)>.*?<\/\2>)/).filter((_, index) => index % 3 !== 2);
  return <>{out.map((piece, index) => {
    const tag = /^<(\w+)>(.*)<\/\1>$/.exec(piece);
    if (!tag) return piece;
    const draw = parts[tag[1]];
    if (!draw) throw new Error(`Rich: no part called "${tag[1]}"`);
    return <React.Fragment key={index}>{draw(tag[2])}</React.Fragment>;
  })}</>;
}
