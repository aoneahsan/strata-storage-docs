---
title: "Guide de la plateforme Capacitor"
topics: [capacitor, ios, android]
description: "Strata Storage dans une application Capacitor : enregistrez les adaptateurs preferences, sqlite, secure et filesystem du plugin, puis testez-les."
---

# Guide de la plateforme Capacitor

Strata Storage livre les adaptateurs web dans son point d’entrée principal. Les adaptateurs natifs `preferences`, `sqlite`, `secure` et `filesystem` s’activent à la demande par `strata-storage/capacitor`.

Strata Storage 5.x vise Capacitor 9. Le plugin natif demande l’API Android 26 ou plus récente et iOS 16 ou plus récent.

## Installation {#installation}

```bash
yarn add strata-storage @capacitor/core
yarn cap sync
```

Compilez et synchronisez les projets natifs de l’application hôte après avoir installé le paquet. Le plugin natif ne fonctionne que dans une application Capacitor iOS ou Android.

## Mise en place de base {#basic-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: Capacitor.isNativePlatform()
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` enregistre les adaptateurs web. `registerCapacitorAdapters()` ajoute les adaptateurs natifs et rafraîchit l’instance sur une plateforme native ; dans un navigateur, elle se termine sans les enregistrer. Appelez-la avant la première opération native. Utilisez une seule instance préparée dans votre application plutôt que d’en créer une par écran.

## Détection de la plateforme {#platform-detection}

```typescript
import { Capacitor } from '@capacitor/core';

const platform = Capacitor.getPlatform(); // 'web', 'ios' or 'android'
const native = Capacitor.isNativePlatform();
```

Choisissez un adaptateur explicitement quand une valeur a une exigence de stockage précise :

```typescript
await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('session_token', token, { storage: 'secure', ttl: 3_600_000 });
```

L’option `storage` choisit un adaptateur enregistré. Elle ne rend pas `preferences` disponible dans le navigateur. Gardez des replis web dans votre liste `defaultStorages` pour le code partagé, et testez chaque voie native explicite sur un appareil.

## Configuration des adaptateurs natifs {#native-adapter-configuration}

`StrataConfig.adapters.preferences` et `.secure` acceptent des booléens. Le `StorageOptions` de premier niveau n’expose ni demande biométrique, ni dossier de fichiers par appel, ni nom de fichier de préférences Android. Pour des bases SQLite séparées, créez des instances `SqliteAdapter` distinctes, enregistrez chacune avec sa propre instance `Strata`, puis appelez `refreshAdapters()` ; voir la [référence de l’adaptateur SQLite](../../api/adapters/capacitor/sqlite.md).

## Tests {#testing}

Suivez le [guide de vérification sur appareil](./device-verification.md) sur iOS et sur Android. Un test dans le navigateur fait travailler les adaptateurs web et le repli du plugin, pas la persistance native. Après avoir changé du code natif, synchronisez et recompilez l’application hôte avant de tester.

## Voir aussi {#see-also}

- [Guide Android](./android.md)
- [Guide iOS](./ios.md)
- [Guide web](./web.md)
- [Exemples avec plusieurs stockages](../../examples/multi-storage.md)
