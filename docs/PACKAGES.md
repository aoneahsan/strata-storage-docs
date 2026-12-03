# Packages — strata-storage-docs

**Last Updated:** 2026-12-03. Node 26.14.0 (`.nvmrc`, `engines.node >=26.14.0`), Yarn 4.19.0 and latest supported direct dependencies. Internal record, excluded from the site (`INTERNAL_FILES` in `docusaurus.config.ts`).
TypeScript is on `~7.0.2`: this site uses no typescript-eslint or Capacitor CLI, the two tools the fleet TypeScript 7 pin protects.

| Package | Range | Kind |
|---|---|---|
| `@docusaurus/core` | 3.10.2 | dependencies |
| `@docusaurus/faster` | 3.10.2 | dependencies |
| `@docusaurus/plugin-content-docs` | 3.10.2 | dependencies |
| `@docusaurus/preset-classic` | 3.10.2 | dependencies |
| `@docusaurus/theme-common` | 3.10.2 | dependencies |
| `@easyops-cn/docusaurus-search-local` | ^0.55.3 | dependencies |
| `@mdx-js/react` | ^3.1.1 | dependencies |
| `clsx` | ^2.1.1 | dependencies |
| `prism-react-renderer` | ^2.4.1 | dependencies |
| `react` | ^19.3.1 | dependencies |
| `react-dom` | ^19.3.1 | dependencies |
| `strata-storage` | 4.0.1 | dependencies; docs API examples and native platform requirements |
| `@docusaurus/module-type-aliases` | 3.10.2 | devDependencies |
| `@docusaurus/plugin-content-blog` | 3.10.2 | devDependencies |
| `@docusaurus/types` | 3.10.2 | devDependencies |
| `@types/node` | ^26.6.11 | devDependencies |
| `@types/react` | ^19.3.3 | devDependencies |
| `@types/react-dom` | ^19.3.0 | devDependencies |
| `typescript` | ~7.0.2 | devDependencies |

The lockfile resolves `caniuse-lite` 1.0.30001829 across the Docusaurus/Autoprefixer graph; the older browser database emitted a production-build warning. Yarn still reports `YN0086` for missing peers inside Docusaurus 3.10.2 and its transitive Algolia autocomplete packages. The site's own React and MDX peers are installed; recheck upstream peer metadata with the next Docusaurus release rather than adding unused Algolia packages to this site.

## Workaround — `NODE_OPTIONS=--no-experimental-webstorage` in `build`

- **Why:** on Node 26, Docusaurus 3.10.2's SSG renderer (`@docusaurus/core/lib/ssg/ssgRenderer.js` → the `eval`
  package) copies every global, and reading Node's experimental `localStorage` getter prints
  `ExperimentalWarning: localStorage is not available because --localstorage-file was not provided`. The build must
  print zero warnings. The flag removes the experimental global; the docs never use it at build time. Node 26.14.0 (`.nvmrc`) accepts it.
- **Re-check when:** Docusaurus is upgraded, or Node's web storage leaves experimental status.
- **Remove:** drop the prefix from `build`, run `yarn build`, and confirm no `ExperimentalWarning` line.
