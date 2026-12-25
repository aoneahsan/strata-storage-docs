---
title: "Migrer depuis @ionic/storage"
sidebar_label: "Depuis @ionic/storage"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Passez de @ionic/storage à Strata Storage : des appels qui se correspondent sauf create(), la copie des clés, les stockages natifs et le chiffrement comparés."
---

# Passer de @ionic/storage à Strata Storage

`@ionic/storage` repose sur localForage et a la même forme clé-valeur : les appels se correspondent un à un. Si vous êtes sur Ionic avec son module Angular et prévoyez d’utiliser Ionic Secure Storage, rester est raisonnable. Strata a plus de sens si vous préférez obtenir le chiffrement et les stockages natifs d’un seul paquet, sans pilote à ajouter.

## Un à un, sauf `create()` {#one-to-one-apart-from-create}

| @ionic/storage | Strata Storage |
|---|---|
| `await store.create()` | Inutile : l’instance démarre à la première utilisation |
| `store.set(key, value)` | `storage.set(key, value)` |
| `store.get(key)` | `storage.get(key)` |
| `store.remove(key)` | `storage.remove(key)` |
| `store.keys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.forEach(fn)` | `keys()` et `get()` dans une boucle |
| `store.length()` | `(await storage.keys()).length` |
| `defineDriver(CordovaSQLiteDriver)` | `registerCapacitorAdapters(storage)` |

## Copier les clés existantes {#copy-the-existing-keys}

```ts
import { Storage } from '@ionic/storage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromIonicStorage(): Promise<void> {
  if (await storage.get<boolean>('moved:ionic-storage')) return;
  const old = new Storage();
  await old.create();
  for (const key of await old.keys()) {
    await storage.set(key, await old.get(key));
  }
  await storage.set('moved:ionic-storage', true);
}
```

Si vous aviez configuré un `name`, un `storeName` ou un `driverOrder` personnalisés, passez les mêmes options à `new Storage()`, sinon vous ouvrirez un stockage vide et ne copierez rien. Lancez ce code dans l’application, sur l’appareil, car c’est là que vivent les anciennes données.

## Stockages natifs et chiffrement {#native-stores-and-encryption}

Dans une version native, enregistrez les adaptateurs et choisissez `sqlite`, `preferences` ou `secure` à chaque appel ([mise en place de Capacitor](../migration.md#capacitor-setup)). Le chiffrement fait partie du paquet et il est désactivé par défaut : `{ encrypt: true }` sur un `set()`, avec un mot de passe dans la configuration `encryption` de l’instance ([guide du chiffrement](../guides/features/encryption.md)). Son format diffère de celui d’Ionic Secure Storage : tout ce qui y est chiffré doit d’abord être lu avec ce produit.

## D’après le README de @ionic/storage {#read-from-ionicstorages-readme}

Lu le 24 déc. 2026. Le README et la page npm parlent de localStorage, d’IndexedDB, de l’API à base de pilotes et de la dépendance à localforage. Ils ne parlent pas de sessionStorage, des cookies, de l’URL, du Keychain, du stockage sécurisé d’Android ni des préférences natives, donc ces lignes sont omises. [Vérifiez vous-même @ionic/storage](https://github.com/ionic-team/ionic-storage), ou comparez sur la [page côte à côte](https://stratastorage.aoneahsan.com/compare/ionic-storage).

| Stockage ou capacité | @ionic/storage | Strata Storage |
|---|---|---|
| localStorage | Oui ([source](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 déc. 2026) | Oui |
| IndexedDB | Oui ([source](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 déc. 2026) | Oui |
| Stockages web et natifs derrière une seule API | En partie. Une seule API avec un ordre de pilotes ; SQLite natif demande un pilote Cordova installé à part ou Ionic Secure Storage ([source](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 déc. 2026) | Oui |
| Aucune dépendance d’exécution | Non. Dépend de localforage ([source](https://registry.npmjs.org/@ionic/storage/latest), 24 déc. 2026) | Oui |

| Donnée du paquet | @ionic/storage | Strata Storage |
|---|---|---|
| Licence | MIT ([source](https://registry.npmjs.org/@ionic/storage/latest)) | MIT ([source](https://registry.npmjs.org/strata-storage/latest)) |
| Version npm | 4.0.0 | 5.0.1 |
| Taille du bundle | 10 394 octets avec gzip, 31 983 minifié, version 4.0.0, 24 déc. 2026 | 23 285 octets avec gzip, 83 954 minifié, version 5.0.1, 25 déc. 2026 |
| Téléchargements par semaine | 149 004, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/@ionic/storage)) | 220, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nous avons mesuré nous-mêmes les deux tailles le 24 déc. 2026 : esbuild 0.28.2, toute l’entrée principale, minifiée, sans les dépendances peer, puis gzip.
