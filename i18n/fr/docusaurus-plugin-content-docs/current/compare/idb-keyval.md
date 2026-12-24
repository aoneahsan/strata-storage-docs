---
title: "Passer d’idb-keyval à Strata Storage"
sidebar_label: "Depuis idb-keyval"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Passez d’idb-keyval à Strata Storage : les mêmes verbes get, set et del, la reprise des entrées, et le poids ajouté pour l’expiration et le chiffrement."
---

# Passer d’idb-keyval à Strata Storage

idb-keyval ne pèse qu’une fraction de Strata Storage (les chiffres sont plus bas). Si une base clé-valeur sur IndexedDB vous suffit, gardez-le. Les raisons de changer : l’expiration, le chiffrement ou la synchronisation entre onglets que vous écririez sinon vous-même, ou des valeurs qui doivent aussi atteindre un stockage natif.

## Les mêmes verbes, une option de plus {#same-verbs-one-extra-option}

| idb-keyval | Strata Storage |
|---|---|
| `set(key, value)` | `storage.set(key, value, { storage: 'indexedDB' })` |
| `get(key)` | `storage.get(key, { storage: 'indexedDB' })` |
| `del(key)` | `storage.remove(key, { storage: 'indexedDB' })` |
| `keys()` | `storage.keys(undefined, { storage: 'indexedDB' })` |
| `clear()` | `storage.clear({ storage: 'indexedDB' })` |
| `createStore(db, store)` | `defineStorage({ adapters: { indexedDB: { dbName } } })` |

`defaultStorages: ['indexedDB']` vous évite de répéter l’option `storage` à chaque appel. `setMany`, `getMany` et `update` n’ont pas d’équivalent direct : faites une boucle sur `set()` et `get()`.

## Reprendre les entrées existantes {#carry-existing-entries-over}

idb-keyval accepte toute clé IndexedDB valide : des nombres, des dates et des tableaux autant que des chaînes. Les clés de Strata sont des chaînes : décidez donc ce que deviennent les autres. Ce code garde les chaînes et convertit les nombres en chaînes.

```ts
import { entries } from 'idb-keyval';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveFromIdbKeyval(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-keyval')) return;
  for (const [key, value] of await entries()) {
    if (typeof key === 'string' || typeof key === 'number') {
      await storage.set(String(key), value);
    }
  }
  await storage.set('moved:idb-keyval', true);
}
```

## Ce que vous ajoutez {#what-you-take-on}

Vous échangez 805 octets contre un paquet plus gros ; le tableau ci-dessous donne les deux mesures. Des fonctionnalités comme le [TTL](../guides/features/ttl.md) et le [chiffrement](../guides/features/encryption.md) restent désactivées tant que vous ne les demandez pas, donc un simple `set()` se comporte comme avant.

Supprimez l’ancienne base avec le `clear()` d’idb-keyval dans une version ultérieure, après avoir relu de vraies clés.

## idb-keyval, d’après son README {#idb-keyval-as-its-readme-puts-it}

Vérifié le 24 déc. 2026. Le README d’idb-keyval parle d’IndexedDB et sa page npm ne liste aucune dépendance. Rien n’y mentionne localStorage, sessionStorage, les cookies, l’URL, un stockage natif ou une seule API entre web et natif, donc ces huit lignes sont omises. [Vérifiez vous-même idb-keyval](https://github.com/jakearchibald/idb-keyval) ; la [page côte à côte](https://stratastorage.aoneahsan.com/compare/idb-keyval) montre les deux bibliothèques en entier.

| Stockage ou capacité | idb-keyval | Strata Storage |
|---|---|---|
| IndexedDB | Oui ([source](https://github.com/jakearchibald/idb-keyval/blob/main/README.md), 24 déc. 2026) | Oui |
| Aucune dépendance d’exécution | Oui ([source](https://registry.npmjs.org/idb-keyval/latest), 24 déc. 2026) | Oui |

| Donnée du paquet | idb-keyval | Strata Storage |
|---|---|---|
| Licence | Apache-2.0 ([source](https://registry.npmjs.org/idb-keyval/latest)) | MIT ([source](https://registry.npmjs.org/strata-storage/latest)) |
| Version npm | 6.3.0 | 5.0.0 |
| Taille du bundle | 830 octets avec gzip, 2 085 minifié, version 6.3.0, 24 déc. 2026 | 23 101 octets avec gzip, 83 615 minifié, version 5.0.0, 24 déc. 2026 |
| Téléchargements par semaine | 18 711 336, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/idb-keyval)) | 220, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nous avons mesuré nous-mêmes les deux tailles le 24 déc. 2026 : esbuild 0.28.2, toute l’entrée principale, minifiée, sans les dépendances peer, puis gzip.
