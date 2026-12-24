---
slug: strata-storage-3-1-6
title: Strata Storage 3.1.6
description: "Strata Storage 3.1.6 leaves encryption, compression and sync code out of your bundle until you turn them on, about 11 kB minified. The API is unchanged."
date: 2026-11-17
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

Stores that leave [encryption](/guides/features/encryption), [compression](/guides/features/compression) and [sync](/guides/features/sync) off no longer carry the code for them.

<!-- truncate -->

`Strata` now loads those three managers during `initialize()`, and only when your configuration turns the feature on. That is
about 11 kB of minified code. In one app that uses the package, the first load fell by 3.3 kB gzipped. The API and the
behaviour at run time are unchanged, and all three managers are still exported.

Written on 24 December 2026 from the changelog. For the current version, see the [changelog](/reference/changelog).
