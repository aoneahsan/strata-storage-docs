---
title: "Migrer depuis @capacitor-community/sqlite"
sidebar_label: "Depuis @capacitor-community/sqlite"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Quand une base @capacitor-community/sqlite n’est qu’une table clé-valeur : les appels SQL et leurs équivalents Strata Storage, la copie et quand rester."
---

# Passer de @capacitor-community/sqlite à Strata Storage

La plupart des applications qui utilisent ce plugin devraient le garder. Il offre du SQL, des jointures, SQLCipher et une cible Electron ; l’adaptateur `sqlite` de Strata n’offre rien de tout cela, et vous ne pouvez pas y écrire de SQL. Ce guide vaut pour le cas où votre base s’est révélée n’être qu’une table clé-valeur.

## Les instructions SQL et leurs équivalents clé-valeur {#sql-statements-and-their-key-value-stand-ins}

| @capacitor-community/sqlite | Strata Storage |
|---|---|
| `db.run('INSERT OR REPLACE ...', [key, value])` | `storage.set(key, value, { storage: 'sqlite' })` |
| `db.query('SELECT value ... WHERE key = ?', [key])` | `storage.get(key, { storage: 'sqlite' })` |
| `db.run('DELETE ... WHERE key = ?', [key])` | `storage.remove(key, { storage: 'sqlite' })` |
| `db.query('SELECT key ...')` | `storage.keys(undefined, { storage: 'sqlite' })` |
| `db.query('SELECT ... WHERE field = ?')` | `storage.query({ field }, { storage: 'sqlite' })`, un parcours de toutes les valeurs |

## Copier la table {#copy-the-table}

Ce code suppose une table nommée `kv`, avec des colonnes texte `key` et `value` qui contiennent du JSON. Adaptez le SQL à la vôtre.

```ts
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveKeyValueTable(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:sqlite', { storage: 'sqlite' })) return;
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  const db = await sqlite.createConnection('app', false, 'no-encryption', 1, false);
  await db.open();
  const { values = [] } = await db.query('SELECT key, value FROM kv');
  for (const row of values as { key: string; value: string }[]) {
    await storage.set(row.key, JSON.parse(row.value), { storage: 'sqlite' });
  }
  await sqlite.closeConnection('app', false);
  await storage.set('moved:sqlite', true, { storage: 'sqlite' });
}
```

Strata écrit dans sa propre base, `strata_storage` sauf si vous en configurez une autre : l’ancien fichier reste donc intact jusqu’à ce que vous le supprimiez. Si l’ancienne base est chiffrée avec SQLCipher, ouvrez-la avec le mode et la phrase secrète correspondants, et décidez d’abord comment les valeurs seront protégées de l’autre côté : le [chiffrement](../guides/features/encryption.md) de Strata n’est pas SQLCipher. Voir l’[adaptateur sqlite](../api/adapters/capacitor/sqlite.md) pour ce qu’il stocke.

Lisez une clé déplacée sur [chaque appareil](../guides/platforms/device-verification.md) avant de retirer le plugin.

## Les pages du plugin, en bref {#the-plugins-pages-briefly}

Nous avons consulté les pages du plugin et sa page npm le 24 déc. 2026. Sur les capacités que nous comparons, elles n’affirment qu’une chose : il dépend de jeep-sqlite. Les stockages web, l’URL, le Keychain, le stockage sécurisé d’Android, les préférences natives et une API commune au web et au natif n’y sont pas abordés, donc le tableau ne montre que cette ligne. Lisez-les comme sans réponse, pas comme un « non ». [Vérifiez vous-même @capacitor-community/sqlite](https://github.com/capacitor-community/sqlite), ou ouvrez la [page côte à côte](https://stratastorage.aoneahsan.com/compare/capacitor-community-sqlite).

| Stockage ou capacité | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| Aucune dépendance d’exécution | Non. Dépend de jeep-sqlite ([source](https://registry.npmjs.org/@capacitor-community/sqlite/latest), 24 déc. 2026) | Oui |

| Donnée du paquet | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| Licence | MIT ([source](https://registry.npmjs.org/@capacitor-community/sqlite/latest)) | MIT ([source](https://registry.npmjs.org/strata-storage/latest)) |
| Version npm | 9.0.0 | 5.0.1 |
| Taille du bundle | 3 776 octets avec gzip, 23 530 minifié, version 9.0.0, 24 déc. 2026. Partie JavaScript seulement ; le code natif n’est pas compté | 23 285 octets avec gzip, 83 954 minifié, version 5.0.1, 25 déc. 2026 |
| Téléchargements par semaine | 344 870, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/@capacitor-community/sqlite)) | 220, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nous avons mesuré nous-mêmes les deux tailles le 24 déc. 2026 : esbuild 0.28.2, toute l’entrée principale, minifiée, sans les dépendances peer, puis gzip.
