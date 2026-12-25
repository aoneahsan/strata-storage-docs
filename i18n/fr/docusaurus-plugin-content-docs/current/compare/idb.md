---
title: "Passer d’idb à Strata Storage"
sidebar_label: "Depuis idb"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Quand remplacer l’IndexedDB à promesses d’idb par des appels clé-valeur Strata Storage : store et clé en une chaîne, la copie, et ce que vous perdez."
---

# Passer d’idb à Strata Storage

idb, c’est IndexedDB avec des promesses : les object stores, les index, les curseurs et les transactions restent entre vos mains. Strata les cache tous : si vous les utilisez exprès, ce passage est une erreur. Il convient quand vous n’appelez jamais que `get` et `put` et que vous ne voulez pas penser en termes d’IndexedDB, ou quand la valeur doit aussi servir ailleurs.

## Le store et la clé deviennent une seule chaîne {#store-and-key-become-one-string}

| idb | Strata Storage |
|---|---|
| `db.put('drafts', value, key)` | `storage.set('drafts:' + key, value)` |
| `db.get('drafts', key)` | `storage.get('drafts:' + key)` |
| `db.delete('drafts', key)` | `storage.remove('drafts:' + key)` |
| `db.getAllKeys('drafts')` | `storage.keys(/^drafts:/)` |
| `db.getFromIndex(...)` | `storage.query({ field: value })`, un parcours sans index |
| `db.transaction(...)` | Pas d’équivalent : chaque appel est indépendant |
| `upgrade()` dans `openDB` | Inutile : il n’y a pas de schéma à versionner |

Si deux écritures doivent réussir ou échouer ensemble, gardez idb pour ces données. Le préfixe de la clé est là parce que Strata a un seul espace de clés par adaptateur, et non des object stores nommés ; [`namespace`](../configuration.md) est l’autre façon de les séparer.

## Copier un object store {#copy-one-object-store}

```ts
import { openDB } from 'idb';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-drafts')) return;
  const db = await openDB('app');
  for (const key of await db.getAllKeys('drafts')) {
    await storage.set(`drafts:${String(key)}`, await db.get('drafts', key));
  }
  db.close();
  await storage.set('moved:idb-drafts', true);
}
```

Appeler `openDB` sans version ouvre la base telle qu’elle est et ne lance aucune mise à niveau. La base de Strata porte un autre nom : la vôtre reste donc intacte jusqu’à ce que vous appeliez `deleteDB` depuis idb, dans une version ultérieure, après avoir bien relu de vraies clés.

## Ce que documente idb {#what-idb-documents}

Nous avons lu le README et la page npm d’idb le 24 déc. 2026. Ils décrivent IndexedDB, sans dépendances d’exécution, et s’arrêtent là. Les autres stockages web, l’URL, les stockages natifs et une API commune au web et au natif n’y figurent pas, donc ces lignes ne sont pas dans ce tableau. [Vérifiez vous-même idb](https://github.com/jakearchibald/idb), ou comparez sur la [page côte à côte](https://stratastorage.aoneahsan.com/compare/idb).

| Stockage ou capacité | idb | Strata Storage |
|---|---|---|
| IndexedDB | Oui ([source](https://github.com/jakearchibald/idb/blob/main/README.md), 24 déc. 2026) | Oui |
| Aucune dépendance d’exécution | Oui ([source](https://registry.npmjs.org/idb/latest), 24 déc. 2026) | Oui |

| Donnée du paquet | idb | Strata Storage |
|---|---|---|
| Licence | ISC ([source](https://registry.npmjs.org/idb/latest)) | MIT ([source](https://registry.npmjs.org/strata-storage/latest)) |
| Version npm | 8.0.4 | 5.0.1 |
| Taille du bundle | 1 488 octets avec gzip, 3 599 minifié, version 8.0.4, 24 déc. 2026 | 23 285 octets avec gzip, 83 954 minifié, version 5.0.1, 25 déc. 2026 |
| Téléchargements par semaine | 40 982 312, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/idb)) | 220, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nous avons mesuré nous-mêmes les deux tailles le 24 déc. 2026 : esbuild 0.28.2, toute l’entrée principale, minifiée, sans les dépendances peer, puis gzip.
