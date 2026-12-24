---
title: "Passer de Dexie.js à Strata Storage"
sidebar_label: "Depuis Dexie.js"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Quand une base Dexie.js peut devenir des données clé-valeur Strata Storage : les appels de table en clés, la copie d’une table et quand rester sur Dexie."
---

# Passer de Dexie.js à Strata Storage

Dexie.js est une base de données : schémas versionnés, index, écritures en masse, requêtes en direct. Strata Storage est une couche clé-valeur. Si vos requêtes s’appuient sur des index ou si vos tables contiennent des milliers de lignes, restez sur Dexie : `storage.query()` lit et décode chaque clé du stockage au lieu d’utiliser un index. Ce guide vaut pour un cas plus modeste, où Dexie a fini par garder des réglages, des brouillons et des caches, et où il vous faut aussi des stockages natifs.

## Des appels de table aux clés {#from-table-calls-to-keys}

| Dexie.js | Strata Storage |
|---|---|
| `db.table('drafts').put(row)` | `storage.set('draft:' + row.id, row)` |
| `db.table('drafts').get(id)` | `storage.get('draft:' + id)` |
| `db.table('drafts').delete(id)` | `storage.remove('draft:' + id)` |
| `db.table('drafts').where(...)` | `storage.query({ type: 'draft', ... })` |
| `liveQuery(...)` | `storage.subscribe(callback)` |
| `db.version(n).stores(...)` | Pas d’équivalent : il n’y a pas de schéma |

Les requêtes comparent les champs de la valeur que vous avez stockée, pas sa clé ni ses étiquettes : un champ `type` sur chaque valeur permet donc de choisir un genre d’enregistrement ([guide des requêtes](../guides/features/queries.md)).

## Copier une table {#copy-one-table}

```ts
import Dexie from 'dexie';
import { defineStorage } from 'strata-storage';

interface Draft {
  id: number;
  title: string;
  updatedAt: number;
}

const db = new Dexie('app');
db.version(1).stores({ drafts: 'id,updatedAt' });

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:dexie-drafts')) return;
  const rows = await db.table<Draft, number>('drafts').toArray();
  for (const row of rows) {
    await storage.set(`draft:${row.id}`, { ...row, type: 'draft' }, { tags: ['drafts'] });
  }
  await storage.set('moved:dexie-drafts', true);
}
```

## Relire les données {#reading-it-back}

```ts
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });
const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

const recent = await storage.query<{ title: string }>({ type: 'draft', updatedAt: { $gt: weekAgo } });
console.log(recent.map(({ key, value }) => `${key}: ${value.title}`));

await storage.clear({ tags: ['drafts'] });
```

Les résultats ne sont pas triés par un index : triez-les vous-même. Chronométrez une requête sur un volume réaliste de vos données avant de supprimer le code Dexie.

## Dexie.js, d’après ses propres pages {#dexiejs-from-its-own-pages}

Au 24 déc. 2026, le README et la page npm de Dexie confirment IndexedDB et l’absence de dépendances d’exécution. Ils ne parlent pas de localStorage, de sessionStorage, des cookies, de l’URL, du Keychain, du stockage sécurisé d’Android, des préférences natives ni d’une seule API pour les stockages web et natifs, donc ces lignes ne sont pas montrées. Une page muette sur un point ne veut pas dire que la bibliothèque en est dépourvue : [vérifiez vous-même Dexie.js](https://dexie.org), ou ouvrez la [page côte à côte](https://stratastorage.aoneahsan.com/compare/dexie).

| Stockage ou capacité | Dexie.js | Strata Storage |
|---|---|---|
| IndexedDB | Oui ([source](https://github.com/dexie/Dexie.js/blob/master/README.md), 24 déc. 2026) | Oui |
| Aucune dépendance d’exécution | Oui ([source](https://registry.npmjs.org/dexie/latest), 24 déc. 2026) | Oui |

| Donnée du paquet | Dexie.js | Strata Storage |
|---|---|---|
| Licence | Apache-2.0 ([source](https://registry.npmjs.org/dexie/latest)) | MIT ([source](https://registry.npmjs.org/strata-storage/latest)) |
| Version npm | 4.4.7 | 5.0.0 |
| Taille du bundle | 32 804 octets avec gzip, 100 611 minifié, version 4.4.7, 24 déc. 2026 | 23 101 octets avec gzip, 83 615 minifié, version 5.0.0, 24 déc. 2026 |
| Téléchargements par semaine | 3 783 372, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/dexie)) | 220, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nous avons mesuré nous-mêmes les deux tailles le 24 déc. 2026 : esbuild 0.28.2, toute l’entrée principale, minifiée, sans les dépendances peer, puis gzip.
