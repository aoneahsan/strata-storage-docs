---
title: "Passer d’unstorage à Strata Storage"
sidebar_label: "Depuis unstorage"
description: "Remplacez getItem et setItem d’unstorage par des appels Strata Storage côté client, associez pilotes et adaptateurs, et voyez quand il vaut mieux rester."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Passer d’unstorage à Strata Storage

Restez sur unstorage si le même code tourne sur des serveurs ou en périphérie, ou si vous montez Redis, S3 ou Cloudflare KV. Strata n’a pas de pilotes serveur et ne cherche pas à en avoir. Strata est fait pour un stockage qui vit entièrement sur l’appareil, quand vous voulez le Keychain, le chiffrement d’Android Keystore, SQLite, les cookies ou l’URL.

## Presque les mêmes noms {#mostly-the-same-names}

| unstorage | Strata Storage |
|---|---|
| `store.setItem(key, value)` | `storage.set(key, value)` |
| `store.getItem(key)` | `storage.get(key)` |
| `store.hasItem(key)` | `storage.has(key)` |
| `store.removeItem(key)` | `storage.remove(key)` |
| `store.getKeys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.watch(callback)` | `storage.subscribe(callback)` |
| `driver: localStorageDriver()` | `{ storage: 'localStorage' }` |
| `driver: indexedDbDriver()` | `{ storage: 'indexedDB' }` |
| `store.mount('prefs', driver)` | `{ storage: 'preferences' }` sur les appels qui en ont besoin |

Au lieu de monter un pilote sur un chemin, vous nommez l’adaptateur dans l’appel, ou fixez l’ordre une fois avec `defaultStorages`.

## Copier entre pilotes {#copying-across-drivers}

```ts
import { createStorage } from 'unstorage';
import localStorageDriver from 'unstorage/drivers/localstorage';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export async function moveFromUnstorage(): Promise<void> {
  if (await storage.get<boolean>('moved:unstorage')) return;
  const old = createStorage({ driver: localStorageDriver({}) });
  for (const key of await old.getKeys()) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) await storage.set(key, await old.getItem(key));
  }
  await storage.set('moved:unstorage', true);
}
```

Le contrôle du préfixe évite que la copie reprenne les entrées de Strata quand les deux bibliothèques partagent `localStorage`. unstorage ramène les séparateurs à `:`, donc une clé écrite `a/b` revient en `a:b`. Mettez à jour tout code qui construit ces clés à la main.

Définissez un `base` sur l’ancien pilote si vous en utilisiez un, sinon vous listerez des clés hors de votre zone. Relisez de vraies clés avant de les supprimer.

## Les pilotes d’unstorage, tels qu’ils sont documentés {#unstorages-drivers-as-documented}

Nous avons lu la liste des pilotes, le guide et la page npm le 24 déc. 2026. Quatre lignes ne sont pas couvertes par ces pages et le disent ; c’est un manque dans les textes, pas un verdict. [Vérifiez vous-même unstorage](https://unstorage.unjs.io), ou voyez les deux sur la [page côte à côte](https://stratastorage.aoneahsan.com/compare/unstorage).

| Stockage ou capacité | unstorage | Strata Storage |
|---|---|---|
| localStorage | Oui ([source](https://unstorage.unjs.io/drivers), 24 déc. 2026) | Oui |
| IndexedDB | Oui. Par idb-keyval ([source](https://unstorage.unjs.io/drivers), 24 déc. 2026) | Oui |
| sessionStorage | Oui ([source](https://unstorage.unjs.io/drivers), 24 déc. 2026) | Oui |
| Cookies | Non indiqué sur les pages consultées | Oui |
| Paramètres d’URL comme stockage | Non indiqué sur les pages consultées | Oui |
| Keychain d’iOS | Non indiqué sur les pages consultées | Oui |
| Stockage sécurisé d’Android (avec Keystore) | Non indiqué sur les pages consultées | Oui |
| Préférences natives (UserDefaults / SharedPreferences) | Oui. Demande d’installer @capacitor/preferences à part ([source](https://unstorage.unjs.io/drivers/capacitor-preferences), 24 déc. 2026) | Oui |
| Stockages web et natifs derrière une seule API | Oui. Les pilotes sont montés sur une seule instance ; le pilote natif ne couvre que les préférences ([source](https://unstorage.unjs.io/guide), 24 déc. 2026) | Oui |
| Aucune dépendance d’exécution | Oui. Pas de champ dependencies ; vous installez vous-même le paquet de chaque pilote ([source](https://registry.npmjs.org/unstorage/latest), 24 déc. 2026) | Oui |

| Donnée du paquet | unstorage | Strata Storage |
|---|---|---|
| Licence | MIT ([source](https://registry.npmjs.org/unstorage/latest)) | MIT ([source](https://registry.npmjs.org/strata-storage/latest)) |
| Version npm | 2.0.0-beta.0. L’étiquette latest du registre pointait vers 2.0.0-beta.0 le 24 déc. 2026 | 5.0.0 |
| Taille du bundle | 5 594 octets avec gzip, 18 101 minifié, version 2.0.0-beta.0, 24 déc. 2026 | 23 101 octets avec gzip, 83 615 minifié, version 5.0.0, 24 déc. 2026 |
| Téléchargements par semaine | 30 061 634, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/unstorage)) | 220, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nous avons mesuré nous-mêmes les deux tailles le 24 déc. 2026 : esbuild 0.28.2, toute l’entrée principale, minifiée, sans les dépendances peer, puis gzip.
