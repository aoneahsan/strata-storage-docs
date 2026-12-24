---
description: "Une instance Strata Storage pour une application Capacitor : adaptateurs natifs, stockage par plateforme, état de l’application et essai sur un téléphone."
---

# Exemples pour une application Capacitor

Une application Capacitor peut utiliser les mêmes appels `set()` et `get()` sur le web, iOS et Android une fois les adaptateurs natifs enregistrés. Une version navigateur fait travailler les adaptateurs web ; la persistance native doit être testée sur un appareil.

## Mise en place de base avec Capacitor {#basic-capacitor-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

Créez cette instance une seule fois au démarrage de l’application et partagez-la entre les écrans. Appelez `registerCapacitorAdapters()` avant la première opération native.

## Stockage selon la plateforme {#platform-specific-storage}

```typescript
if (native) {
  await storage.set('theme', 'dark', { storage: 'preferences' });
  await storage.set('offline-draft', draft, { storage: 'sqlite' });
  await storage.set('device-credential', credential, { storage: 'secure' });
} else {
  await storage.set('theme', 'dark', { storage: 'localStorage' });
  await storage.set('offline-draft', draft, { storage: 'indexedDB' });
}
```

Un type de stockage natif explicite n’est pas disponible dans un navigateur ordinaire. Choisissez un repli dans le navigateur pour le code partagé ; vérifiez la disponibilité native et l’aller-retour sur les deux appareils.

## Authentification biométrique {#biometric-authentication}

L’adaptateur `secure` de Strata ne fournit ni demande biométrique ni option `biometricOnly`. Si l’application hôte a besoin d’un contrôle biométrique, elle doit choisir et vérifier un mécanisme d’authentification distinct. Ce contrôle ne garantit pas qu’une valeur écrite avec Strata reste protégée par la biométrie lors des lectures suivantes.

## Persistance de l’état de l’application {#app-state-persistence}

```typescript
import { App } from '@capacitor/app';

const listener = await App.addListener('appStateChange', async ({ isActive }) => {
  if (!isActive) {
    await storage.set('lastPauseAt', Date.now(), {
      storage: native ? 'preferences' : 'localStorage',
    });
  }
});

// Remove the listener when the app shell is disposed.
await listener.remove();
```

Suivez le [guide de vérification sur appareil](../guides/platforms/device-verification.md) pour tester la persistance après un redémarrage et chaque adaptateur. Un événement d’état de l’application ne remplace pas l’attente de la fin d’une écriture quand les données doivent être durables.

## Voir aussi {#see-also}

- [Guide de la plateforme Capacitor](../guides/platforms/capacitor.md)
- [Référence des adaptateurs natifs](../api/adapters/README.md)
