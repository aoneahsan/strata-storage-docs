# Packages — strata-storage-docs

**Last Updated:** 2026-12-31. Node 26.14.0 (`.nvmrc`, `engines.node >=26.14.0`), Yarn 4.19.0 and latest supported direct dependencies. Internal record, excluded from the site (`INTERNAL_FILES` in `docusaurus.config.ts`).
TypeScript is on `~7.1.2`: this site uses no typescript-eslint or Capacitor CLI, the two tools the fleet TypeScript 7 pin protects.

| Package | Range | Kind |
|---|---|---|
| `@docusaurus/core` | 3.10.2 | dependencies |
| `@docusaurus/faster` | 3.10.2 | dependencies |
| `@docusaurus/plugin-content-docs` | 3.10.2 | dependencies |
| `@docusaurus/preset-classic` | 3.10.2 | dependencies |
| `@docusaurus/theme-common` | 3.10.2 | dependencies |
| `@easyops-cn/docusaurus-search-local` | ^0.55.3 | dependencies |
| `@fontsource-variable/noto-nastaliq-urdu` | ^5.3.1 | dependencies; letters for one language, loaded only there |
| `@fontsource-variable/noto-sans-arabic` | ^5.3.1 | dependencies; letters for one language, loaded only there |
| `@fontsource-variable/noto-sans-devanagari` | ^5.3.2 | dependencies; letters for one language, loaded only there |
| `@fontsource-variable/noto-sans-jp` | ^5.3.2 | dependencies; letters for one language, loaded only there |
| `@fontsource-variable/noto-sans-sc` | ^5.3.2 | dependencies; letters for one language, loaded only there |
| `@mdx-js/react` | ^3.1.1 | dependencies |
| `clsx` | ^2.1.1 | dependencies |
| `prism-react-renderer` | ^2.4.1 | dependencies |
| `react` | ^19.3.1 | dependencies |
| `react-dom` | ^19.3.1 | dependencies |
| `strata-storage` | 5.0.1 | dependencies; docs API examples and native platform requirements |
| `@docusaurus/module-type-aliases` | 3.10.2 | devDependencies |
| `@docusaurus/plugin-content-blog` | 3.10.2 | devDependencies |
| `@docusaurus/types` | 3.10.2 | devDependencies |
| `@types/node` | ^26.6.12 | devDependencies |
| `@types/react` | ^19.3.4 | devDependencies |
| `@types/react-dom` | ^19.3.0 | devDependencies |
| `typescript` | ~7.1.2 | devDependencies |

The lockfile resolves `caniuse-lite` 1.0.30001829 across the Docusaurus/Autoprefixer graph; the older browser database emitted a production-build warning. Yarn still reports `YN0086` for missing peers inside Docusaurus 3.10.2 and its transitive Algolia autocomplete packages. The site's own React and MDX peers are installed; recheck upstream peer metadata with the next Docusaurus release rather than adding unused Algolia packages to this site.

## 2026-12-31: every package at its latest

- **`package.json`:** 6 updated; majors: `@fontsource-variable/noto-nastaliq-urdu` ^5.3.1 → ^6.0.1, `@fontsource-variable/noto-sans-arabic` ^5.3.1 → ^6.0.1, `@fontsource-variable/noto-sans-devanagari` ^5.3.2 → ^6.0.1, `@fontsource-variable/noto-sans-jp` ^5.3.2 → ^6.0.2, `@fontsource-variable/noto-sans-sc` ^5.3.2 → ^6.0.2.
- Node 26.15.1; indirect packages refreshed inside their ranges.
- `rtlcss` stays at 4.5: 4.6 silently drops the right-to-left layout in Docusaurus 3.10. After changing it, empty `node_modules/.cache`.
- This section replaces older notes below that say otherwise.

## Advisories left after the 2026-12-24 refresh

`yarn up -R` moved every transitive package named by `yarn npm audit --all --recursive` to the newest version its parent allows. What
remains is held by Docusaurus 3.10.2's own ranges or node-gyp's (`tar`): `css-what`, `domutils`, `parse5`, `qs`, `serialize-javascript`,
`tinypool`, `uuid`, `websocket-driver`, `whatwg-encoding`. They run while building or in the local dev server; the published site is static
files and serves none of them. Recheck on each Docusaurus release.

## Workaround — `NODE_OPTIONS=--no-experimental-webstorage` in `build`

- **Why:** on Node 26, Docusaurus 3.10.2's SSG renderer (`@docusaurus/core/lib/ssg/ssgRenderer.js` → the `eval`
  package) copies every global, and reading Node's experimental `localStorage` getter prints
  `ExperimentalWarning: localStorage is not available because --localstorage-file was not provided`. The build must
  print zero warnings. The flag removes the experimental global; the docs never use it at build time. Node 26.14.0 (`.nvmrc`) accepts it.
- **Re-check when:** Docusaurus is upgraded, or Node's web storage leaves experimental status.
- **Remove:** drop the prefix from `build`, run `yarn build`, and confirm no `ExperimentalWarning` line.

## Workaround — Yarn patch on `@easyops-cn/docusaurus-search-local` (search page landmark and label)

- **Why:** version 0.55.3 draws the search results page with no `main` landmark and names the search field "Search" in English in
  every language. The patch in `.yarn/patches/` makes the container a `main` and names the field with the page's translated title.
- **Re-check when:** the search plugin publishes a release.
- **Remove:** put the plain version back in `package.json`, delete the patch file, build, and open `/search/` and `/ur/search/`:
  one `main`, and a field named in the page's language.

## Workaround — Yarn patch on `lunr-languages` (Hindi search)

- **Why:** `lunr-languages` 1.24.0 (through `@easyops-cn/docusaurus-search-local` 0.55.3) splits Hindi with a Thai word cutter that
  returns plain strings. With `['en', 'hi']` the build stops with `token.update is not a function`. The patch in `.yarn/patches/` removes
  that splitter, so lunr splits Hindi at its spaces. The version is also held in `resolutions`.
- **Re-check when:** `lunr-languages` or the search plugin publishes a release.
- **Remove:** drop the `resolutions` line and the patch file, run `DOCS_LANGUAGE=hi yarn build`, and search the Hindi docs for एन्क्रिप्शन.
