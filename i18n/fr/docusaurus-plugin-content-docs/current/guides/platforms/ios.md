---
title: "Guide de la plateforme iOS"
topics: [ios, capacitor]
description: "Strata Storage sur iOS : installez le plugin Capacitor, choisissez entre UserDefaults, le Keychain, SQLite et les fichiers, et vérifiez sur un appareil."
---

# Guide de la plateforme iOS

Le plugin Capacitor de Strata Storage fournit sur iOS les adaptateurs `preferences` (UserDefaults), `secure` (Keychain), `sqlite` et `filesystem`.

Strata Storage 5.x vise Capacitor 9 et iOS 16 ou plus récent.

## Installation {#installation}

```bash
yarn add strata-storage
yarn cap sync ios
```

## Mise en place native {#native-setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('draft:1', { title: 'First draft' }, { storage: 'sqlite' });
await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
```

La fonction n’enregistre les adaptateurs natifs que dans une application Capacitor. Utilisez l’instance `storage` préparée dans toute l’application.

## Choix du stockage {#storage-choices}

| Adaptateur | À utiliser pour | Limite |
|---|---|---|
| `preferences` | Petits réglages de l’application | Non chiffré ; pas d’option de synchronisation iCloud dans `StrataConfig` |
| `secure` | Données clé-valeur sensibles | Pas d’option de demande biométrique ni d’accessibilité du Keychain dans `StorageOptions` |
| `sqlite` | Ensembles clé-valeur structurés plus grands | `Strata` n’a pas d’API atomique `transaction()` au premier niveau |
| `filesystem` | Valeurs JSON dans des fichiers | Le dossier est fixé par l’adaptateur natif |

Les définitions du plugin Capacitor comprennent des méthodes Keychain et UserDefaults de plus bas niveau, mais les options d’adaptateur de `Strata` n’exposent ni App Groups, ni exigence biométrique, ni synchronisation iCloud, ni dossier par appel. Utilisez une intégration native vérifiée à part si votre application a besoin de l’un de ces comportements.

## Vérification {#verification}

Déroulez la [grille de vérification native](./device-verification.md) dans un simulateur ou sur un appareil. Vérifiez les valeurs après avoir forcé l’arrêt et relancé l’application, puis confirmez la voie de stockage native de chaque adaptateur. Un test dans le navigateur ne peut pas prouver la persistance du Keychain, de UserDefaults, de SQLite ou des fichiers.

## Voir aussi {#see-also}

- [Guide Capacitor](./capacitor.md)
- [Adaptateur SQLite](../../api/adapters/capacitor/sqlite.md)
- [Adaptateur secure](../../api/adapters/capacitor/secure.md)
