---
title: "Guide de la plateforme Android"
topics: [android, capacitor]
description: "Strata Storage sur Android : installez le plugin Capacitor, choisissez entre preferences, secure, sqlite et filesystem, et vérifiez sur un appareil."
---

# Guide de la plateforme Android

Le plugin Capacitor de Strata Storage fournit sur Android les adaptateurs `preferences` (SharedPreferences), `secure` (préférences chiffrées), `sqlite` et `filesystem`.

## Installation {#installation}

```bash
yarn add strata-storage
yarn cap sync android
```

Strata Storage 5.x vise Capacitor 9. Sa bibliothèque Android se compile avec l’API 37 et demande l’API 26 ou plus récente. L’adaptateur `secure` chiffre en AES-256-GCM avec des clés gardées dans Android Keystore ; les valeurs écrites par 4.x passent dans le nouveau fichier à leur première lecture. La bibliothèque fournit les règles R8 pour l’application. L’application hôte choisit son SDK cible ; examinez la configuration fusionnée avant de publier.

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
await storage.set('token', token, { storage: 'secure' });
```

Les adaptateurs natifs demandent une application Android Capacitor en fonctionnement. L’adaptateur Filesystem utilise le dossier interne de l’application : cette API ne demande donc pas d’autorisations étendues sur le stockage externe. N’ajoutez pas `MANAGE_EXTERNAL_STORAGE` ni les anciennes autorisations de lecture et d’écriture pour ces opérations.

## Choix du stockage {#storage-choices}

| Adaptateur | À utiliser pour | Limite |
|---|---|---|
| `preferences` | Petits réglages de l’application | Non chiffré |
| `secure` | Données clé-valeur sensibles | Pas d’option de demande biométrique dans `StorageOptions` |
| `sqlite` | Ensembles clé-valeur structurés plus grands | `Strata` n’a pas d’API atomique `transaction()` au premier niveau |
| `filesystem` | Une valeur JSON dans un fichier par clé | Pas d’option de dossier par appel |

Les champs de configuration `adapters.preferences` et `adapters.secure` sont des booléens. Des options par appel comme `directory`, `allowBackup`, `keyAlias` et `userAuthenticationRequired` ne sont pas dans l’API TypeScript publique. Réglez la politique de sauvegarde Android dans la configuration native de l’application hôte, pas avec une option de `set()`.

## Vérification {#verification}

Déroulez la [grille de vérification native](./device-verification.md) après avoir synchronisé le paquet. Vérifiez la lecture et l’écriture, la persistance après un arrêt forcé, l’isolation SQLite et les opérations sur fichiers, sur un appareil ou un émulateur. Un navigateur web ne fait pas travailler le pont natif.

## Voir aussi {#see-also}

- [Guide Capacitor](./capacitor.md)
- [Adaptateur SQLite](../../api/adapters/capacitor/sqlite.md)
- [Adaptateur secure](../../api/adapters/capacitor/secure.md)
