---
title: "Depuis capacitor-secure-storage-plugin"
sidebar_label: "Depuis capacitor-secure-storage-plugin"
description: "Remplacez les appels à SecureStoragePlugin par l’adaptateur secure de Strata Storage et copiez les secrets sur l’appareil, avec les limites à connaître."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Passer de capacitor-secure-storage-plugin à Strata Storage

Ce plugin fait une seule chose : garder des secrets sous forme de chaînes dans le Keychain et dans des préférences protégées par Keystore. Si votre application ne stocke rien d’autre, gardez-le. Changez quand le stockage sécurisé côtoie d’autres stockages et que vous voulez une seule forme d’appel pour tous.

## Sortir la valeur de `{ value }` {#unwrapping--value-}

| capacitor-secure-storage-plugin | Strata Storage |
|---|---|
| `SecureStoragePlugin.set({ key, value })` | `storage.set(key, value, { storage: 'secure' })` |
| `SecureStoragePlugin.get({ key })` renvoie `{ value }` | `storage.get(key, { storage: 'secure' })` renvoie la valeur |
| `SecureStoragePlugin.remove({ key })` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStoragePlugin.keys()` renvoie `{ value }` | `storage.keys(undefined, { storage: 'secure' })` renvoie le tableau |
| `SecureStoragePlugin.clear()` | `storage.clear({ storage: 'secure' })` |

Ici, `get()` sur une clé absente renvoie `null`. Si votre code intercepte un rejet du plugin pour repérer une clé absente, changez ce contrôle.

## Copier sur l’appareil {#copy-on-the-device}

```ts
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:secure-plugin', { storage: 'secure' })) return;
  const { value: keys } = await SecureStoragePlugin.keys();
  for (const key of keys) {
    const { value } = await SecureStoragePlugin.get({ key });
    await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:secure-plugin', true, { storage: 'secure' });
}
```

Ne journalisez pas ces valeurs pendant que vous testez la copie. Lancez `npx cap sync` après l’installation, sinon le module natif n’arrive jamais dans vos projets.

## Les limites à lire d’abord {#limits-to-read-first}

L’adaptateur `secure` n’expose ni l’accessibilité du Keychain, ni d’exigence biométrique, ni de demande d’authentification ([adaptateur secure](../api/adapters/capacitor/secure.md)). Il est aussi réservé au natif. Un essai dans le navigateur ne le fait pas travailler : vérifiez donc la lecture sur [chaque appareil](../guides/platforms/device-verification.md), et seulement ensuite supprimez les entrées du plugin avec `SecureStoragePlugin.clear()`, dans une version ultérieure.

## Le plugin, d’après son README {#the-plugin-per-its-readme}

D’après le README et la page npm, le 24 déc. 2026. Cinq lignes indiquent « Non indiqué sur les pages consultées » : les pages du plugin n’en parlent pas, ce qui ne dit rien de ce qu’il pourrait faire. [Vérifiez vous-même capacitor-secure-storage-plugin](https://github.com/martinkasa/capacitor-secure-storage-plugin), ou ouvrez la [page côte à côte](https://stratastorage.aoneahsan.com/compare/capacitor-secure-storage-plugin).

| Stockage ou capacité | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| localStorage | En partie. Sur le web, les valeurs vont dans localStorage, encodées en base64 ; le README dit que le navigateur n’a pas de stockage sécurisé ([source](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 déc. 2026) | Oui |
| IndexedDB | Non indiqué sur les pages consultées | Oui |
| sessionStorage | Non indiqué sur les pages consultées | Oui |
| Cookies | Non indiqué sur les pages consultées | Oui |
| Paramètres d’URL comme stockage | Non indiqué sur les pages consultées | Oui |
| Keychain d’iOS | Oui ([source](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 déc. 2026) | Oui |
| Stockage sécurisé d’Android (avec Keystore) | Oui ([source](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 déc. 2026) | Oui |
| Préférences natives (UserDefaults / SharedPreferences) | Non indiqué sur les pages consultées | Oui |
| Stockages web et natifs derrière une seule API | En partie. Une seule API pour le stockage sécurisé uniquement, valeurs en chaînes ([source](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 déc. 2026) | Oui |
| Aucune dépendance d’exécution | Oui. @capacitor/core est une dépendance peer ([source](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest), 24 déc. 2026) | Oui |

| Donnée du paquet | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| Licence | MIT ([source](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest)) | MIT ([source](https://registry.npmjs.org/strata-storage/latest)) |
| Version npm | 0.15.0 | 5.0.1 |
| Taille du bundle | 657 octets avec gzip, 1 424 minifié, version 0.15.0, 24 déc. 2026. Partie JavaScript seulement ; le code natif n’est pas compté | 23 285 octets avec gzip, 83 954 minifié, version 5.0.1, 25 déc. 2026 |
| Téléchargements par semaine | 360 708, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/capacitor-secure-storage-plugin)) | 220, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nous avons mesuré nous-mêmes les deux tailles le 24 déc. 2026 : esbuild 0.28.2, toute l’entrée principale, minifiée, sans les dépendances peer, puis gzip.
