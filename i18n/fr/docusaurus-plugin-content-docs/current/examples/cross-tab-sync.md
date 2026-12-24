---
description: "Gardez l’affichage d’un thème à jour entre les onglets avec les événements de Strata Storage. Une notification ne rend pas les écritures atomiques."
---

# Exemples de changements entre onglets

Strata peut avertir un autre onglet du navigateur d’un changement dans un adaptateur partagé pris en charge. Une notification aide une vue à se rafraîchir ; elle ne rend pas atomiques deux écritures simultanées et ne synchronise pas une session authentifiée.

## Garder l’affichage du thème à jour {#keep-a-theme-view-current}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: { enabled: true, storages: ['localStorage'] },
});

async function applySavedTheme(): Promise<void> {
  const theme = await storage.get<'light' | 'dark'>('theme', {
    storage: 'localStorage',
  });
  document.documentElement.dataset.theme = theme ?? 'light';
}

const unsubscribe = storage.subscribe(change => {
  if (change.key === 'theme' && change.source === 'remote') {
    void applySavedTheme();
  }
});

await applySavedTheme();
await storage.set('theme', 'dark', { storage: 'localStorage' });
// Call unsubscribe() when this view is removed.
```

Un onglet qui reçoit un événement distant relit la valeur ; l’événement lui-même n’est pas un enregistrement durable. Testez deux vrais onglets et un rechargement dans votre navigateur cible.

## La limite de l’authentification {#authentication-boundary}

Gardez les identifiants et la validité de la session du côté de votre serveur ou de votre fournisseur d’identité. Ne mettez pas de jeton d’authentification dans `localStorage` et ne le diffusez pas avec Strata. Pour une session existante gérée par le serveur, vous pouvez publier un indice sans secret et revérifier auprès du serveur dans les autres onglets :

```typescript
const stopSessionHints = storage.subscribe(change => {
  if (change.key === 'session-check' && change.source === 'remote') {
    void refreshSessionFromServer();
  }
});

await storage.set('session-check', Date.now(), {
  storage: 'localStorage',
});
// Call stopSessionHints() when this view is removed.
```

L’indice ne connecte ni ne déconnecte un onglet. Seule la réponse du serveur détermine l’état de la session.

## Limites {#limits}

- La mémoire est propre à une page ou à un processus : elle ne transporte rien entre onglets.
- Un abonnement doit être annulé quand son propriétaire disparaît.
- Plusieurs onglets qui changent une même valeur peuvent toujours entrer en concurrence. Utilisez une opération côté serveur ou un autre protocole coordonné quand l’ordre et l’unicité comptent.
- `StorageOptions` n’a pas d’interrupteur `syncEnabled` par appel. Configurez la synchronisation sur l’instance et choisissez vos adaptateurs avec soin.

Voir la [référence de la synchronisation](../api/features/sync.md) pour toutes les options de configuration.
