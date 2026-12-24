---
title: "Depuis @aparajita/capacitor-secure-storage"
sidebar_label: "Depuis @aparajita/capacitor-secure-storage"
description: "Remplacez les appels à SecureStorage par l’adaptateur secure de Strata Storage, copiez les valeurs JSON, et voyez quand iCloud Keychain impose de rester."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Passer de @aparajita/capacitor-secure-storage à Strata Storage

Restez si vous utilisez la synchronisation iCloud Keychain ou un accès au trousseau réglé par élément. L’adaptateur `secure` de Strata n’offre ni l’un ni l’autre, et une copie ne les emporterait pas. Sans ces besoins, le passage a du sens quand le stockage sécurisé n’est que l’un de ceux où votre application écrit.

## Des appels sécurisés, avec le stockage nommé {#secure-calls-with-the-store-named}

| @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|
| `SecureStorage.set(key, data)` | `storage.set(key, data, { storage: 'secure' })` |
| `SecureStorage.get(key)` | `storage.get(key, { storage: 'secure' })` |
| `SecureStorage.remove(key)` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStorage.keys()` | `storage.keys(undefined, { storage: 'secure' })` |
| `SecureStorage.clear()` | `storage.clear({ storage: 'secure' })` |
| `SecureStorage.setKeyPrefix(prefix)` | `{ namespace }` à chaque appel |

Les deux prennent des données de type JSON : les valeurs n’ont pas à changer de forme.

## Copier sur l’appareil {#copy-on-the-device}

```ts
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:aparajita', { storage: 'secure' })) return;
  for (const key of await SecureStorage.keys()) {
    const value = await SecureStorage.get(key);
    if (value !== null) await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:aparajita', true, { storage: 'secure' });
}
```

Si vous avez défini un préfixe de clé ou une option de synchronisation sur l’ancien plugin, reprenez les mêmes avant de lancer ce code : `keys()` ne liste que le préfixe actuel.

## Sur le web {#on-the-web}

Le README du plugin dit de ne pas l’utiliser sur le web en production. Chez Strata aussi, l’adaptateur `secure` est réservé au natif. Pour une version web, choisissez un stockage du navigateur et activez le [chiffrement](../guides/features/encryption.md). Le chiffrement a besoin d’un mot de passe venu de quelque part, et celui qui est livré dans votre bundle ne protège rien : c’est une décision de conception qui vous revient.

Vérifiez les valeurs déplacées sur [chaque appareil](../guides/platforms/device-verification.md) avant d’effacer les anciennes entrées dans une version ultérieure.

## Ce que disent le README et la page npm {#what-the-readme-and-npm-entry-say}

Vérifié le 24 déc. 2026 dans le README du plugin et sur sa page npm. Quand une ligne indique « Non indiqué sur les pages consultées », ces pages n’en parlent ni dans un sens ni dans l’autre. [Vérifiez vous-même @aparajita/capacitor-secure-storage](https://github.com/aparajita/capacitor-secure-storage), ou voyez la [page côte à côte](https://stratastorage.aoneahsan.com/compare/aparajita-capacitor-secure-storage).

| Stockage ou capacité | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| localStorage | En partie. Sur le web, les données sont stockées sans chiffrement dans localStorage, pour le débogage seulement ; le README dit de ne pas l’utiliser sur le web en production ([source](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 déc. 2026) | Oui |
| IndexedDB | Non indiqué sur les pages consultées | Oui |
| sessionStorage | Non indiqué sur les pages consultées | Oui |
| Cookies | Non indiqué sur les pages consultées | Oui |
| Paramètres d’URL comme stockage | Non indiqué sur les pages consultées | Oui |
| Keychain d’iOS | Oui ([source](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 déc. 2026) | Oui |
| Stockage sécurisé d’Android (avec Keystore) | Oui ([source](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 déc. 2026) | Oui |
| Préférences natives (UserDefaults / SharedPreferences) | Non indiqué sur les pages consultées | Oui |
| Stockages web et natifs derrière une seule API | En partie. Une seule API, pour le stockage sécurisé uniquement ([source](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 déc. 2026) | Oui |
| Aucune dépendance d’exécution | Oui. @capacitor/core est une dépendance peer depuis 9.0.0 ([source](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest), 24 déc. 2026) | Oui |

| Donnée du paquet | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| Licence | MIT ([source](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest)) | MIT ([source](https://registry.npmjs.org/strata-storage/latest)) |
| Version npm | 9.0.0 | 5.0.0 |
| Taille du bundle | 1 684 octets avec gzip, 5 023 minifié, version 9.0.0, 24 déc. 2026. Partie JavaScript seulement ; le code natif n’est pas compté | 23 101 octets avec gzip, 83 615 minifié, version 5.0.0, 24 déc. 2026 |
| Téléchargements par semaine | 677 217, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/@aparajita/capacitor-secure-storage)) | 220, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nous avons mesuré nous-mêmes les deux tailles le 24 déc. 2026 : esbuild 0.28.2, toute l’entrée principale, minifiée, sans les dépendances peer, puis gzip.
