---
slug: strata-storage-4-0-1
title: Strata Storage 4.0.1
description: Strata Storage 4.0.1 refreshes the development and Android demo toolchains for Capacitor 9 apps while keeping the storage API and data formats unchanged.
date: 2026-12-03
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## What changed in Strata Storage 4.0.1?

Strata Storage 4.0.1 refreshes the development and Android demo toolchains for Capacitor 9 apps while keeping the storage API and data formats unchanged. Android Gradle Plugin moves to 9.5.3, Gradle to 9.9.3, Google Services to 4.6.0 and AndroidX WebKit to 1.18.0.

<!-- truncate -->

Android library builds now fail on lint errors. The demo release shrinks resources so its lint report completes. Runtime dependencies remain zero. The Capacitor 9 peer range is unchanged. If your app uses Capacitor 8, it can stay on 3.x, which gets no more releases.

Upgrade a Capacitor 9 app with:

```bash
yarn add strata-storage@4.0.1
```

Read the [full changelog](https://stratastorage-docs.aoneahsan.com/reference/changelog/) for the release record.

For the Capacitor 9 setup itself, follow the [Capacitor guide](https://stratastorage-docs.aoneahsan.com/guides/platforms/capacitor/) and then [device verification](https://stratastorage-docs.aoneahsan.com/guides/platforms/device-verification/).
