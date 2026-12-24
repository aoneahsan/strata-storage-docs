---
title: "Passer de localForage à Strata Storage"
sidebar_label: "Depuis localForage"
description: "Remplacez getItem et setItem de localForage par des appels Strata Storage, copiez les valeurs d’IndexedDB et vérifiez-les avant de vider l’ancien stockage."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Passer de localForage à Strata Storage

localForage et Strata Storage vous donnent tous deux des appels clé-valeur asynchrones sur IndexedDB. Si votre application ne tourne que dans un navigateur et que localForage vous convient, il n’y a aucune raison de changer. Le passage devient utile quand le même code est aussi livré avec Capacitor, ou quand vous voulez `sessionStorage`, les cookies ou l’URL derrière le même appel.

## Les appels de localForage, renommés {#localforage-calls-renamed}

| localForage | Strata Storage |
|---|---|
| `localforage.setItem(key, value)` | `storage.set(key, value)` |
| `localforage.getItem(key)` | `storage.get(key)` |
| `localforage.removeItem(key)` | `storage.remove(key)` |
| `localforage.keys()` | `storage.keys()` |
| `localforage.clear()` | `storage.clear()` |
| `localforage.config({ driver })` | `defineStorage({ defaultStorages })` |

Il n’y a pas d’`iterate()` : appelez `keys()` et `get()` dans une boucle, ou utilisez [`query()`](../guides/features/queries.md) si vous filtrez sur un champ de la valeur.

## Reprendre les valeurs existantes {#carry-existing-values-over}

Les deux bibliothèques ne partagent pas de base. L’adaptateur IndexedDB de Strata ouvre la sienne (`StrataStorage`, sauf si vous configurez `dbName`) : les valeurs existantes doivent donc être copiées une fois. Lancez ce code au démarrage, avant toute lecture des clés déplacées.

```ts
import localforage from 'localforage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromLocalForage(): Promise<void> {
  if (await storage.get<boolean>('moved:localforage')) return;
  for (const key of await localforage.keys()) {
    await storage.set(key, await localforage.getItem(key));
  }
  await storage.set('moved:localforage', true);
}
```

Le drapeau vient en dernier : un onglet fermé à mi-chemin recommence la copie au démarrage suivant au lieu de sauter ce qui reste.

## Avant de vider l’ancien stockage {#before-you-clear-the-old-store}

Relisez quelques vraies clés avec `storage.get()`. Si vous gardez des valeurs `Blob`, lisez-en une aussi : IndexedDB peut les contenir, pas un repli sur `localStorage`. Quand tout est bon, livrez `await localforage.clear()` dans une version ultérieure, pour qu’un retour arrière retrouve ses données.

Ajouter des stockages natifs est une étape à part : voir la [mise en place de Capacitor](../migration.md#capacitor-setup) et vérifiez la lecture sur un [appareil](../guides/platforms/device-verification.md).

## Ce que disent les pages de localForage {#what-localforages-pages-say}

Lu le 24 déc. 2026, dans le README de localForage et sur sa page npm. Ni l’un ni l’autre ne parle de sessionStorage, des cookies, de l’URL, du Keychain d’iOS, du stockage sécurisé d’Android ni des préférences natives, donc ces lignes sont omises ; Strata a un adaptateur pour chacun. Ce silence ne prouve pas que la bibliothèque n’en est pas capable. [Vérifiez vous-même localForage](https://github.com/localForage/localForage), ou comparez sur la [page côte à côte](https://stratastorage.aoneahsan.com/compare/localforage).

| Stockage ou capacité | localForage | Strata Storage |
|---|---|---|
| localStorage | Oui ([source](https://github.com/localForage/localForage/blob/master/README.md), 24 déc. 2026) | Oui |
| IndexedDB | Oui ([source](https://github.com/localForage/localForage/blob/master/README.md), 24 déc. 2026) | Oui |
| Stockages web et natifs derrière une seule API | Non. Le README dit qu’il est conçu pour le navigateur ; aucun stockage natif n’est décrit ([source](https://github.com/localForage/localForage/blob/master/README.md), 24 déc. 2026) | Oui |
| Aucune dépendance d’exécution | Non. Dépend de lie ([source](https://registry.npmjs.org/localforage/latest), 24 déc. 2026) | Oui |

| Donnée du paquet | localForage | Strata Storage |
|---|---|---|
| Licence | Apache-2.0 ([source](https://registry.npmjs.org/localforage/latest)) | MIT ([source](https://registry.npmjs.org/strata-storage/latest)) |
| Version npm | 1.10.0 | 5.0.0 |
| Taille du bundle | 9 904 octets avec gzip, 30 559 minifié, version 1.10.0, 24 déc. 2026 | 23 101 octets avec gzip, 83 615 minifié, version 5.0.0, 24 déc. 2026 |
| Téléchargements par semaine | 10 120 037, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/localforage)) | 220, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nous avons mesuré nous-mêmes les deux tailles le 24 déc. 2026 : esbuild 0.28.2, toute l’entrée principale, minifiée, sans les dépendances peer, puis gzip.
