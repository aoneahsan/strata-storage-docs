---
description: "Gardez de petits réglages dans les préférences natives avec Strata Storage : UserDefaults sur iOS, SharedPreferences sur Android. Mise en place et contrôles."
---

# Adaptateur Preferences

Stockez de petits réglages d’application dans les préférences natives d’iOS et d’Android avec Capacitor.

## Mise en place {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({ namespace: 'myapp' });
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
const theme = await storage.get<string>('theme', { storage: 'preferences' });
```

Appelez `registerCapacitorAdapters` dans une application Capacitor native avant la première opération de stockage natif. Dans un navigateur, cette fonction revient sans enregistrer d’adaptateur natif.

## Configuration {#configuration}

`StrataConfig.adapters.preferences` accepte un booléen. Il n’expose ni App Group, ni préfixe de clé, ni synchronisation iCloud. Utilisez le `namespace` de l’instance pour séparer des groupes logiques de clés.

```typescript
const storage = defineStorage({
  namespace: 'settings',
  defaultStorages: ['preferences', 'memory'],
  adapters: { preferences: true },
});
await registerCapacitorAdapters(storage);
```

Pour des enregistrements plus gros, utilisez l’[adaptateur SQLite](./sqlite.md) ou l’[adaptateur Filesystem](./filesystem.md). Pour les valeurs sensibles, utilisez l’[adaptateur Secure](./secure.md).

## Vérification {#verification}

La lecture, l’écriture, la persistance et la disponibilité natives demandent encore des contrôles sur des appareils iOS et Android. Voir le [guide de vérification sur appareil](../../../guides/platforms/device-verification.md).
