---
slug: /ai
sidebar_label: "Pour les agents IA"
sidebar_position: 99
title: "Pour les agents IA et les LLM"
keywords: [AI, LLM, agent, integration, strata-storage, machine-readable, recipes]
description: "Une page qui résume strata-storage pour les agents de code IA : points d’entrée, adaptateurs, fonctionnalités, bindings de frameworks, recettes et appels."
---

# Pour les agents IA et les LLM

Cette page est un plan dense de `strata-storage`, sur un seul écran, pour les agents de code IA (Claude Code, Cursor, Copilot, etc.). Elle permet d’intégrer le paquet dans **n’importe quel** projet en associant ses besoins aux bons adaptateurs et aux bonnes fonctionnalités, sans lire tout le site.

> **Paquet :** `strata-storage` · version majeure actuelle **5.x** · MIT · **aucune dépendance d’exécution**. Installation : `npm i strata-storage` (ou `yarn add strata-storage`). Node ≥ 24.13.

> Versions lisibles par une machine : [`/llms.txt`](https://stratastorage-docs.aoneahsan.com/llms.txt) (index) et [`/llms-full.txt`](https://stratastorage-docs.aoneahsan.com/llms-full.txt) (toute la documentation réunie dans un seul fichier, à lire en une fois). Un [`AI-INTEGRATION-GUIDE.md`](https://www.npmjs.com/package/strata-storage) est aussi livré dans le paquet npm.

## Ce que c’est {#what-it-is}

Une seule API clé-valeur **asynchrone + synchrone** sur de nombreux stockages : web (localStorage, IndexedDB, cookies, API Cache, mémoire, URL), mobile natif avec Capacitor (Preferences, Keychain/Keystore, SQLite, Filesystem) et distant facultatif (Firebase). **Aucune dépendance d’exécution** ; celles des frameworks, du natif et de Firebase sont des dépendances peer facultatives. Les fonctionnalités (chiffrement, compression, TTL, requêtes, synchronisation, intégrité/récupération) s’activent à la demande et se combinent sur tout stockage.

## Points d’entrée (table des imports) {#entry-points-import-map}

| Import | Fournit |
|--------|----------|
| `strata-storage` | `Strata`, `defineStorage`, tous les adaptateurs web, `URLAdapter`, les fonctions d’aide. |
| `strata-storage/default` | L’instance `storage` prête à l’emploi et `ensureInitialized`. |
| `strata-storage/capacitor` | `PreferencesAdapter`, `SecureAdapter`, `SqliteAdapter`, `FilesystemAdapter`. |
| `strata-storage/firebase` | `enableFirebaseSync`, `isFirebaseAvailable`. |
| `strata-storage/react` | `createStrataHooks` (sans provider) + `<StrataProvider>`. |
| `strata-storage/vue` | `createStrataComposables` + `StrataPlugin`. |
| `strata-storage/angular` | `provideStrata` / `StrataService` (RxJS). |

## Adaptateurs (à choisir avec `{ storage: '...' }`) {#adapters-pick-by--storage--}

| `storage` | Plateforme | API synchrone ? | Observable | Interrogeable | À utiliser pour |
|-----------|----------|-----------|------------|-----------|----------|
| `memory` | toutes | ✅ | ✅ | ✅ | tests, cache éphémère |
| `localStorage` | web | ✅ | ✅ | ✅ | petites données persistantes |
| `sessionStorage` | web | ✅ | ✅ | ✅ | données de session |
| `indexedDB` | web | ❌ | ❌ | ✅ | données volumineuses / structurées |
| `cookies` | web | ✅ | ❌ | ✅ | petites données lisibles par le serveur |
| `cache` | web | ❌ | ❌ | ✅ | ressources hors ligne / gros blobs |
| `url` | web | ✅ | ✅ | ✅ | état d’interface partageable dans l’URL |
| `preferences` | Capacitor | ❌ | ❌ | ✅ | réglages natifs simples |
| `secure` | Capacitor | ❌ | ❌ | ✅ | secrets (Keychain/Keystore) |
| `sqlite` | Capacitor | ❌ | ❌ | ✅ | données structurées / plusieurs stockages (`database`+`table`) |
| `filesystem` | Capacitor | ❌ | ❌ | ✅ | valeurs en forme de document |
| `firestore` | Firebase | ❌ | ✅ | ✅ | synchronisation de documents entre appareils et utilisateurs |
| `realtime` | Firebase | ❌ | ✅ | ❌ | état partagé à faible latence |

Les adaptateurs à API synchrone prennent en charge `getSync/setSync/...` ; les autres sont uniquement asynchrones. Voir la [référence des adaptateurs](./api/adapters/README.md).

`defineStorage()` enregistre les adaptateurs web tout seul, **sauf `url`** : appelez `storage.registerAdapter(new URLAdapter())` (importé de `strata-storage`) avant d’utiliser `{ storage: 'url' }`. Les adaptateurs natifs demandent `registerCapacitorAdapters()` ; `firestore`/`realtime` demandent `enableFirebaseSync()`.

## Fonctionnalités (à la demande, combinables sur tout stockage) {#features-opt-in-compose-on-any-backend}

| Fonctionnalité | Comment l’activer |
|---------|-------------|
| Chiffrement | configuration `encryption: { enabled, password, algorithm }`, ou à chaque opération `{ encrypt: true, encryptionPassword }` |
| Compression | `{ compress: true }` (algorithme `'lz'`) |
| TTL / expiration | `{ ttl: ms }`; `getTTL`/`extendTTL`/`persist` |
| Requêtes | `query(condition)` compare les champs propres de la valeur stockée (opérateurs à la MongoDB) |
| Étiquettes | `{ tags: [...] }` regroupe des valeurs ; filtrez avec `clear({ tags })` (les étiquettes ne sont PAS interrogeables avec `query()`) |
| Synchronisation entre onglets | `sync: { enabled: true, storages: ['localStorage'] }` |
| Synchronisation entre appareils | `enableFirebaseSync(storage, config)` |
| Intégrité / récupération | `{ integrity, durableWrites, mirror, autoBackup }`; `snapshot()`/`restore()` |
| Espaces de noms | `namespace` (en configuration ou à chaque opération) isole les clés |

Chiffrement (2.7.0) : `AES-GCM` (par défaut, AEAD) ou `AES-CBC` (authentifié par Encrypt-then-MAC) ; PBKDF2 avec 600 000 itérations par défaut. Voir l’[API de chiffrement](./api/features/encryption.md).

## Bindings de frameworks (sans provider) {#framework-bindings-provider-free}

```ts
// React
import { createStrataHooks } from 'strata-storage/react';
export const { useStorage } = createStrataHooks(defineStorage());

// Vue
import { createStrataComposables } from 'strata-storage/vue';
export const { useStorage } = createStrataComposables(defineStorage());

// Angular
import { provideStrata } from 'strata-storage/angular'; // providers: [provideStrata(defineStorage())]
```

## Recettes {#recipes}

**Application web, stockage persistant rapide**
```ts
import { defineStorage } from 'strata-storage';
export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
await storage.set('cart', items);
```

**Valeur sécurisée sur mobile (Capacitor)**
```ts
import { defineStorage } from 'strata-storage';
import { SecureAdapter } from 'strata-storage/capacitor';
const storage = defineStorage();
storage.registerAdapter(new SecureAdapter());
await storage.set('token', jwt, { storage: 'secure' });
```

**Synchronisation entre appareils (Firebase)**
```ts
import { enableFirebaseSync } from 'strata-storage/firebase';
await enableFirebaseSync(storage, { apiKey, authDomain, projectId, appId, firestore: true });
await storage.set('profile', data, { storage: 'firestore' });
```

**Secret chiffré qui expire**
```ts
await storage.set('otp', code, { encrypt: true, encryptionPassword: pw, ttl: 300_000 });
```

**Interroger des valeurs stockées** (la condition compare les champs propres de la valeur stockée)
```ts
const rows = await storage.query({ status: 'active', score: { $gte: 10 } });
// => Array<{ key: string; value: T }>
```

## Paquet et contact {#package--contact}

- **Documentation :** <https://stratastorage-docs.aoneahsan.com> · **Site principal :** <https://stratastorage.aoneahsan.com> · **npm :** <https://www.npmjs.com/package/strata-storage>
- Développé avec ❤️ par l’**équipe Strata Storage**, maintenu par [Ahsan Mahmood](https://aoneahsan.com).
- Questions, problèmes ou aide à l’intégration : **aoneahsan@gmail.com**.

> À savoir pour les agents : le chiffrement dans le navigateur demande un **contexte sécurisé** (HTTPS/localhost) pour `crypto.subtle` ; `getSync`/`setSync` lèvent une erreur sur les adaptateurs uniquement asynchrones et sur les valeurs chiffrées ou compressées ; utilisez-y l’API asynchrone.

## L’API la plus utilisée {#most-used-api}

`get<T>` · `set<T>` · `remove` · `has` · `keys` · `clear` · `query<T>` · `subscribe` · `getSync`/`setSync`/… · `snapshot`/`restore` · `getTTL`/`extendTTL`/`persist` · `cleanupExpired` · `registerAdapter`. Toutes les signatures : [API principale](./api/core/strata.md).

## Voir aussi {#see-also}

- [Installation](./installation.md) · [Démarrage rapide](./quick-start.md) · [Configuration](./configuration.md)
- [Capacitor](./guides/platforms/capacitor.md) · [Firebase](./guides/platforms/firebase.md)
- [Journal des modifications](./reference/changelog.md)
