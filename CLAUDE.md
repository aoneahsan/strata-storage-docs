# Strata Storage docs guide

**Last Updated:** 2026-12-25

| Context | Value |
|---|---|
| Last optimized | 2026-12-25 |
| Next routine optimization eligible | 2027-01-24 |
| Guide bytes | 4,069 B |
| Covered subtree | `strata-storage-docs/` (public docs repo) |
| Method | Guide pair kept mirrored; pointers to records, no copied global law (complete-project run 1) |
| Fleet record | the private workspace repository, `docs/tracking/project-context-budget-tracker.json` |

**Context verified:** 2026-12-25. **Next routine review:** 2027-01-24.

<!-- fleet:node-26-14-0 v1 --> Node 26.14.0 LTS (.nvmrc), package currency checked — 2026-12-03

This public Docusaurus 3 repository, `aoneahsan/strata-storage-docs` on `main`, documents the independent library in `../strata-storage/`. The private marketing site is `../strata-storage-website/`; the private legacy combined checkout is read-only. Content must reflect the library's current public API. Docs defects belong in this repository's `docs/REPORTED-ISSUES.md` queue; library defects belong in the package's queue. Never commit secrets to this public repository.

Use Yarn. `yarn install --immutable && yarn typecheck && yarn build` is the gate: the build checks links, and `plugins/` write `/sitemap`, `/feed`, `/feed.xml` and `/llms-full.txt` into `build/`. Release notes live in `blog/` (one post per package release, from its CHANGELOG); commit a post before building, because every sitemap lastmod is a git date. Never add a canonical to `headTags` (SA-P01). Packages and the one build workaround: `docs/PACKAGES.md`. Serve `build/` and inspect desktop and mobile pages in a controlled browser before a `main` push. Deploy is manual (no GitHub Actions, house rule 2026-10-31): after the gate and the browser check, publish `build/` to the `gh-pages` branch as an ordinary fast-forward commit (never `docusaurus deploy`, which force-pushes); Pages serves `gh-pages` at `/`. `static/CNAME` pins `https://stratastorage-docs.aoneahsan.com/` and `static/.nojekyll` keeps underscore assets. Check the live sitemap/robots after publishing. The site is in ten languages: the text is in `i18n/<language>/`, `yarn build` runs `plugins/check-translations.ts` and the search contract, and both must pass. The worker is `/sw.mjs`, because Cloudflare keeps `.js` files for four hours. Both search gates (`seo/project.seo.json`) run again after any public change. Update this pair together and observe the 30-day context cooldown.

## Stop-work Git gate

<!-- RULE:stop-work-git-gate v2026-10-20 -->

Before stopping, commit every legitimate change and work-progress checkpoint in this repository and each independent nested repository, fetch and merge the designated upstream, push the documented working branch, then verify an empty worktree and `0 0` ahead/behind. Never stash, discard, reset, rebase, or force-push. If synchronization is blocked, report the exact repository, branch, blocker, and next action instead of calling the work complete. The full workflow remains authoritative in `~/.claude/rules/git-workflow.md`.

## Owner-typed exceptions

| Date | His words (verbatim) | Thing | Exception |
| --- | --- | --- | --- |
| 2026-12-21 | "DEPLOY EACH AS YOU FINISH IT AS BEST AS POSSIBLE, I APPROVE" | The long home pages (site and docs home, 3,000+ words) written in the SEO + AEO programme on 21 December 2026 (projects-finalization-record#4, `seo-aeo-fix/home-content-brief.md`) | GATE 4 (owner sign-off before publishing new reader-facing words) is waived for these home pages: each deploys as it is finished. Approved words elsewhere stay as they are. |
| 2026-12-21 | "DEPLOY THE ABOUT-DEVELOPER PAGES AS EACH FINISHES, I APPROVE" | The `/about-developer` pages (website and docs) written in the SEO + AEO programme on 21 December 2026 (projects-finalization-record#4, #5), from `docs/OWNER-VISION.md` and the dated project history | GATE 4 (owner sign-off before publishing new reader-facing words) is waived for these pages: each deploys as it is finished. Approved words elsewhere stay as they are. |
