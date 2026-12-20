---
title: Moving from store2 to Strata Storage
sidebar_label: From store2
description: Swap store2's store.get and store.set for Strata Storage's synchronous calls, map namespaces, and copy localStorage values without touching Strata's own keys.
topics: [migration, compare]
last_update:
  date: 2026-12-20
---

# Moving from store2

store2 is synchronous and so are Strata's `localStorage` and `sessionStorage` calls, so most of this is a rename. For a site that only touches those two areas, store2 is the smaller package and a move buys you nothing. The move earns its keep only when values also need IndexedDB, a cookie, the URL or a native store.

## The rename, call by call

| store2 | Strata Storage |
|---|---|
| `store.set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage' })` |
| `store.get(key)` | `storage.getSync(key, { storage: 'localStorage' })` |
| `store.remove(key)` | `storage.removeSync(key, { storage: 'localStorage' })` |
| `store.has(key)` | `storage.hasSync(key, { storage: 'localStorage' })` |
| `store.keys()` | `storage.keysSync(undefined, { storage: 'localStorage' })` |
| `store.session.set(key, value)` | `storage.setSync(key, value, { storage: 'sessionStorage' })` |
| `store.namespace('cart').set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage', namespace: 'cart' })` |

The sync calls can't encrypt or compress. Those need the async `set()` and `get()`.

## Copy what's there

store2 keeps plain JSON strings under your key. Strata writes under a `strata:` prefix inside its own envelope, so the two can share `localStorage` while you copy. `store.getAll()` sees every key in the area, including Strata's, so skip those.

```ts
import store from 'store2';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export function moveFromStore2(): void {
  if (storage.getSync<boolean>('moved:store2')) return;
  for (const [key, value] of Object.entries(store.getAll())) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) storage.setSync(key, value);
  }
  storage.setSync('moved:store2', true);
}
```

Your old keys stay in place until you remove them, and other code may own some of them, so list the ones you're deleting by name. [Key ownership](../configuration.md#key-ownership) explains what Strata will and won't touch.

If you'd rather move one raw value and drop the original in the same step, `storage.importRawSync('theme', 'theme', { storage: 'localStorage' })` does that, but it keeps the raw string, so you'd call `JSON.parse` on what comes back.

## store2's own description

From store2's README and npm entry, read 20 Dec 2026: localStorage, sessionStorage, and no runtime dependencies. The README on its main branch now also describes a cookie area and an async IndexedDB area for the 3.0.0 release candidates; 2.14.4, the version `npm install store2` gives you, doesn't have them. They don't mention the URL, native stores or one API across web and native, so those rows are hidden here. Not mentioned isn't the same as missing. [Check store2 yourself](https://github.com/nbubna/store), or open the [side-by-side page](https://stratastorage.aoneahsan.com/compare/store2).

| Store or capability | store2 | Strata Storage |
|---|---|---|
| localStorage | Yes ([source](https://github.com/nbubna/store/blob/master/README.md), 20 Dec 2026) | Yes |
| IndexedDB | Partly. `store2/indexeddb` is described for the 3.0.0 release candidates on the npm `next` tag, not for 2.14.4 ([source](https://github.com/nbubna/store/blob/master/README.md), 20 Dec 2026) | Yes |
| sessionStorage | Yes ([source](https://github.com/nbubna/store/blob/master/README.md), 20 Dec 2026) | Yes |
| Cookies | Partly. `store2/cookie` is described for the 3.0.0 release candidates on the npm `next` tag, not for 2.14.4 ([source](https://github.com/nbubna/store/blob/master/README.md), 20 Dec 2026) | Yes |
| No runtime dependencies | Yes ([source](https://registry.npmjs.org/store2/latest), 20 Dec 2026) | Yes |

| Package fact | store2 | Strata Storage |
|---|---|---|
| Licence | MIT ([source](https://registry.npmjs.org/store2/latest)) | MIT ([source](https://registry.npmjs.org/strata-storage/latest)) |
| npm version | 2.14.4 | 4.0.1 |
| Bundle size | 1,645 bytes gzipped, 4,503 minified, version 2.14.4, 7 Nov 2026 ([source](https://bundlephobia.com/api/size?package=store2)) | 21,468 bytes gzipped, 79,645 minified, version 3.1.4, 7 Nov 2026 ([source](https://bundlephobia.com/api/size?package=strata-storage)) |
| Weekly downloads | 3,019,468, 13 Dec 2026 to 19 Dec 2026 ([source](https://api.npmjs.org/downloads/point/last-week/store2)) | 523, 13 Dec 2026 to 19 Dec 2026 ([source](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Bundlephobia would not answer on 20 Dec 2026, so the bundle sizes are the ones it gave on 7 Nov 2026, for the versions named in that row.
