---
title: Strata Storage changelog
topics: [releases, capacitor]
description: "Every Strata Storage release by version and date, from 5.0, where a failed read throws instead of returning null, back to the first release."
---

# Changelog

All notable changes to Strata Storage will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [5.0.1] - 2026-12-25

### Fixed

- **The encryption key cache has a limit.** Every encrypted write uses a new salt, so each one added a derived key that
  stayed in memory until the page closed. The newest 100 are kept.
- `rxjs`, which `strata-storage/angular` imports, is declared as an optional peer.
- README and AI guide links open the docs page directly, without a redirect.

### Changed

- The largest source files are split into smaller ones. What the package exports, and how it behaves, is the same.

### Deprecated

- **Options that never did anything are marked as such** (ISSUE-33): `native`, the top-level `cache`, `performance`,
  `debug.logOperations`, `debug.logPerformance` and `sync.interval`. They still type-check and are still ignored; the next
  major version removes them.

## [5.0.0] - 2026-12-24

Five fixes for cases where Strata carried on quietly while data was unreachable or unencrypted. Four of them change
what your code sees, so this is a major release.

### Breaking

- **A failed read throws.** `get()` on the four native stores, `localStorage`, `sessionStorage` and the Cache API used to
  answer `null` both when nothing was stored and when the read failed. A failure now rejects with the new
  `StorageReadError` (`code: 'STORAGE_READ_FAILED'`); `null` means nothing is stored. If you treat `null` as "signed
  out", you no longer sign people out over a locked key store.
- **`secure` never falls back to an unencrypted store.** With `defaultStorages: ['secure', 'localStorage']` and no native
  adapters registered, 4.x wrote the value to `localStorage`. 5.0 throws. Set `allowInsecureFallback: 'web'` to permit it
  in browsers only, or `true` to permit it everywhere. Any other store in the list that nothing registered is still
  skipped, with one console warning.
- **The ready-made `storage` moved to `strata-storage/default`,** with `ensureInitialized` and the default export.
  Importing `strata-storage` no longer builds an instance. Taking one small export from it now costs 0.3 kB gzipped, down
  from 20.4 kB. An app that calls `defineStorage()` still carries the web adapters, and grows by 0.9 kB.
- **`strata-storage/capacitor` imports `@capacitor/core` itself.** It used to look for the plugin on
  `window.Capacitor`, which works only after the app has loaded `@capacitor/core`. Before that, every native store
  reported itself unavailable, for good.
- **The plugin's browser version no longer offers `secure`.** It kept those values in plain IndexedDB.

### Changed

- **Android encryption uses keys held in the Android Keystore** (AES-256-GCM for entries, HMAC-SHA256 for their names)
  in place of Jetpack's deprecated `EncryptedSharedPreferences`. Values written by 4.x move to the new file the first
  time each is read; the old copy goes only after the new one is on disk. The Gradle deprecation note is gone. If your
  own native code opens the old file directly, read those values through Strata instead.
- Native errors carry their cause in the message.
- Development dependencies and the demo app are on current releases.

### Fixed

- A tab whose IndexedDB connection or Cache was closed by another tab reopens it on the next call. It used to fail until
  the page reloaded.
- iOS: the storage classes no longer mark methods `@objc` that Objective-C cannot represent, which the Swift compiler
  rejects. The iOS sources in this release have not been compiled; if your build reports an error, please open an issue.
- Android and iOS report a damaged SQLite row or file instead of treating it as missing.

### Deprecated

- **4.x is closed and gets no more releases.** Use 5.x. Steps: [migration guide](../migration.md#from-4x-to-50)

## [4.0.1] - 2026-12-03

### Changed

- Development dependencies and the demo app were updated to current supported releases, including Android Gradle Plugin 9.5.3, Gradle 9.9.3, Google Services 4.6.0 and AndroidX WebKit 1.18.0.
- Android library lint now fails on errors. The demo release build shrinks resources so the AGP lint report completes without the earlier warning.

The storage API, data formats, Capacitor 9 peer range and zero-runtime-dependency contract are unchanged.

## [4.0.0] - 2026-12-01

### Changed

- The native plugin targets Capacitor 9, Android API 26 or newer, and iOS 16 or newer. Capacitor 8 apps can stay on 3.x, which gets no more releases.
- Android supplies R8 consumer rules to host apps. The plugin build uses Android Gradle Plugin 9.4.1 and compiles against API 37.
- Development dependencies were updated to current supported stable releases. TypeScript remains on 6.0.3 while the lint parser does not support TypeScript 7.

## [3.1.7] - 2026-11-20

### Documentation

- The README lists the npm package, website, docs and every published platform. No code change.

## [3.1.6] - 2026-11-17

### Changed

- `Strata` loads the encryption, compression and sync managers when those features are enabled during `initialize()`. Apps that leave them off avoid carrying that code in the initial bundle. The public API and runtime behaviour are unchanged.

## [3.1.5] - 2026-11-16

Maintenance release: no API or runtime change. The README's Node requirement and development toolchain were refreshed.

## [3.1.4] - 2026-10-31

### Fixed

- The optional Firebase adapter names `firestore` and `realtime` are now accepted by the public TypeScript `storage` option after the integration registers them. Runtime behavior is unchanged.
- The package README's release summary and maintainer workflow match the current process.

## [3.1.3] - 2026-10-31

Documentation only: no code, API or `dist/` change.

### Changed

- **README:** the CI badge is gone (releases are built and verified locally; there is no hosted CI), and the
  Limitations section says the gates run before every release.

## [3.1.2] - 2026-10-30

No JavaScript or API change: `dist/` is equivalent to 3.1.1's.

### Removed

- **The `postinstall` script.** Installing the package no longer runs anything in your project; the setup
  steps it printed (including `npx cap sync` for Capacitor apps) are in the README's Quick Start.

### Changed

- **The `npx strata-storage` CLI moved from `scripts/` to `bin/`.** The command is unchanged.
- **Android:** the fallback `compileSdkVersion` and `targetSdkVersion` (used only when your app does not set
  them) are now 36. Your app's own values still win.
- **Build and gates:** `tsc` + `tsc-alias` replace the custom build script, and `yarn gates` runs typecheck,
  lint, build and a Vitest suite against the built `dist/` (the storage-ownership predicate and the README
  version row).

## [3.1.1] - 2026-10-21

### Fixed

- **Same-key raw imports preserve the migrated value** (ISSUE-14). When `keyPrefix: false` makes the named raw source and destination the same physical key, `importRawSync` now keeps the newly written Strata envelope instead of deleting it. Distinct-key imports still remove the source only after the destination write succeeds.

## [3.1.0] - 2026-09-24

### Added

- **`importRawSync(rawKey, key, options)`** — adopt ONE foreign `localStorage` / `sessionStorage` entry,
  named by its exact physical key, into a strata key, deleting the original. The migration path for data
  written by something other than this library (a pre-strata zustand store, a raw `setItem`), which the
  implicit paths deliberately never adopt. The raw string is kept as-is; an existing value at `key` wins and
  nothing is moved. Found while moving ZTools' 22 zustand stores onto strata.

### Fixed

- **`sessionStorage` keys were not prefixed** (ISSUE-13). 3.0.0 documented both web areas as written under
  `strata:`, but `SessionStorageAdapter`'s constructor defaulted its prefix to `''`, overriding the shared
  default. It now uses `DEFAULT_WEB_KEY_PREFIX`; existing bare envelope keys migrate themselves on read.

## [3.0.1] - 2026-09-24

### Fixed

- **Android: consuming apps on current AGP failed to configure `:strata-storage`** (ISSUE-12).
  `android/build.gradle` referenced `getDefaultProguardFile('proguard-android.txt')`, which current Android
  Gradle Plugin versions reject at configuration time because it includes `-dontoptimize` — so the whole
  app build failed even though the library sets `minifyEnabled false`. Now uses
  `proguard-android-optimize.txt`, like every official Capacitor plugin. No JavaScript or API change.

## [3.0.0] - 2026-09-01

:::danger Breaking — web adapter keys are now prefixed
`localStorage` and `sessionStorage` keys are written under **`strata:`**. Existing data migrates itself on
read, so most consumers do nothing — but **set `keyPrefix: false` if anything outside this library reads a
physical key directly** (a pre-paint theme script, a logger reading its own level). Migration keeps the
data reachable through this library; it cannot fix a hard-coded reader.
:::

### Breaking

- **`localStorage`/`sessionStorage` default to the `strata:` key prefix** (`DEFAULT_WEB_KEY_PREFIX`,
  exported). 2.9.0 made an unprefixed keyspace *safe* — a key is ours only if its value is a
  `StorageValue` envelope — and this makes it tidy too, so our keys are identifiable by name.
  `cookies` (already `strata_`), `indexedDB`, `cache`, `memory` and `url` are unchanged: none of them
  share a keyspace with other scripts. `namespace` is unaffected and composes as
  `<keyPrefix><namespace>:<key>`.

### Added

- **`keyPrefix`** — `false` (or `''`) restores pre-3.0 behaviour; a string sets your own prefix. A
  per-adapter `adapters.localStorage.prefix` still wins.
- **`migrateLegacyKeys`** (default `true`) — adopt pre-3.0 unprefixed entries on read.

### Migration

A miss at `strata:<key>` falls back to the bare `<key>`; if the value is one of ours it is moved under the
prefix and returned. Three properties, each verified in a browser:

- **Per key, on read — never a bulk sweep.** A sweep would adopt every unprefixed envelope on the origin,
  including keys belonging to an instance that opted out or a sibling app still on 2.x.
- **Never adopts a value that is not ours.** A third-party key such as Microsoft Clarity's `_cltk` is
  left exactly where it is.
- **Never overwrites.** A value already at the prefixed key wins; the legacy entry is left alone.

Two applications sharing one origin with one still on 2.x: set `migrateLegacyKeys: false` on the upgraded
one, or better, give each a `namespace` — they were already colliding before this release.

### Fixed

- **A live timer no longer keeps a Node process alive.** A short-lived script that created an instance and
  never called `close()` did not exit — measured hanging until killed at 120s, now exits immediately.

## [2.9.0] - 2026-09-01

**Closes the entire consumer-reported issue queue.** No API changes and no data migration — every key
stays exactly where it is.

### Fixed

- **Web adapters no longer treat other applications' keys as their own.** `localStorage`,
  `sessionStorage` and cookies are shared with every script on the origin, and the default key prefix is
  empty — so a name test matched every key there. An adapter now identifies its own data by **shape**: a
  key is its own only when the stored value is a `StorageValue` envelope. This ends the
  `Failed to get key … is not valid JSON` error stream (Microsoft Clarity's `_cltk` was the usual
  trigger), keeps `keys()` to keys this library wrote, and closes two data-loss paths — the TTL sweep
  deleting a foreign key whose JSON carried an expired `expires`, and an unfiltered `clear()` wiping the
  origin. See [Troubleshooting](./troubleshooting.md) and
  [Configuration ▸ key ownership](../configuration.md#key-ownership).
- **An unscoped `subscribe()` no longer throws.** It fanned out across every registered adapter and
  `indexedDB` threw `NotSupportedError`, commonly killing application boot. Non-observable backends are
  skipped. See [`subscribe()`](../api/core/strata.md#subscribe).
- **Per-adapter configuration reaches the adapter.**
  `defineStorage({ adapters: { localStorage: { prefix: 'app:' } } })` was a silent no-op on the
  synchronous path, which is usable before `initialize()` resolves. Configuration is now applied
  synchronously at registration.
- **`defaultStorages` protects the synchronous path too** — with `localStorage` unavailable, `setSync`
  now falls through to the next listed backend instead of throwing.
- **`clear({ expiredOnly: true })` was a guaranteed no-op** on `localStorage`, `sessionStorage` and
  cookies, and **`cleanupExpired()` reported `0`** while doing the work. Both corrected.
- **`setLogLevel` / `getLogLevel` are now exported.** They were documented but unreachable — and they
  matter now, because skipped foreign keys are reported at `debug`.
- **Documentation corrections.** The `localStorage` adapter page said `prefix` defaults to `'strata_'`;
  it defaults to `''`. The Capacitor `preferences` page documented a `prefix` option that does not exist.

### Changed

- `adapters: { <name>: false }` now skips **registration**, not just initialization. Note that
  `defaultStorages` is *not* a registration list — it picks the default adapter, while multi-adapter
  operations span everything registered.

### Coming in 3.0.0

A real default key prefix for the web adapters, built on this release's shape check, with migrate-on-read
and an opt-out for consumers whose physical key names are frozen.

## [2.8.5] - 2026-07-25

README, packaging and metadata pass. The at-a-glance version row no longer ships stale, `CHANGELOG.md`
is included in the tarball, `funding` and a canonical `repository.url` were added, and `homepage` points
at this documentation site. `dist/package.json` was reduced to a two-field module marker so a publish
from `dist/` cannot ship the wrong tree. No runtime code changes across 2.8.2–2.8.5.

:::caution 2.8.2 was a bad release
`2.8.2` was published from a stale tree: its bundled docs omitted the required `npx cap sync` native
setup step. It is deprecated on npm. Use 2.8.3 or later.
:::

## [2.8.1] - 2026-06-30

Documentation and metadata release — **no runtime code changes, no API changes**. Bug reports now
route to [GitHub Issues](https://github.com/aoneahsan/strata-storage/issues); the AI Integration
Guide documents the `npx cap sync` native step, the `registerCapacitorAdapters()` helper, and the
TypeScript `moduleResolution: "bundler" | "nodenext"` requirement for subpath types. See the root
`CHANGELOG.md` for the full list.

## [2.8.0] - 2026-06-27

**License change: Apache-2.0 → MIT.** A loosening of terms requiring no code changes on your part —
the only condition is retaining the copyright and license notice. Versions at or before 2.7.1 remain
available under Apache-2.0; 2.8.0 and later are MIT.

## [2.7.0] - 2026-06-24

Audit-driven correctness and truthfulness release. No public API surface was
removed beyond dead config; the focus is making documented behavior match the
code. See the root `CHANGELOG.md` for the full itemized list.

### Fixed
- Combined `compress` + `encrypt` pipeline now round-trips correctly.
- `clear({ olderThan })`, key/value validation, and `close()` state reset behave
  as documented.
- `import()`/`snapshot()` round-trip metadata; auto-backup no longer self-nests.
- `QueryOptions` (`limit`/`skip`/`sort`/`select`) are honored and `query()`
  decodes results; multi-adapter TTL cleanup and namespace key isolation work.
- Encryption works in Node/SSR environments.

### Changed
- Default storage order is now persistent-first.
- **Compression is restricted to the `lz` algorithm** — `gzip` was never
  implemented and the option type is now `algorithm?: 'lz'`.

### Removed
- Dead `strategy` config and the unused `StorageStrategy` type (type cleanup).

## [2.6.1] - 2026-05-29

### Changed
- Documentation patch release: README and AI integration guide were refreshed to
  cover the 2.6.0 native parity features.
- Development dependency patch updates only; no runtime/API behavior changed
  from 2.6.0.

## [2.6.0] - 2026-05-27

### Added
- **SQLite multi-store** — the `database` and `table` options are now honored on
  iOS and Android, so multiple independent SQLite stores (distinct database files
  and/or tables) no longer collapse into a single physical table. Use separate
  `defineStorage` instances (or distinct `database`/`table` config) to keep
  stores isolated.
- **Native filesystem backend** — `FilesystemAdapter` now works on iOS and
  Android (it was previously unavailable on every platform). One file per key
  under the app's documents/files directory (`strata_storage/`), storing the full
  value wrapper as JSON, with atomic writes; `isAvailable()` now returns `true`.
- **`size(true)`** — native SQLite and filesystem backends now
  return the `{ keys, values, metadata }` byte breakdown (the flag was previously
  ignored, returning only `{ total, count }`).

### Fixed
- **SQLite value round-trip** — native `get` now returns the full `StorageValue`
  wrapper (`{ value, created, updated, expires, tags, metadata }`) instead of a
  raw blob, so TTL, tags, and metadata survive a write→read cycle on iOS and
  Android. Corrupt/legacy rows are treated as a miss instead of throwing.
- **Filesystem key/temp-file collision** — in-flight temp files now live in a
  reserved staging subdirectory, so a key whose name resembles a temp file (e.g.
  `"backup.tmp"`) is never skipped by `keys()`/`size()` or wrongly deleted by
  `clear()`.
- **`size().total` consistency** — native backends now include key bytes in
  `total`, matching the web adapters' convention.
- **iOS SQLite bind safety** — text/blob binds use `SQLITE_TRANSIENT`, removing a
  latent use-after-free for transient Swift buffers.

### Changed
- **`androidx.security:security-crypto`** upgraded `1.1.0-alpha06` → `1.1.0`
  (stable). The `EncryptedSharedPreferences` / `MasterKey` API is unchanged.
- The native SQLite database file now resolves from the `database` option
  (default `strata_storage` → `strata_storage.db`); table identifiers are
  sanitized to `[A-Za-z0-9_]`. Stored values remain bound parameters.
- Marketing website tooling migrated to Yarn 4 (Corepack).

### Notes
- The native iOS/Android changes in this release are code-complete and reviewed
  but require on-device verification — follow
  `docs/guides/platforms/device-verification.md`. Web/browser functionality is
  validated by the quality gates (typecheck + build + lint); the project ships no
  automated test runner.

## [2.5.0] - 2026-05-26

### Added
- **Framework-agnostic, provider-free usage** — `defineStorage()` returns a
  ready-to-use instance you can create once and use anywhere, with no
  Provider/DI required (Zustand-style). `createStrataHooks(instance)` (React),
  `createStrataComposables(instance)` (Vue), and `provideStrata(instance)`
  (Angular) bind to a created instance; the Provider/Plugin/Service APIs remain
  optional.
- **Synchronous API** — `getSync`/`setSync`/`removeSync`/`hasSync`/`keysSync`/
  `clearSync` for sync-capable adapters (memory, localStorage, sessionStorage,
  cookies, url). Async-only backends (indexedDB, cache, native) throw a clear
  error; sync set with encrypt/compress also throws (those are async).
- **URL-state adapter** (`URLAdapter`) — persist state in the query string
  (default) or hash fragment, with `popstate`/`hashchange` change events.
- **Disaster recovery** (all opt-in) — FNV-1a integrity checksums with
  corruption detection, durable write-verify-readback, mirroring to backup
  adapters with read-repair, and `snapshot()`/`restore()` plus scheduled
  `autoBackup`.
- Exported integrity helpers (`computeChecksum`/`verifyChecksum`) and error
  classes (e.g. `IntegrityError`) for `instanceof` use.

### Fixed
- **The React/Vue/Angular entry points are now actually built and shipped** —
  `strata-storage/react|vue|angular` previously resolved to files that were
  never compiled into `dist/`, so every framework import failed.
- Multi-adapter operations (`keys`/`clear`/`size`/`subscribe` with no explicit
  `storage`) now span all registered adapters instead of only the default.
- Cross-tab sync now applies received changes to local memory/IndexedDB/cache
  adapters (previously broadcasts were sent but never applied).
- AES-CBC now uses a correct 16-byte IV.
- Security: prototype-pollution guards in deep-merge/import/restore, ReDoS-capped
  regex, and `SameSite=Lax` + automatic `Secure` cookie defaults.
- iOS native plugin now registers with Capacitor (it had no registration and was
  non-functional); added missing native methods on iOS and Android; Keychain
  accessibility hardened.

### Changed
- All diagnostic output now routes through a level-gated internal logger
  (default `warn`); the library no longer writes to the consumer console by
  default. Toggle with `new Strata({ debug: { enabled: true } })`.
- Dependencies updated to latest stable (including TypeScript 6 and ESLint 10).
  The default instance initializes lazily, so importing the package performs no
  I/O. Current quality gates are typecheck, build, lint, and CI; the project no
  longer ships an automated test runner.

## [2.4.1] - 2024-12-26

### Added
- Framework integration exports for React, Vue, and Angular
- Comprehensive root README.md
- Complete reference documentation (changelog, troubleshooting, FAQ)
- Missing API feature documentation
- SVG assets policy in CLAUDE.md

### Fixed
- Package.json exports now include framework integrations
- Node.js version requirement aligned with documentation (18.0.0+)
- Broken links in documentation

### Changed
- Updated documentation structure for better navigation
- Improved installation instructions

## [2.4.0] - 2024-12-20

### Added
- Firebase adapter integration
- Enhanced TypeScript types
- Capacitor plugin structure

### Changed
- Improved error handling across all adapters
- Optimized IndexedDB performance

### Fixed
- Cross-tab sync issues in Safari
- TTL expiration edge cases

## [2.3.0] - 2024-12-15

### Added
- Advanced query engine with tag-based filtering
- Data migration utilities
- Compression threshold configuration
- Custom serialization support

### Changed
- Improved encryption performance
- Better memory management for large datasets

### Fixed
- Memory leak in subscription system
- Edge cases in TTL cleanup

## [2.2.0] - 2024-12-10

### Added
- Cross-tab synchronization feature
- BroadcastChannel support for modern browsers
- Storage event fallback for older browsers

### Changed
- Enhanced subscription API
- Improved event handling

### Fixed
- Race conditions in concurrent operations
- Storage quota detection in private browsing

## [2.1.0] - 2024-12-05

### Added
- Compression support using LZ-string algorithm
- Configurable compression threshold
- Automatic compression for large objects

### Changed
- Optimized serialization/deserialization
- Improved type safety

### Fixed
- Issues with null/undefined values
- Circular reference handling

## [2.0.0] - 2024-12-01

### Added
- Complete rewrite with zero dependencies
- Native mobile support via Capacitor
- Encryption using Web Crypto API
- TTL (Time-To-Live) support
- Multiple storage adapter system

### Changed
- **BREAKING**: New API design for consistency
- **BREAKING**: Removed dependency on @capacitor/preferences
- **BREAKING**: Changed configuration structure

### Removed
- All external runtime dependencies

### Migration Guide
See [MIGRATION.md](../migration.md) for detailed migration instructions from v1.x to v2.x.

## [1.5.0] - 2024-11-15

### Added
- Cookie storage adapter
- Cache API adapter
- FileSystem adapter for Capacitor

### Fixed
- IndexedDB transaction handling
- Safari private browsing detection

## [1.4.0] - 2024-11-01

### Added
- SQLite adapter for mobile platforms
- Secure storage using Keychain (iOS) and EncryptedSharedPreferences (Android)
- Batch operations support

### Changed
- Improved error messages
- Better TypeScript types

## [1.3.0] - 2024-10-15

### Added
- React hooks integration
- Vue composables
- Angular services

### Fixed
- Memory adapter data persistence issues
- Edge cases in localStorage fallback

## [1.2.0] - 2024-10-01

### Added
- IndexedDB adapter with Promise-based API
- Automatic fallback chain
- Storage availability detection

### Changed
- Enhanced platform detection
- Improved error handling

## [1.1.0] - 2024-09-15

### Added
- SessionStorage adapter
- Memory storage adapter
- Configuration validation

### Fixed
- localStorage quota exceeded handling
- Type serialization edge cases

## [1.0.0] - 2024-09-01

### Added
- Initial release
- Basic localStorage adapter
- TypeScript support
- Core Strata class
- Simple get/set/remove/clear operations

## Version Numbering

- **Major version** (X.0.0): Breaking changes, API changes
- **Minor version** (0.X.0): New features, backward compatible
- **Patch version** (0.0.X): Bug fixes, backward compatible

## Support Policy

Only the current major version, 5.x, gets releases: features, fixes and dependency updates. Every earlier major is closed. If you're on one, upgrade with the [migration guide](../migration.md).

## Reporting Issues

Found a bug or have a feature request? Please [contact us](https://stratastorage.aoneahsan.com/contact).

## Links

- [Website](https://stratastorage.aoneahsan.com)
- [NPM Package](https://www.npmjs.com/package/strata-storage)
- [Documentation](https://stratastorage-docs.aoneahsan.com)
