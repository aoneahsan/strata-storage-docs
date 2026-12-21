---
slug: strata-storage-3-1-1
title: Strata Storage 3.1.1
date: 2026-10-21
description: "Strata Storage 3.1.1 fixes same-key raw imports, so importing an entry under its own key keeps the migrated value instead of losing it (ISSUE-14)."
---

Same-key raw imports keep the migrated value (ISSUE-14).

<!-- truncate -->

## Fixed

- **Same-key raw imports preserve the migrated value** (ISSUE-14). When `keyPrefix: false` makes the named raw source and destination the same physical key, `importRawSync` now keeps the newly written Strata envelope instead of deleting it. Distinct-key imports still remove the source only after the destination write succeeds.

Full history: [the changelog](/reference/changelog). Install: `yarn add strata-storage@3.1.1`.

The [`importRawSync()` reference](/api/core/strata#importrawsync) shows how a raw import works, including the same-key case this release fixes.
