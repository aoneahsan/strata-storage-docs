# Search console fix log: stratastorage-docs.aoneahsan.com

Newest entry first. One section per issue. Template: skill `aoneahsan-cccs-search-issue-remediation`,
`references/templates.md`. This folder is excluded from the site and from `/llms-full.txt`
(`INTERNAL_DIRS` in `docusaurus.config.ts:28`).

## Lighter first load · 2026-12-23

Status: live, gh-pages 46906636 (main 9865e41); 16 files on the live site equal the build.

SEO-34, blocking time on the home page. Most of the first layout went on waiting for the font of each text size on a very long page. The lower blocks now wait: they are laid out in turns, in idle moments after the page has loaded, and a press on a section link lays out the rest first, so it lands on its heading.

## Lighter first load · 2026-12-23

Status: live, gh-pages e0cb1585 (main e92234a); 16 files on the live site equal the build.

SEO-34, the blocking time. Code samples stay as served while a page starts; their buttons come alive one by one after the first touch, key or wheel turn, or after 8 seconds, and at once under the mouse (`src/theme/CodeBlock/`). Two timers that kept checking the page chrome are gone (`src/theme/Root/index.tsx`). Local mobile Lighthouse on the home page: blocking time 192-234 ms to 19-100 ms.

## Lighter first load · 2026-12-23

Status: live, gh-pages 4e9c8002 (main 2b12e61); 16 files on the live site equal the build.

The light code colours in the code blocks now reach 4.5:1. The entry below said so already, but that release had missed them.

## Lighter first load · 2026-12-23

Status: live, gh-pages 3dd8eee6 (main dc052f5); 16 files on the live site equal the build.

SEO-33 and SEO-34, the speed checks. The home page's start-up script goes from 645,636 to 545,792 bytes: React sits in its own file, the code highlighter loads with the first code block, and links on screen are fetched one at a time. Long pages lay out their lower blocks as they come near, and a section link lays out the whole page first so it lands on its heading. Text links are underlined and the light code colours reach 4.5:1.

## 2026-12-20 — Moving guides: rival facts read again

Status: live since 2026-12-20, commit `a6453a7`, gh-pages `dcdb42ef`. Seen at 1440 and 390; live pages match the build; IndexNow 200.

All 12 guides under `/compare` and their index were read again against each library's registry entry, README and docs page, and now say 20 Dec 2026. Changed: three version rows (@capacitor/preferences 9.0.2, capacitor-secure-storage-plugin 0.15.0, @capacitor-community/sqlite 9.0.0), every weekly download count, our own version (4.0.1), and store2, whose README now describes cookie and IndexedDB areas for its 3.0.0 release candidates. Bundlephobia would not answer, so each bundle size row keeps 7 Nov 2026 and a line under the table says so.

`yarn typecheck` passes. Live proof: live 2026-12-20. Retest: open `/compare/store2` and expect an IndexedDB row that reads "Partly".

## 2026-12-19 — "More from Zaions" in the owner's order

The vendored roster follows the owner's order of 2026-12-19 (`projects-finalization-record` commit `18807c9`). The band before the footer shows every product with a `mainOrder`, lowest number first, without this host's own product. `/ecosystem` shows every product, main ones first, then the rest by id. aoneahsan.com (button "Visit aoneahsan.com") and SlackVault joined the list, each with a line written for this site.

The build's contract counts the band's followed product links, so a short or missing band stops the build. Retest: open the home page without scripts and compare the band with the roster's `mainOrder`.

## 2026-12-19 — aoneahsan/strata-storage-docs#1 (raise indexing odds, part 3): link to the aoneahsan.com project page

**Why.** The search audit's "raise indexing odds" box asks that product, docs and the aoneahsan.com project page link each other both ways with descriptive anchors. The project page (`https://aoneahsan.com/projects/com.aoneahsan.stratastorage`, 200) had no link back from the docs.

**Fix.** Footer column "More": "The Strata Storage project page" (`docusaurus.config.ts:349`), so every page carries it, do-follow.

**Contract.** `plugins/seo-contract.ts:20`, `:100-103` (chained after the build) requires the link on every page and refuses nofollow/ugc/sponsored on it. Removing it from `build/index.html` fails ("index.html: no link to the Strata Storage project page", exit 1); restored, "seo-contract: the build passes".

**Live proof.** live 2026-12-20 (gh-pages).

## More from Zaions: lines from this site's own angle · 2026-12-18

Status: live-verified 2026-12-18 (gh-pages, below).

| Box | What was wrong (evidence) | Root fix | Check | Live proof |
|---|---|---|---|---|
| projects-finalization-record#2 (B), ecosystem law: each host describes each product from its own angle | A cross-host audit of the "More from Zaions" lines (11 hosts, 263 lines) found 171 near-paraphrase pairs: five marketing sites summarised the same roster facts in nearly the same words | `src/data/ecosystem.ts`: the SMS App line rewritten | every line compared with every other host's line for the same product (sequence ratio under 0.7, different first four words); 0 pairs left across the 11 hosts | live page matches the build; IndexNow sent |

Owner wording behind it: *"instead of repeating one same text … we write it from scratch in a different angle"* (rules-detail/ecosystem-showcase.md).

## strata-storage-docs#1: not-indexed pages, AI files, docs home · 2026-12-18 · commit `e4567fd` · GitHub Pages `gh-pages` `44424cb`

Status: **partly done; shipped parts live-verified, google-pending**

Live proof 2026-12-18 (main session): `/`, `/llms.txt`, `/sitemap.xml`, `/examples/advanced/encryption/` are 200 and byte-identical to `build/`; `/tags/web/` is a redirect page to `/`. Rendered at 1440 and 390 (1,212 words, no overflow). IndexNow 200.

The diagnosis: the docs home had 488 visible words and no Start here, Popular guides or FAQ. Eighteen pages that
were not indexed got almost all their links from the sidebar, and `examples/advanced/encryption` had no body link
at all. 35 generated `/tags/*` pages plus `/blog/tags` and `/blog/authors` repeated the same boilerplate. The site
JSON-LD named a "Strata Storage Team" organization, not the owner and Zaions. `llms.txt` named version 2.8.2
(the package is 4.0.1) and claimed AES-CBC and cross-device sync, which the README does not support.

| Box | SA | What was wrong (evidence) | Root fix (file:line) | Contract test | Live proof |
|---|---|---|---|---|---|
| 1. feeds, llms.txt, sitemap "crawled, not indexed" | P33 | expected for feed and text files; the build has no `.md` mirrors | `static/llms.txt` rewritten (4.0.1, slashed URLs, honest feature list, "Who builds this"); `static/robots.txt` names every search and AI bot plus both sitemaps | `plugins/seo-contract.ts` (llms version equals installed package, Who builds this, robots groups) | live 2026-12-20 |
| 2. 18 pages not indexed | P32 | 0 to 1 body links for most | `docs/intro.mdx:21` Start here, `docs/intro.mdx:59` Popular guides (13 body links covering 13 of the 18 pages; the other 5 already had 1 to 5 body links); front-matter descriptions on 8 pages that had none | home: 8 to 12 guide links | live 2026-12-20 |
| Docs home standard | P32 | 488 words | `docs/intro.mdx` (intro, Start here, Popular guides, FAQ, `last_update` 2026-12-18); `src/components/DocsHomeFaq/index.tsx` with `src/data/docs-home.ts` (visible questions and FAQPage from one list) | home 500+ words, sections, FAQPage, last updated, links to website, npm, install | live 2026-12-20 |
| Entity graph | P30 | "Strata Storage Team" organization | `docusaurus.config.ts:184` one `@graph`: Person `https://aoneahsan.com/#person`, Zaions, WebSite, SoftwareApplication (offer price 0), SoftwareSourceCode; values from `src/data/owner-profile.json` | every page | live 2026-12-20 |
| Tag and author pages | P32 | 38 boilerplate pages | front matter `tags` → `topics` (`plugins/site-pages.ts:102` keeps them as /sitemap chips); empty `docs/tags.yml` and `blog/tags.yml`; blog author inlined, `blog/authors.yml` removed; redirects in `plugins/seo-removed-paths.json` through `@docusaurus/plugin-client-redirects` 3.10.2 (`docusaurus.config.ts:152`) | no tag or author page built; every retired path redirects | live 2026-12-20 |
| "More from Zaions" and footer | P32 | 1 sibling host per page | `src/theme/Footer/index.tsx` wraps the footer with `src/components/MoreFromZaions`; roster `src/data/ecosystem-roster.json` (commit 155f8cf); footer links the website home, pricing, `/ecosystem`, About the developer; sidebar links the website and npm (`sidebars.ts`) | 8+ sibling hosts per page | live 2026-12-20 |
| Link law | link law 2026-11-25 | semver.org and keepachangelog.com were followed | `plugins/compare-link-policy.ts` now covers every doc and post; `baseUrlIssueBanner: false` (`docusaurus.config.ts:56`) drops the docusaurus.io link from every page | every third-party anchor carries `nofollow` | live 2026-12-20 |

Overruled by owner law: box 1 asked for `X-Robots-Tag: noindex` on `.md` mirrors. The build has no `.md`
mirrors, and GitHub Pages cannot send headers, so there was nothing to apply. Feeds and `llms.txt` reported as
"crawled, not indexed" are expected (SA-P33) and stay as they are.

### Pending

| Box | Why not done | Who | Next action |
|---|---|---|---|
| Content enrichment of the 18 pages | needs an owner-confirmed batch plan (which pages, how deep) | owner | confirm the batch plan in the agent report |
| Deploy and live proof | sub-agents may not deploy | main session | `yarn build`, then the gh-pages fast-forward worktree push; run the retest below |
| Render at 1440 and 390 | sub-agents may not start servers | main session | load `/`, `/examples/performance/` and `/tags/web/` from `build/` |
| IndexNow | only after live proof | main session | submit the changed URLs |
| Google "indexed" | Google's decision | daily audit | retest in Search Console |

### Retest

```
curl -s https://stratastorage-docs.aoneahsan.com/ | grep -c '"FAQPage"'                    # 1
curl -s https://stratastorage-docs.aoneahsan.com/ | grep -c 'aoneahsan.com/#person'         # 1 or more
curl -s https://stratastorage-docs.aoneahsan.com/tags/web/ | grep -c 'http-equiv'           # 1 (redirect page)
curl -s https://stratastorage-docs.aoneahsan.com/llms.txt | grep 'Version:'                 # Version: 4.0.1
curl -s https://stratastorage-docs.aoneahsan.com/robots.txt | grep -c 'User-agent: ClaudeBot'  # 1
curl -s https://stratastorage-docs.aoneahsan.com/examples/advanced/encryption/ | grep -c 'more-from-zaions'  # 1
curl -s https://stratastorage-docs.aoneahsan.com/sitemap.xml | grep -c '/tags/'             # 0
```

### 2026-12-21 · seo-submit · docs

- IndexNow: 115 addresses, 200
- Google sitemap: sc-domain:aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-21 · seo-submit · docs

- IndexNow: 116 addresses, 200
- Google sitemap: sc-domain:aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-23 · seo-submit · docs

- IndexNow: 116 new or changed addresses in groups of 100, 200
- Google sitemap: sc-domain:aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-24 · seo-submit · docs

- IndexNow: 24 new or changed addresses in groups of 100, 200
- Google sitemap: sc-domain:aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-24 · seo-submit · docs

- IndexNow: 42 new or changed addresses in groups of 100, 200
- Google sitemap: sc-domain:aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-25 · seo-submit · docs

- IndexNow: 1326 new or changed addresses in groups of 100, 200
- Google sitemap: sc-domain:aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-25 · seo-submit · docs

- IndexNow: 345 new or changed addresses in groups of 100, 200
- Google sitemap: sc-domain:aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)

### 2026-12-25 · fixes in this release · docs

- Links from a translated page to the website keep the reader's language; the build refuses one that does not (`4feed928`).
- LifeWell's links go to `lifewellapp.com`; our own domains come from the product roster.
- The React examples page is under 300 KB in every language: brackets no longer repeat the text colour.
- Live gates on gh-pages `c32b6a35`: SEO and AEO pass, 1,460 of 1,460 pages, Lighthouse included.

### 2026-12-25 · seo-submit · docs

- IndexNow: 176 new or changed addresses in groups of 100, 200
- Google sitemap: sc-domain:aoneahsan.com, 204
- Bing API: not sent, no key (IndexNow covers Bing)
- Yandex API: not sent, no token (IndexNow covers Yandex)
- Live gates on gh-pages `00335156` before this submission: SEO and AEO pass, 1,460 of 1,460 pages, Lighthouse included.
