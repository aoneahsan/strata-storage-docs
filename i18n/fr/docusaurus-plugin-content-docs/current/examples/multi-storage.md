---
description: "Plusieurs adaptateurs dans une instance Strata Storage : chaîne de repli, adaptateur par appel, choix par plateforme, et ce qui suit une écriture ratée."
---

# Exemples avec plusieurs stockages

Une instance Strata peut choisir parmi ses adaptateurs enregistrés. La liste par défaut choisit le premier adaptateur disponible à l’initialisation ; une erreur d’écriture ultérieure n’est pas réessayée ailleurs automatiquement.

## Chaîne de repli {#storage-fallback-chain}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'sessionStorage', 'memory'],
});
await storage.set('draft', { title: 'First pass' });
```

Utilisez un tableau explicite dans une opération quand l’appelant a besoin de son propre ordre de préférence :

```typescript
await storage.set('draft', draft, {
  storage: ['indexedDB', 'localStorage'],
});
```

## Opérations propres à un stockage {#storage-specific-operations}

```typescript
await storage.set('profile', profile, { storage: 'indexedDB' });
await storage.set('tab', 'details', { storage: 'sessionStorage' });
await storage.set('temporary-filter', filter, { storage: 'memory', ttl: 300_000 });
```

Choisissez un adaptateur selon la durée de vie et le quota de la valeur. `memory` est perdu quand la page se ferme ; `sessionStorage` est propre à l’onglet.

## Stockage adapté à la plateforme {#platform-adaptive-storage}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);
```

Les stockages natifs demandent l’enregistrement de l’adaptateur et une vérification sur appareil. `secure` n’est pas un repli pour le navigateur.

## Migration de stockage {#storage-migration}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'localStorage' });
for (const key of keys) {
  const value = await storage.get(key, { storage: 'localStorage' });
  if (value === null) continue;
  await storage.set(key, value, { storage: 'indexedDB' });
  const copied = await storage.get(key, { storage: 'indexedDB' });
  if (copied !== null) await storage.remove(key, { storage: 'localStorage' });
}
```

Testez les migrations sur de vraies données avant de supprimer l’ancienne clé. Une lecture non nulle ne prouve pas à elle seule que les objets sont égaux ; ajoutez une vérification propre à l’application quand cela compte.

## Répartition entre stockages {#storage-load-balancing}

Strata ne déplace pas les valeurs entre adaptateurs selon leur occupation. Choisissez l’adaptateur explicitement, d’après les règles de quota et de durée de votre application.

## Stratégie de synchronisation {#storage-sync-strategy}

Pour les notifications entre onglets, configurez `sync` et abonnez-vous aux changements. Ce n’est pas une fusion atomique d’écritures simultanées. Voir le [guide de la synchronisation entre onglets](../guides/features/sync.md).

## Choisir selon le type de stockage {#storage-type-routing}

```typescript
function storageForKey(key: string): 'indexedDB' | 'memory' {
  return key.startsWith('draft:') ? 'indexedDB' : 'memory';
}

await storage.set(key, value, { storage: storageForKey(key) });
```

N’envoyez pas une valeur du navigateur vers un adaptateur natif qui n’a pas été enregistré, et ne traitez pas le stockage local comme l’autorité d’authentification du serveur.

## Voir aussi {#see-also}

- [Adaptateurs de stockage](../api/adapters/README.md)
- [Guide de configuration](../configuration.md)
