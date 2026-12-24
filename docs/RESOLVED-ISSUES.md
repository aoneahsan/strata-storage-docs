# Resolved issues — Strata Storage docs

### ISSUE-005 — Historical package releases have no individual docs posts

**Status:** RESOLVED 2026-12-24 (docs `9c6276c`) · **Priority:** P2 · **Reported:** 2026-12-03 from the 4.0.1 documentation release · **Affects:** `blog/`, `/feed.xml`

**Symptom** — The blog ends at 3.1.4 before the new 4.0.1 post, while the package changelog also records 3.1.5, 3.1.6, 3.1.7 and 4.0.0. The docs guide requires one blog post per package release.

**Repro** — Compare `blog/` release filenames with `strata-storage/CHANGELOG.md` from 3.1.5 through 4.0.0, then inspect `/feed.xml`.

**Root cause** — Those earlier releases did not receive their own docs posts when published.

**Fix** — Add a sourced content-map row and Story Gate 2 approval for each missing release note, review each post, obtain Story Gate 4 publication approval, then deploy and check the feed and sitemap. Preserve the original release dates and avoid presenting retrospective writing as contemporaneous.

**Closed 2026-12-24** — Posts for 3.1.5, 3.1.6, 3.1.7 and 4.0.0 are live with their real release dates, and each says it was written on 24 December 2026 from the changelog. All four are in `/feed.xml` and the sitemap.

### ISSUE-004 — Comparison pages still measure Strata Storage 3.1.4

**Status:** RESOLVED 2026-12-24 (docs `9c6276c`) · **Priority:** P1 · **Reported:** 2026-12-03 from the production dependency currency pass · **Affects:** `docs/compare/` public pages

**Symptom** — All 12 comparison tables show Strata Storage 3.1.4 and its 7 Nov 2026 bundle size after the package reached 4.0.1. The comparison index also dates competitor checks to 7 Nov. Examples: `docs/compare/localforage.md:68`, `docs/compare/capacitor-community-sqlite.md:65-66`, `docs/compare/unstorage.md:74`, and `docs/compare/index.md:18-29`. The 3.1.4 measurements remain valid historical observations; relabeling their numbers as 4.x would be false.

**Repro** — Open any comparison page and read its "npm version" and "Bundle size" rows; compare with the published `strata-storage` version and a fresh bundle measurement.

**Root cause** — The tables are dated research snapshots and have not been refreshed since the 4.x release.

**Fix** — Recheck the competitors' live pricing/features and Strata Storage 4.0.1's shipped side, measure the 4.0.1 bundle from a cited source, update all 12 pages and the index with the new check date, then verify local and live renders. Keep the old 3.1.4 numbers attached to their original date until that research is complete.

**Closed 2026-12-24** — All 12 competitors were rechecked on 24 December 2026, and every page and the index now measure Strata Storage 5.0.0. Live gate and live renders passed.

### ISSUE-002 — Other documentation claims drifted from the current API

**Status:** RESOLVED 2026-12-24 (docs `37f74fa`) · **Reported:** 2026-10-31 from the Strata Storage completion run · **Affects:** docs for `strata-storage@3.1.3`, reference and platform pages

**Symptom** — `docs/reference/faq.md:63` and `docs/reference/troubleshooting.md:74` say initialization is always required, although the exported `storage` and `defineStorage()` initialize lazily. `docs/api/adapters/web/localstorage.md:24` says the default prefix is empty, but it is `strata:`. `docs/examples/capacitor-app.md:11` omits native adapter registration. `docs/examples/react-native.md:7` presents Capacitor native adapters as React Native support and uses a `biometric` option absent from `StorageOptions`. `docs/api/adapters/web/cookies.md:50` shows fields and casing outside the typed configuration.

**Repro** — Compare those pages against `strata-storage/src/index.ts`, `src/capacitor.ts`, `src/types/index.ts` and the published package exports. For the missing native registration, the example has no `registerCapacitorAdapters()` call before selecting native storage.

**Root cause** — These pages preserve earlier setup and configuration contracts after the package changed. The individual claims were identified by read-only source comparison; native runtime behaviour still needs device verification.

**Suggested fix** — Correct the reference claims and typed examples, run web snippets against the built package, and verify Capacitor paths on devices. Do not imply React Native support without a package-supported adapter path.

**2026-11-01 publication checkpoint** — Corrected Cache, IndexedDB, memory, cookie, Capacitor, encryption and compression claims are live at docs commit `37f74fa` and Pages commit `bdc4552`. Package-backed web samples, typecheck, build and 20 browser views passed. Native on-device verification remains open; browser success does not establish native behavior.

**Closed 2026-12-24** — The four native stores ran on an Android emulator (API 37) with the published 4.0.1 and then 5.0.0: values written by one were read back by the other. The iOS path has never been run; `strata-storage` ISSUE-30 tracks that.

### ISSUE-001 — Adapter-free constructors in published examples

**Status:** RESOLVED 2026-12-24 (docs `37f74fa`) · **Reported:** 2026-10-31 from the Strata Storage completion run · **Affects:** docs for `strata-storage@3.1.3`, example pages

**Symptom** — `No available storage adapters. Configured preference: localStorage, indexedDB, sessionStorage, memory. Registered: (none).` when an example constructs `new Strata()` and calls `set()` without registering an adapter. At report time, the source had 245 `new Strata()` occurrences across 58 docs files; this was a candidate count, not a count of confirmed failures.

**Repro** — Follow the opening example in `docs/examples/data-sync.md`: construct `new Strata()` and call `set()` in a browser without a preceding `registerAdapter()` call. The built package rejects the operation with the error above.

**Confirmed locations** — `docs/examples/data-sync.md:16`, `docs/examples/basic/crud.md:23`, `docs/api/adapters/web/localstorage.md:60` and `docs/guides/platforms/web.md:23` use a bare constructor before initialization or storage operations. `docs/api/core/strata.md:59` repeats a bare constructor after its own manual registration lesson. Keep the deliberate registered example in `docs/guides/advanced/custom-adapters.md:180` and the historical “Before” snippet in `docs/migration.md:59`.

**Root cause** — The `Strata` constructor does not register adapters. `defineStorage()` and the exported `storage` instance register the standard web adapters. The seven linked pages corrected in the 2026-10-31 Quick Start pass are excluded from this open scope.

**Suggested fix** — Audit every remaining constructor example in context. Use `defineStorage()` for a web-ready instance, or show the required explicit adapter registration where a bare constructor is the lesson. Compile and run representative snippets, and check native examples on devices.

**2026-11-01 publication checkpoint** — The corrected docs were approved, committed as `37f74fa`, manually published as `bdc4552`, and checked byte-for-byte against the live build. The constructor scan found only deliberate registrations, explanatory prose and the historical repro. The issue stays open for native on-device verification.

**Closed 2026-12-24** — The four native stores ran on an Android emulator (API 37) with the published 4.0.1 and then 5.0.0: values written by one were read back by the other. The iOS path has never been run; `strata-storage` ISSUE-30 tracks that.

### ISSUE-003 — README names a removed GitHub Actions deployment

**Status:** RESOLVED · **Resolved:** 2026-11-01 · **Fix:** docs `37f74fa`, Pages `bdc4552` · **Reported:** 2026-10-31 from the Strata Storage completion run · **Affects:** `README.md`, deployment instructions

**Symptom** — `README.md:40` describes deployment through GitHub Actions, but the repository has no `.github/workflows` directory and the current guide pair requires a manual fast-forward `gh-pages` release.

**Repro** — Read the README deployment section and compare it with `AGENTS.md` / `CLAUDE.md` and `git branch -a`.

**Root cause** — The README was not updated when automated deployment was removed on 2026-10-31.

**Suggested fix** — Replace the stale steps with the locally verified build, controlled-browser check, ordinary fast-forward `gh-pages` publish and live sitemap/robots check.

**Verification** — The owner approved publication. `README.md` documents manual release; `yarn install --immutable`, `yarn typecheck`, `yarn build`, and desktop/mobile browser checks passed. The exact build was pushed to `gh-pages` with an ordinary fast-forward and eight live URLs matched local output byte-for-byte. GitHub Pages reports `legacy` source `gh-pages` at `/`.
