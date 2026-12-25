---
slug: strata-storage-5-0-1
title: Strata Storage 5.0.1
description: Encrypted writes no longer keep every derived key in memory, and six options that never did anything are deprecated. Behavior and data formats stay the same.
date: 2026-12-25
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## What changed in Strata Storage 5.0.1?

The encryption key cache has a limit. [Every encrypted write](/guides/features/encryption/) uses a new salt, so each one added a derived key that stayed in memory until the page closed. The newest 100 are kept.

<!-- truncate -->

[Options that never did anything](/configuration/) are marked as such: `native`, the top-level `cache`, `performance`, `debug.logOperations`, `debug.logPerformance` and `sync.interval`. They still type-check and are still ignored; the next major version removes them.

`rxjs`, which `strata-storage/angular` imports, is declared as an optional peer. The largest source files are split into smaller ones. What the package exports, and how it behaves, is the same.

Upgrade a Capacitor 9 app with:

```bash
yarn add strata-storage@5.0.1
```

Read the [full changelog](https://stratastorage-docs.aoneahsan.com/reference/changelog/) for the release record.
