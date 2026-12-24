/**
 * Ejected from @docusaurus/theme-classic 3.10.2 for one change: the list of headings beside a post is an `aside` with a
 * name, so every part of the page belongs to a landmark. Recheck it on every Docusaurus upgrade.
 */
import React, {type ReactNode} from 'react';
import clsx from 'clsx';
import {translate} from '@docusaurus/Translate';
import Layout from '@theme/Layout';
import BlogSidebar from '@theme/BlogSidebar';
import type {Props} from '@theme/BlogLayout';

export default function BlogLayout(props: Props): ReactNode {
  const {sidebar, toc, children, ...layoutProps} = props;
  const hasSidebar = sidebar && sidebar.items.length > 0;
  return (
    <Layout {...layoutProps}>
      <div className="container margin-vert--lg">
        <div className="row">
          <BlogSidebar sidebar={sidebar} />
          <main className={clsx('col', {'col--7': hasSidebar, 'col--9 col--offset-1': !hasSidebar})}>{children}</main>
          {toc && (
            <aside
              className="col col--2"
              aria-label={translate({id: 'theme.TOCCollapsible.toggleButtonLabel', message: 'On this page', description: 'The label used by the button on the collapsible TOC component'})}>
              {toc}
            </aside>
          )}
        </div>
      </div>
    </Layout>
  );
}
