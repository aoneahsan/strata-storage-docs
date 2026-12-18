import React from 'react';
import Footer from '@theme-original/Footer';
import type FooterType from '@theme/Footer';
import type { WrapperProps } from '@docusaurus/types';
import MoreFromZaions from '@site/src/components/MoreFromZaions';

type Props = WrapperProps<typeof FooterType>;

/** The footer, with the "More from Zaions" band above it on every page (ecosystem standard). */
export default function FooterWrapper(props: Props): React.ReactElement {
  return (
    <>
      <MoreFromZaions />
      <Footer {...props} />
    </>
  );
}
