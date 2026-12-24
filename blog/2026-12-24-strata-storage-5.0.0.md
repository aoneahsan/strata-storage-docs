---
slug: strata-storage-5-0-0
title: Strata Storage 5.0.0
description: Five fixes for cases where Strata carried on quietly while data was unreachable or unencrypted. Four change what your code sees, so it is a major release.
date: 2026-12-24
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## What changed in Strata Storage 5.0.0?

Five fixes for cases where Strata carried on quietly while data was unreachable or unencrypted. Four of them change what your code sees, so this is a major release.

<!-- truncate -->

### Breaking

- **A failed read throws.** `get()` on the four native stores, `localStorage`, `sessionStorage` and the Cache API used to answer `null` both when nothing was stored and when the read failed. A failure now rejects with the new `StorageReadError` (`code: 'STORAGE_READ_FAILED'`); `null` means nothing is stored. If you treat `null` as "signed out", you no longer sign people out over a locked key store.
- **`secure` never falls back to an unencrypted store.** With `defaultStorages: ['secure', 'localStorage']` and no native adapters registered, 4.x wrote the value to `localStorage`. 5.0 throws. Set `allowInsecureFallback: 'web'` to permit it in browsers only, or `true` to permit it everywhere. Any other store in the list that nothing registered is still skipped, with one console warning.
- **The ready-made `storage` moved to `strata-storage/default`,** with `ensureInitialized` and the default export. Importing `strata-storage` no longer builds an instance. Taking one small export from it now costs 0.3 kB gzipped, down from 20.4 kB. An app that calls `defineStorage()` still carries the web adapters, and grows by 0.9 kB.
- **`strata-storage/capacitor` imports `@capacitor/core` itself.** It used to look for the plugin on `window.Capacitor`, which works only after the app has loaded `@capacitor/core`. Before that, every native store reported itself unavailable, for good.
- **The plugin's browser version no longer offers `secure`.** It kept those values in plain IndexedDB.

### Changed

- **Android encryption uses keys held in the Android Keystore** (AES-256-GCM for entries, HMAC-SHA256 for their names) in place of Jetpack's deprecated `EncryptedSharedPreferences`. Values written by 4.x move to the new file the first time each is read; the old copy goes only after the new one is on disk. The Gradle deprecation note is gone. If your own native code opens the old file directly, read those values through Strata instead.
- Native errors carry their cause in the message.
- Development dependencies and the demo app are on current releases.

### Fixed

- A tab whose IndexedDB connection or Cache was closed by another tab reopens it on the next call. It used to fail until the page reloaded.
- iOS: the storage classes no longer mark methods `@objc` that Objective-C cannot represent, which the Swift compiler rejects. The iOS sources in this release have not been compiled; if your build reports an error, please open an issue.
- Android and iOS report a damaged SQLite row or file instead of treating it as missing.

### Deprecated

- **4.x is closed and gets no more releases.** Use 5.x. Follow the [migration steps](https://stratastorage-docs.aoneahsan.com/migration/#from-4x-to-50).

```bash
yarn add strata-storage@5.0.0
```

Read the [full changelog](https://stratastorage-docs.aoneahsan.com/reference/changelog/) for the release record.
