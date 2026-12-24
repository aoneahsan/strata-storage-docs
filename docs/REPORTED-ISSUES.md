# Reported issues — Strata Storage docs

### ISSUE-005 — Historical package releases have no individual docs posts

**Status:** OPEN · **Priority:** P2 · **Reported:** 2026-12-03 from the 4.0.1 documentation release · **Affects:** `blog/`, `/feed.xml`

**Symptom** — The blog ends at 3.1.4 before the new 4.0.1 post, while the package changelog also records 3.1.5, 3.1.6, 3.1.7 and 4.0.0. The docs guide requires one blog post per package release.

**Repro** — Compare `blog/` release filenames with `strata-storage/CHANGELOG.md` from 3.1.5 through 4.0.0, then inspect `/feed.xml`.

**Root cause** — Those earlier releases did not receive their own docs posts when published.

**Fix** — Add a sourced content-map row and Story Gate 2 approval for each missing release note, review each post, obtain Story Gate 4 publication approval, then deploy and check the feed and sitemap. Preserve the original release dates and avoid presenting retrospective writing as contemporaneous.

### ISSUE-004 — Comparison pages still measure Strata Storage 3.1.4

**Status:** OPEN · **Priority:** P1 · **Reported:** 2026-12-03 from the production dependency currency pass · **Affects:** `docs/compare/` public pages

**Symptom** — All 12 comparison tables show Strata Storage 3.1.4 and its 7 Nov 2026 bundle size after the package reached 4.0.1. The comparison index also dates competitor checks to 7 Nov. Examples: `docs/compare/localforage.md:68`, `docs/compare/capacitor-community-sqlite.md:65-66`, `docs/compare/unstorage.md:74`, and `docs/compare/index.md:18-29`. The 3.1.4 measurements remain valid historical observations; relabeling their numbers as 4.x would be false.

**Repro** — Open any comparison page and read its "npm version" and "Bundle size" rows; compare with the published `strata-storage` version and a fresh bundle measurement.

**Root cause** — The tables are dated research snapshots and have not been refreshed since the 4.x release.

**Fix** — Recheck the competitors' live pricing/features and Strata Storage 4.0.1's shipped side, measure the 4.0.1 bundle from a cited source, update all 12 pages and the index with the new check date, then verify local and live renders. Keep the old 3.1.4 numbers attached to their original date until that research is complete.


