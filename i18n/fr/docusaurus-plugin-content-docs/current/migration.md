---
title: "Guide de migration de Strata Storage"
sidebar_position: 9
topics: [migration, capacitor, web]
description: "Passez à la mise en place actuelle de Strata Storage : defineStorage() sur le web, adaptateurs Capacitor à la demande, clés existantes et vérification."
---

# Guide de migration de Strata Storage

Le paquet principal exporte la classe `Strata`, mais `new Strata()` démarre **sans aucun adaptateur enregistré**. Utilisez `defineStorage()` pour l’ensemble web standard, ou enregistrez les adaptateurs explicitement avant d’appeler les méthodes de stockage. Les adaptateurs natifs vivent dans le point d’entrée `strata-storage/capacitor`.

## De 4.x à 5.0 {#from-4x-to-50}

**4.x est fermé et ne reçoit plus de publications.** Utilisez 5.x.

**Une lecture ratée lève une erreur.** `get()` sur les quatre stockages natifs, `localStorage`, `sessionStorage` et l’API Cache répondait `null` aussi bien quand rien n’était stocké que quand la lecture échouait. Un échec est maintenant rejeté avec la nouvelle `StorageReadError` (`code: 'STORAGE_READ_FAILED'`) ; `null` signifie que rien n’est stocké. Si vous traitez `null` comme « déconnecté », vous ne déconnectez plus personne à cause d’un magasin de clés verrouillé.

```typescript
import { StorageReadError } from 'strata-storage';

try {
  const session = await storage.get('session', { storage: 'secure' });
  if (session === null) showSignIn();
} catch (error) {
  if (error instanceof StorageReadError) retryLater();
  else throw error;
}
```

**`secure` ne se replie jamais sur un stockage non chiffré.** Avec `defaultStorages: ['secure', 'localStorage']` et aucun adaptateur natif enregistré, 4.x écrivait la valeur dans `localStorage`. 5.0 lève une erreur. Mettez `allowInsecureFallback: 'web'` pour l’autoriser dans les navigateurs seulement, ou `true` pour l’autoriser partout. Tout autre stockage de la liste que rien n’a enregistré est toujours ignoré, avec un avertissement dans la console.

```typescript
const storage = defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
await registerCapacitorAdapters(storage);
```

**Le `storage` prêt à l’emploi est passé dans `strata-storage/default`,** avec `ensureInitialized` et l’export par défaut. Importer `strata-storage` ne construit plus d’instance. En tirer un seul petit export coûte maintenant 0,3 ko avec gzip, contre 20,4 ko avant. Une application qui appelle `defineStorage()` porte toujours les adaptateurs web et grossit de 0,9 ko.

```diff
- import { storage } from 'strata-storage';
+ import { storage } from 'strata-storage/default';
```

**`strata-storage/capacitor` importe lui-même `@capacitor/core`.** Il cherchait auparavant le plugin sur `window.Capacitor`, ce qui ne marche qu’une fois `@capacitor/core` chargé par l’application. Avant cela, chaque stockage natif se déclarait indisponible, pour de bon.

**La version navigateur du plugin ne propose plus `secure`.** Elle gardait ces valeurs en clair dans IndexedDB.

**Le chiffrement Android utilise des clés gardées dans Android Keystore** (AES-256-GCM pour les entrées, HMAC-SHA256 pour leurs noms) à la place d’`EncryptedSharedPreferences` de Jetpack, déprécié. Les valeurs écrites par 4.x passent dans le nouveau fichier à leur première lecture ; l’ancienne copie ne disparaît qu’une fois la nouvelle sur le disque. L’avis de dépréciation de Gradle a disparu. Si votre propre code natif ouvre directement l’ancien fichier, lisez plutôt ces valeurs avec Strata.

## Mise en place web {#web-setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

La fabrique enregistre les adaptateurs web et s’initialise à la première opération. Appeler `initialize()` vous-même est facultatif. Une mise en place manuelle avec `new Strata()` doit appeler `registerWebAdapters(storage)` ou `storage.registerAdapter(...)` avant toute utilisation.

## Mise en place de Capacitor {#capacitor-setup}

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
```

`registerCapacitorAdapters()` enregistre Preferences, SQLite, Secure et Filesystem sur une plateforme Capacitor native, puis rafraîchit l’instance. Dans un navigateur, elle n’enregistre rien de natif. Importez-la depuis le sous-chemin Capacitor, pas depuis la racine du paquet.

## Clés existantes {#existing-keys}

Les adaptateurs web `localStorage` et `sessionStorage` écrivent maintenant avec le préfixe de clé physique `strata:`. La bibliothèque peut reprendre à la lecture ses anciennes enveloppes sans préfixe. Si un script externe lit une clé physique directement avant le chargement de Strata, configurez `keyPrefix: false` et testez ce lecteur avant la mise à niveau ; la page [configuration](./configuration.md#key-ownership) explique le contrôle d’appartenance.

## Vérifier la migration {#verify-the-migration}

1. Compilez avec les exports actuels du paquet et vérifiez l’enregistrement des adaptateurs dans chaque instance `new Strata()` personnalisée.
2. Lisez une clé connue d’avant la mise à niveau, écrivez une nouvelle valeur, rechargez et relisez-la.
3. Sur iOS et Android, synchronisez le projet natif et suivez le [guide de vérification sur appareil](./guides/platforms/device-verification.md). Les tests dans le navigateur ne peuvent pas prouver la persistance native.
