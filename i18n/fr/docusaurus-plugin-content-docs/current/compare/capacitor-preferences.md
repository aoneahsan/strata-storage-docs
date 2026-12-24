---
title: "Migrer depuis @capacitor/preferences"
sidebar_label: "Depuis @capacitor/preferences"
description: "Remplacez les appels à Capacitor Preferences par l’adaptateur preferences de Strata Storage, arrêtez de tout convertir en chaînes et copiez vos clés."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Passer de @capacitor/preferences à Strata Storage

`@capacitor/preferences` garde des chaînes dans UserDefaults, SharedPreferences et, sur le web, dans `localStorage`. Pour une poignée de réglages texte, c’est le choix le plus simple, et l’équipe de Capacitor le maintient. Le changement vaut la peine quand les préférences deviennent un stockage parmi d’autres, ou après un `JSON.stringify` de trop.

## Les appels à Preferences sans l’objet `{ key }` {#preferences-calls-without-the--key--wrapper}

| @capacitor/preferences | Strata Storage |
|---|---|
| `Preferences.set({ key, value })` | `storage.set(key, value, { storage: 'preferences' })` |
| `Preferences.get({ key })` renvoie `{ value }` | `storage.get(key, { storage: 'preferences' })` renvoie la valeur |
| `Preferences.remove({ key })` | `storage.remove(key, { storage: 'preferences' })` |
| `Preferences.keys()` renvoie `{ keys }` | `storage.keys(undefined, { storage: 'preferences' })` renvoie le tableau |
| `Preferences.clear()` | `storage.clear({ storage: 'preferences' })` |

Les valeurs n’ont pas à être des chaînes. Un objet entre et ressort comme un objet.

## Mise en place et copie {#setup-and-copy}

Les adaptateurs natifs s’enregistrent à l’exécution et demandent `npx cap sync` après l’installation du paquet. Sans cela, le module natif n’arrive jamais dans vos projets iOS et Android.

```ts
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const target = Capacitor.isNativePlatform() ? 'preferences' : 'localStorage';

export const storage = defineStorage({ defaultStorages: [target, 'memory'] });

export async function moveFromPreferences(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:preferences')) return;
  const { keys } = await Preferences.keys();
  for (const key of keys) {
    const { value } = await Preferences.get({ key });
    if (value !== null) await storage.set(key, value);
  }
  await storage.set('moved:preferences', true);
}
```

Ce code copie chaque valeur telle qu’elle était, en chaîne. Si vous stockiez du JSON, appelez d’abord `JSON.parse` pour ne pas emporter la conversion avec vous.

Ne supposez pas que les anciennes et les nouvelles clés sont les mêmes entrées, même si toutes finissent dans UserDefaults ou SharedPreferences. Copiez, puis relisez.

## Vérifier sur un appareil {#check-it-on-a-device}

Un essai dans le navigateur passe par `localStorage`, pas par le chemin natif. Installez une version qui contient d’anciennes données, mettez-la à jour vers la nouvelle et lisez une clé déplacée sur iOS et sur Android ([vérification sur appareil](../guides/platforms/device-verification.md)). Retirez le plugin dans une version ultérieure.

## Ce que dit la documentation de Capacitor {#what-the-capacitor-docs-say}

Lu dans la documentation de Capacitor et le registre npm, le 24 déc. 2026. Ces pages ne parlent pas d’IndexedDB, de sessionStorage, des cookies, de l’URL, du Keychain d’iOS ni du stockage sécurisé d’Android, donc ces lignes sont omises. [Vérifiez vous-même @capacitor/preferences](https://capacitorjs.com/docs/apis/preferences), ou voyez la [page côte à côte](https://stratastorage.aoneahsan.com/compare/capacitor-preferences).

| Stockage ou capacité | @capacitor/preferences | Strata Storage |
|---|---|---|
| localStorage | En partie. Utilisé comme repli quand l’application tourne en PWA, sans choix direct ([source](https://capacitorjs.com/docs/apis/preferences), 24 déc. 2026) | Oui |
| Préférences natives (UserDefaults / SharedPreferences) | Oui ([source](https://capacitorjs.com/docs/apis/preferences), 24 déc. 2026) | Oui |
| Stockages web et natifs derrière une seule API | En partie. Une seule API sur un seul stockage par plateforme, chaînes uniquement ; la page précise que ce n’est pas conçu comme une base de données locale ([source](https://capacitorjs.com/docs/apis/preferences), 24 déc. 2026) | Oui |
| Aucune dépendance d’exécution | Oui. @capacitor/core est une dépendance peer ([source](https://registry.npmjs.org/@capacitor/preferences/latest), 24 déc. 2026) | Oui |

| Donnée du paquet | @capacitor/preferences | Strata Storage |
|---|---|---|
| Licence | MIT ([source](https://registry.npmjs.org/@capacitor/preferences/latest)) | MIT ([source](https://registry.npmjs.org/strata-storage/latest)) |
| Version npm | 9.0.3 | 5.0.0 |
| Taille du bundle | 807 octets avec gzip, 1 641 minifié, version 9.0.3, 24 déc. 2026. Partie JavaScript seulement ; le code natif n’est pas compté | 23 101 octets avec gzip, 83 615 minifié, version 5.0.0, 24 déc. 2026 |
| Téléchargements par semaine | 1 887 294, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/@capacitor/preferences)) | 220, du 16 déc. 2026 au 22 déc. 2026 ([source](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nous avons mesuré nous-mêmes les deux tailles le 24 déc. 2026 : esbuild 0.28.2, toute l’entrée principale, minifiée, sans les dépendances peer, puis gzip.
