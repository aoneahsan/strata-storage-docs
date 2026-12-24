---
title: Strata Storage migration guide
sidebar_position: 9
topics: [migration, capacitor, web]
description: "Upgrade to the current Strata Storage setup: defineStorage() on the web, opt-in Capacitor adapter registration, what happens to existing keys, and how to check."
---

# Strata Storage Migration Guide

The main package exports the `Strata` class, but `new Strata()` starts with **no registered adapters**. Use `defineStorage()` for the standard web set, or register adapters explicitly before calling storage methods. Native adapters live in the `strata-storage/capacitor` entry point.

## From 4.x to 5.0 {#from-4x-to-50}

**4.x is closed and gets no more releases.** Use 5.x.

**A failed read throws.** `get()` on the four native stores, `localStorage`, `sessionStorage` and the Cache API used to
answer `null` both when nothing was stored and when the read failed. A failure now rejects with the new
`StorageReadError` (`code: 'STORAGE_READ_FAILED'`); `null` means nothing is stored. If you treat `null` as "signed
out", you no longer sign people out over a locked key store.

```typescript
import { StorageReadError } from 'strata-storage';

try {
  const session = await storage.get('session', { storage: 'secure' });
  if (session === null) showSignIn();
} catch (error) {
  if (error instanceof StorageReadError) retryLater();
  else throw error;
}
```

**`secure` never falls back to an unencrypted store.** With `defaultStorages: ['secure', 'localStorage']` and no native
adapters registered, 4.x wrote the value to `localStorage`. 5.0 throws. Set `allowInsecureFallback: 'web'` to permit it
in browsers only, or `true` to permit it everywhere. Any other store in the list that nothing registered is still
skipped, with one console warning.

```typescript
const storage = defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
await registerCapacitorAdapters(storage);
```

**The ready-made `storage` moved to `strata-storage/default`,** with `ensureInitialized` and the default export.
Importing `strata-storage` no longer builds an instance. Taking one small export from it now costs 0.3 kB gzipped, down
from 20.4 kB. An app that calls `defineStorage()` still carries the web adapters, and grows by 0.9 kB.

```diff
- import { storage } from 'strata-storage';
+ import { storage } from 'strata-storage/default';
```

**`strata-storage/capacitor` imports `@capacitor/core` itself.** It used to look for the plugin on
`window.Capacitor`, which works only after the app has loaded `@capacitor/core`. Before that, every native store
reported itself unavailable, for good.

**The plugin's browser version no longer offers `secure`.** It kept those values in plain IndexedDB.

**Android encryption uses keys held in the Android Keystore** (AES-256-GCM for entries, HMAC-SHA256 for their names)
in place of Jetpack's deprecated `EncryptedSharedPreferences`. Values written by 4.x move to the new file the first
time each is read; the old copy goes only after the new one is on disk. The Gradle deprecation note is gone. If your
own native code opens the old file directly, read those values through Strata instead.

## Web Setup

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

The factory registers the web adapters and initializes lazily on the first operation. Calling `initialize()` yourself is optional. A manual `new Strata()` setup must call `registerWebAdapters(storage)` or `storage.registerAdapter(...)` before use.

## Capacitor Setup

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: Capacitor.isNativePlatform()
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First draft' });
```

`registerCapacitorAdapters()` registers Preferences, SQLite, Secure and Filesystem on a native Capacitor platform, then refreshes the instance. It does nothing to native registration in a browser. Import it from the Capacitor subpath, not the package root.

## Existing Keys

The web `localStorage` and `sessionStorage` adapters now write with the `strata:` physical key prefix. The library can adopt its own older unprefixed storage envelopes on read. If an external script reads a physical key directly before Strata loads, configure `keyPrefix: false` and test that reader before upgrading; [configuration](./configuration.md#key-ownership) explains the ownership check.

## Verify the Migration

1. Build with the current package exports and inspect every custom `new Strata()` instance for registration.
2. Read a known pre-upgrade key, write a new value, reload and read it back.
3. On iOS and Android, sync the native project and run the [device verification guide](./guides/platforms/device-verification.md). Browser tests cannot prove native persistence.
