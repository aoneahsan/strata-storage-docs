---
description: "Strata Storage dans le navigateur : partez d’une instance prête, suivez les changements entre onglets, et gérez service workers, quota et persistance."
---

# Guide de la plateforme web

Les adaptateurs navigateur de Strata Storage donnent une seule API clé/valeur sur plusieurs stockages du navigateur. L’adaptateur choisi détermine toujours la persistance, le quota et la disponibilité.

## Commencer avec une instance prête pour le navigateur {#start-with-a-browser-ready-instance}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` enregistre memory, localStorage, sessionStorage, IndexedDB, les cookies et l’adaptateur Cache. L’initialisation se fait à la première utilisation. Sans option `storage` explicite, Strata essaie vos `defaultStorages` dans l’ordre et utilise le premier adaptateur enregistré et disponible ; il ne mesure pas les stockages pour choisir le plus rapide.

Pour choisir un stockage volontairement :

```typescript
await storage.set('setting', 'dark', { storage: 'localStorage' });
await storage.set('temporary', 'editing', { storage: 'memory' });
await storage.set('draft', { title: 'First pass' }, {
  storage: ['indexedDB', 'localStorage'],
});
```

La disponibilité et le quota du stockage web dépendent du navigateur, de ses réglages, du mode de navigation et de l’appareil. Testez chaque navigateur cible et un aller-retour après rechargement. Voir la [carte des adaptateurs](../../api/adapters/README.md) pour ce que stocke chacun.

## Changements entre onglets {#cross-tab-changes}

```typescript
const sharedStorage = defineStorage({ sync: { enabled: true } });
const unsubscribe = sharedStorage.subscribe(change => {
  if (change.source === 'remote') {
    // Refresh the affected view from storage.
  }
});

// Call unsubscribe() when this view is removed.
```

Les notifications entre onglets ne rendent pas une écriture atomique d’un onglet à l’autre. Utilisez un serveur ou un protocole coordonné pour les opérations qui ne doivent pas être répétées.

## Service workers {#service-workers}

L’adaptateur Cache de Strata demande `window` et sert aux données clé/valeur sérialisables en JSON dans les pages du navigateur. Ce n’est pas l’interface de cache de requêtes et réponses d’un service worker. Dans cette portée, utilisez l’API Cache du navigateur pour la coque de l’application ou des réponses HTTP :

```javascript
// In a service worker
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open('app-shell-v1');
    await cache.add('/index.html');
  })());
});
```

Choisissez une version de cache et une politique de mise à jour pour votre application. L’exemple ne montre que l’installation et ne fournit ni repli hors ligne ni parcours de mise à jour.

## Quota et stockage persistant {#quota-and-persistent-storage}

```typescript
if (navigator.storage?.estimate) {
  const estimate = await navigator.storage.estimate();
  // Inspect estimate.usage and estimate.quota for this browser.
}
```

`navigator.storage.persist()` est une demande d’autorisation au navigateur, pas la garantie que les données d’IndexedDB ou de Cache survivent à toute action de l’utilisateur. Traitez les échecs d’écriture et gardez un moyen de récupérer les données importantes.

Pour une file d’envoi dans l’application, voir l’[exemple de prise en charge hors ligne](../../examples/offline-support.md). Le serveur doit éliminer les doublons des opérations renvoyées.
