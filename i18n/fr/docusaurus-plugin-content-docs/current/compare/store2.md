---
title: "Passer de store2 à Strata Storage"
sidebar_label: "Depuis store2"
description: "Remplacez store.get et store.set de store2 par les appels synchrones de Strata Storage, et copiez les valeurs de localStorage sans toucher à ses clés."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Passer de store2 à Strata Storage

store2 est synchrone, comme les appels `localStorage` et `sessionStorage` de Strata : l’essentiel est donc un renommage. Pour un site qui ne touche que ces deux zones, store2 est le paquet le plus petit et changer ne vous apporte rien. Le passage ne se justifie que si des valeurs demandent aussi IndexedDB, un cookie, l’URL ou un stockage natif.

## Le renommage, appel par appel {#the-rename-call-by-call}

| store2 | Strata Storage |
|---|---|
| `store.set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage' })` |
| `store.get(key)` | `storage.getSync(key, { storage: 'localStorage' })` |
| `store.remove(key)` | `storage.removeSync(key, { storage: 'localStorage' })` |
| `store.has(key)` | `storage.hasSync(key, { storage: 'localStorage' })` |
| `store.keys()` | `storage.keysSync(undefined, { storage: 'localStorage' })` |
| `store.session.set(key, value)` | `storage.setSync(key, value, { storage: 'sessionStorage' })` |
| `store.namespace('cart').set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage', namespace: 'cart' })` |

Les appels synchrones ne peuvent ni chiffrer ni compresser. Il faut pour cela les `set()` et `get()` asynchrones.

## Copier ce qui existe {#copy-whats-there}

store2 garde de simples chaînes JSON sous votre clé. Strata écrit sous un préfixe `strata:`, dans sa propre enveloppe : les deux peuvent donc partager `localStorage` pendant la copie. `store.getAll()` voit toutes les clés de la zone, y compris celles de Strata : ignorez-les.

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

Vos anciennes clés restent en place jusqu’à ce que vous les supprimiez, et certaines peuvent appartenir à un autre code : listez donc par leur nom celles que vous supprimez. [À qui appartiennent les clés](../configuration.md#key-ownership) explique ce que Strata touchera et ne touchera pas.

Si vous préférez déplacer une valeur brute et supprimer l’original dans la même étape, `storage.importRawSync('theme', 'theme', { storage: 'localStorage' })` le fait, mais garde la chaîne brute : appelez alors `JSON.parse` sur ce qui revient.

## store2, d’après ses propres mots {#store2s-own-description}

D’après le README et la page npm de store2, lus le 24 déc. 2026 : localStorage, sessionStorage et aucune dépendance d’exécution. Le README de sa branche main décrit maintenant aussi une zone de cookies et une zone IndexedDB asynchrone pour les versions candidates 3.0.0 ; 2.14.4, la version que donne `npm install store2`, ne les a pas. Ils ne parlent pas de l’URL, des stockages natifs ni d’une seule API entre web et natif, donc ces lignes sont masquées ici. Non mentionné ne veut pas dire absent. [Vérifiez vous-même store2](https://github.com/nbubna/store), ou ouvrez la [page côte à côte](https://stratastorage.aoneahsan.com/compare/store2).

| Stockage ou capacité | store2 | Strata Storage |
|---|---|---|
| localStorage | Oui ([source](https://github.com/nbubna/store/blob/main/README.md), 24 déc. 2026) | Oui |
| IndexedDB | En partie. Le README de la branche main décrit une zone IndexedDB asynchrone, `store2/indexeddb`, avec les versions candidates 3.0.0 sous l’étiquette npm `next` ; 2.14.4, la version `latest`, ne l’indique pas ([source](https://github.com/nbubna/store/blob/main/README.md), 24 déc. 2026) | Oui |
| sessionStorage | Oui ([source](https://github.com/nbubna/store/blob/main/README.md), 24 déc. 2026) | Oui |
| Cookies | En partie. Le README de la branche main décrit deux zones de cookies, `store2/cookie` et `store2/cookies`, avec les versions candidates 3.0.0 sous l’étiquette npm `next` ; 2.14.4, la version `latest`, ne l’indique pas ([source](https://github.com/nbubna/store/blob/main/README.md), 24 déc. 2026) | Oui |
| Aucune dépendance d’exécution | Oui ([source](https://registry.npmjs.org/store2/latest), 24 déc. 2026) | Oui |

| Donnée du paquet | store2 | Strata Storage |
|---|---|---|
| Licence | MIT ([source](https://registry.npmjs.org/store2/latest)) | MIT ([source](https://registry.npmjs.org/strata-storage/latest)) |
| Version npm | 2.14.4 | 5.0.0 |
| Taille du bundle | 1 984 octets avec gzip, 5 096 minifié, version 2.14.4, 24 déc. 2026 | 23 101 octets avec gzip, 83 615 minifié, version 5.0.0, 24 déc. 2026 |
| Téléchargements par semaine | 2 905 942, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/store2)) | 220, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nous avons mesuré nous-mêmes les deux tailles le 24 déc. 2026 : esbuild 0.28.2, toute l’entrée principale, minifiée, sans les dépendances peer, puis gzip.
