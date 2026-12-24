---
description: "L’adaptateur SQLite de Strata Storage garde des paires clé-valeur dans une base native sur iOS et Android, sans SQL brut : la mise en place et les limites."
---

# Adaptateur SQLite

L’adaptateur SQLite facultatif pour Capacitor stocke les enregistrements clé/valeur de Strata dans une base SQLite native sur iOS et Android. L’API publique de Strata reste une API clé/valeur : elle n’expose par `storage` ni SQL brut, ni index, ni transactions SQL atomiques.

## Enregistrer et vérifier {#register-and-verify}

```typescript
import { defineStorage } from 'strata-storage';
import { SqliteAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({ defaultStorages: ['sqlite'] });
storage.registerAdapter(new SqliteAdapter());
await storage.refreshAdapters();

await storage.set('user:1', { age: 32, city: 'Lahore' }, {
  storage: 'sqlite',
});
const user = await storage.get<{ age: number; city: string }>('user:1', {
  storage: 'sqlite',
});
```

Il faut une application Capacitor en marche sur iOS ou Android et un projet natif synchronisé. Un onglet de navigateur ne peut pas prouver une lecture native. Refaites la lecture après un redémarrage de l’application et suivez le [guide de vérification sur appareil](../../../guides/platforms/device-verification.md).

## Séparer les stockages natifs {#separate-native-stores}

`SqliteAdapter` accepte les options de constructeur `database` et `table`. Utilisez des instances distinctes quand des domaines différents ont besoin de stockages physiques différents :

```typescript
const settings = defineStorage({ defaultStorages: ['sqlite'] });
settings.registerAdapter(new SqliteAdapter({
  database: 'settings',
  table: 'preferences',
}));
await settings.refreshAdapters();

await settings.set('theme', 'dark', { storage: 'sqlite' });
```

Les noms de base et de table sont validés. Ne passez jamais une saisie libre de l’utilisateur comme nom. Les changements de l’implémentation native sur les stockages multiples et l’enveloppe des valeurs doivent encore passer la matrice d’appareils du projet avant toute affirmation pour la production.

## Requêtes sur les valeurs décodées {#query-decoded-values}

`storage.query()` examine les champs de la valeur renvoyée par `get()`. Elle n’interroge ni la clé physique, ni les métadonnées de l’enveloppe Strata, ni un chemin `value.*` :

```typescript
const adultsInLahore = await storage.query<{ age: number; city: string }>({
  age: { $gte: 18 },
  city: 'Lahore',
}, { storage: 'sqlite' });
```

Pour trouver des clés par leur nom, utilisez `storage.keys(/^user:/, { storage: 'sqlite' })`. Pour un enregistrement en attente, stockez `syncStatus` dans la valeur et interrogez `{ syncStatus: 'pending' }`. Une requête Strata lit et évalue des enregistrements décodés ; ce n’est pas une requête SQL native indexée. Si votre application a besoin de requêtes SQL indexées, utilisez directement une API de base de données native.

## Taille et expiration {#size-and-expiry}

`SqliteAdapter.size(true)` renvoie le détail en octets des clés, des valeurs et des métadonnées dans l’implémentation native. Les chiffres dépendent des enregistrements réels et de la plateforme. Avec le TTL de Strata, une valeur expirée se lit comme absente, et `cleanupExpired()` peut récupérer sa place. Vérifiez ces comportements sur l’appareil visé avant de vous y fier.

## Limite des transactions {#transaction-boundary}

L’adaptateur propose en interne un lot séquentiel, au mieux de ses possibilités ; `capabilities.transactional` vaut false. L’échec d’une opération n’annule pas une écriture déjà validée. Prévoyez un chemin de récupération dans votre application quand plusieurs écritures doivent réussir ensemble.

L’implémentation native, l’isolation, l’expiration et la taille sont suivies dans la [vérification sur appareil](../../../guides/platforms/device-verification.md). Cette page n’annonce aucun résultat sur simulateur ou appareil physique.
