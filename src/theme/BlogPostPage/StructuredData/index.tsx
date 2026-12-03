import React, {type ReactNode} from 'react';
import Head from '@docusaurus/Head';
import {useBlogPostStructuredData} from '@docusaurus/plugin-content-blog/client';
import {withTeamOrganisation} from '../../../lib/blog-structured-data';

export default function BlogPostStructuredData(): ReactNode {
  const structuredData = withTeamOrganisation(useBlogPostStructuredData());
  return (
    <Head>
      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
    </Head>
  );
}
