import React from 'react';
import Layout from '@theme-original/Footer/Layout';
import type LayoutType from '@theme/Footer/Layout';
import type { WrapperProps } from '@docusaurus/types';
import LanguageMenu from '@site/src/components/LanguageMenu';

/** The footer's last lines start with the language button. */
export default function FooterLayout(props: WrapperProps<typeof LayoutType>): React.ReactElement {
  return <Layout {...props} copyright={<><LanguageMenu place="footer" />{props.copyright}</>} />;
}
