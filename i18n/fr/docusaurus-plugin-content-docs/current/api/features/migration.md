---
description: "L’API de migration de Strata Storage : l’interface Migration et la classe MigrationManager pour des données versionnées, avec retour arrière et exemples."
---

# API de migration

Des utilitaires de migration et de gestion des versions, pour faire évoluer votre schéma de stockage.

> **Note :** les migrations sont un **utilitaire EXPÉRIMENTAL, au niveau de l’adaptateur** (`MigrationManager`). Elles ne se configurent **pas** par `StrataConfig` : il n’y a pas d’option `migrations` sur `new Strata(...)`. Vous les lancez explicitement sur un **adaptateur** de stockage de bas niveau (par exemple `LocalStorageAdapter`, `IndexedDBAdapter`).

## Vue d’ensemble {#overview}

Quand votre application évolue, vous pouvez avoir à changer la structure des données stockées. L’API de migration fournit un petit outil autonome, `MigrationManager`, pour transformer sans risque les données d’un ancien format vers un nouveau. Il suit la version actuelle du schéma en interne (sous la clé `__strata_version__`) et lance les migrations enregistrées nécessaires pour **monter** ou **descendre** vers une version cible.

## Importation {#importing}

Tout vient du point d’entrée principal du paquet :

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';
```

## L’interface `Migration` {#the-migration-interface}

```typescript
interface Migration {
  version: number;
  up: (adapter: StorageAdapter) => Promise<void>;
  down?: (adapter: StorageAdapter) => Promise<void>;
}
```

- `version` : la version de schéma que cette migration produit. Les migrations s’exécutent dans l’ordre croissant en montant, décroissant en descendant.
- `up` : applique la migration. Reçoit le `StorageAdapter` de bas niveau.
- `down` : la migration inverse, facultative, utilisée pour aller vers une version cible plus basse.

Les fonctions `up`/`down` reçoivent un `StorageAdapter` : elles lisent et écrivent donc par ses primitives, `adapter.get(key)`, `adapter.set(key, value)`, `adapter.remove(key)`, `adapter.keys()`, `adapter.has(key)` et `adapter.clear()`. Attention : `adapter.get(key)` renvoie une enveloppe `StorageValue` (`{ value, created, updated, ... }` ou `null`), et `adapter.set(key, value)` attend cette même forme d’enveloppe.

## La classe `MigrationManager` {#the-migrationmanager-class}

`MigrationManager` a exactement deux méthodes publiques :

| Méthode | Description |
|--------|-------------|
| `register(migration: Migration): void` | Enregistre une migration. Les migrations restent triées par `version`. |
| `migrate(adapter: StorageAdapter, targetVersion: number): Promise<void>` | Fait monter ou descendre les données de l’adaptateur vers `targetVersion`. |

```typescript
const manager = new MigrationManager();
manager.register(migration);
await manager.migrate(adapter, targetVersion);
```

`migrate()` lit la version actuelle dans l’adaptateur, la compare à `targetVersion` et :

- lance le `up()` de chaque migration en attente, dans l’ordre croissant, pour **monter**, ou
- lance le `down()` de chaque migration, dans l’ordre décroissant, pour **descendre**.

Après chaque étape, la nouvelle version est enregistrée sous `__strata_version__`. Si la version actuelle est déjà égale à `targetVersion`, `migrate()` ne fait rien.

## Préparer un adaptateur {#setting-up-an-adapter}

`migrate()` agit sur un adaptateur initialisé, **pas** sur une instance `Strata` :

```typescript
import { LocalStorageAdapter } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();
```

Tout adaptateur qui implémente `StorageAdapter` convient, par exemple `IndexedDBAdapter`, `MemoryAdapter` ou un adaptateur Capacitor.

## Définir et lancer des migrations {#defining-and-running-migrations}

### Migration simple {#basic-migration}

```typescript
import { MigrationManager, LocalStorageAdapter } from 'strata-storage';
import type { Migration } from 'strata-storage';

const adapter = new LocalStorageAdapter();
await adapter.initialize();

const manager = new MigrationManager();

manager.register({
  version: 1,
  up: async (a) => {
    // Add a default theme if none exists
    const theme = await a.get('theme');
    if (!theme) {
      await a.set('theme', { value: 'light', created: Date.now(), updated: Date.now() });
    }
  },
});

manager.register({
  version: 2,
  up: async (a) => {
    // Rename 'username' to a structured 'user' record
    const username = await a.get<string>('username');
    if (username) {
      await a.set('user', {
        value: { name: username.value },
        created: Date.now(),
        updated: Date.now(),
      });
      await a.remove('username');
    }
  },
});

// Migrate up to version 2 (runs v1 then v2 as needed)
await manager.migrate(adapter, 2);
```

### Migration avec retour arrière {#migration-with-rollback}

Fournissez une fonction `down` pour pouvoir annuler la migration en allant vers une version cible plus basse :

```typescript
const migration: Migration = {
  version: 2,
  up: async (a) => {
    const username = await a.get<string>('username');
    if (username) {
      await a.set('user', {
        value: { name: username.value },
        created: Date.now(),
        updated: Date.now(),
      });
      await a.remove('username');
    }
  },
  down: async (a) => {
    const user = await a.get<{ name: string }>('user');
    if (user?.value?.name) {
      await a.set('username', {
        value: user.value.name,
        created: Date.now(),
        updated: Date.now(),
      });
      await a.remove('user');
    }
  },
};

manager.register(migration);

// Roll back to version 1 (runs v2's `down`)
await manager.migrate(adapter, 1);
```

## Exemples concrets {#real-world-examples}

### Migration d’un profil utilisateur {#user-profile-migration}

```typescript
import { MigrationManager, IndexedDBAdapter } from 'strata-storage';

const adapter = new IndexedDBAdapter();
await adapter.initialize();

const manager = new MigrationManager();

// Version 2: migrate flat username/email into a single user object
manager.register({
  version: 2,
  up: async (a) => {
    const username = await a.get<string>('username');
    const email = await a.get<string>('email');

    if (username || email) {
      await a.set('user', {
        value: {
          username: username?.value ?? '',
          email: email?.value ?? '',
          createdAt: Date.now(),
        },
        created: Date.now(),
        updated: Date.now(),
      });

      await a.remove('username');
      await a.remove('email');
    }
  },
  down: async (a) => {
    const user = await a.get<{ username: string; email: string }>('user');
    if (user) {
      const now = Date.now();
      await a.set('username', { value: user.value.username, created: now, updated: now });
      await a.set('email', { value: user.value.email, created: now, updated: now });
      await a.remove('user');
    }
  },
});

// Version 3: add user preferences
manager.register({
  version: 3,
  up: async (a) => {
    const user = await a.get<Record<string, unknown>>('user');
    if (user && !user.value.preferences) {
      await a.set('user', {
        value: {
          ...user.value,
          preferences: { theme: 'light', language: 'en', notifications: true },
        },
        created: user.created,
        updated: Date.now(),
      });
    }
  },
  down: async (a) => {
    const user = await a.get<Record<string, unknown>>('user');
    if (user?.value?.preferences) {
      const { preferences, ...rest } = user.value as Record<string, unknown>;
      await a.set('user', { value: rest, created: user.created, updated: Date.now() });
    }
  },
});

await manager.migrate(adapter, 3);
```

### Migration de la structure des réglages {#settings-structure-migration}

```typescript
// Migrate from flat settings to a nested structure
manager.register({
  version: 2,
  up: async (a) => {
    const theme = await a.get<string>('setting_theme');
    const lang = await a.get<string>('setting_language');
    const notifications = await a.get<boolean>('setting_notifications');

    await a.set('settings', {
      value: {
        appearance: { theme: theme?.value ?? 'light' },
        locale: { language: lang?.value ?? 'en' },
        notifications: { enabled: notifications?.value ?? true },
      },
      created: Date.now(),
      updated: Date.now(),
    });

    await a.remove('setting_theme');
    await a.remove('setting_language');
    await a.remove('setting_notifications');
  },
  down: async (a) => {
    const settings = await a.get<{
      appearance?: { theme?: string };
      locale?: { language?: string };
      notifications?: { enabled?: boolean };
    }>('settings');

    if (settings) {
      const now = Date.now();
      await a.set('setting_theme', { value: settings.value.appearance?.theme, created: now, updated: now });
      await a.set('setting_language', { value: settings.value.locale?.language, created: now, updated: now });
      await a.set('setting_notifications', { value: settings.value.notifications?.enabled, created: now, updated: now });
      await a.remove('settings');
    }
  },
});
```

### Migration d’un type de données {#data-type-migration}

```typescript
// Convert date strings to timestamps across all task records
manager.register({
  version: 2,
  up: async (a) => {
    const keys = await a.keys();

    for (const key of keys) {
      if (!key.startsWith('task:')) continue;

      const record = await a.get<{ dueDate?: unknown; createdAt?: unknown }>(key);
      if (!record) continue;

      const task = { ...record.value };
      let changed = false;

      if (typeof task.dueDate === 'string') {
        task.dueDate = new Date(task.dueDate).getTime();
        changed = true;
      }
      if (typeof task.createdAt === 'string') {
        task.createdAt = new Date(task.createdAt).getTime();
        changed = true;
      }

      if (changed) {
        await a.set(key, { value: task, created: record.created, updated: Date.now() });
      }
    }
  },
});
```

### Migration d’un espace de noms {#namespace-migration}

```typescript
// Add namespacing to keys
manager.register({
  version: 2,
  up: async (a) => {
    const keyMapping: Record<string, string> = {
      theme: 'app:theme',
      language: 'app:language',
      token: 'auth:token',
      user: 'auth:user',
    };

    for (const [oldKey, newKey] of Object.entries(keyMapping)) {
      const record = await a.get(oldKey);
      if (record !== null) {
        await a.set(newKey, record);
        await a.remove(oldKey);
      }
    }
  },
  down: async (a) => {
    const keyMapping: Record<string, string> = {
      'app:theme': 'theme',
      'app:language': 'language',
      'auth:token': 'token',
      'auth:user': 'user',
    };

    for (const [newKey, oldKey] of Object.entries(keyMapping)) {
      const record = await a.get(newKey);
      if (record !== null) {
        await a.set(oldKey, record);
        await a.remove(newKey);
      }
    }
  },
});
```

## Bonnes pratiques {#best-practices}

1. **Des versions qui se suivent** : commencez à 1, ajoutez 1 à chaque fois.
2. **L’adaptateur d’abord** : appelez `await adapter.initialize()` avant `migrate()`.
3. **Prévoir le retour arrière** : écrivez `down` chaque fois qu’une migration est réversible.
4. **Garder l’enveloppe** : `get()` renvoie `{ value, created, updated }` et `set()` attend la même forme ; remettez votre valeur transformée dans son enveloppe.
5. **Sauvegarder les données** : prenez un instantané des données critiques avant de lancer des migrations (voir `snapshot()`/`restore()` dans les fonctionnalités de récupération).
6. **De petites migrations** : un seul changement ciblé par version est plus facile à tester et à annuler.
7. **Les migrations sont expérimentales** : testez-les à fond sur de vraies données d’adaptateur avant de vous y fier en production.

## Voir aussi {#see-also}

- [API de requêtes](./query.md)
- [API de chiffrement](./encryption.md)
- [API du TTL](./ttl.md)
- [Guide des migrations](../../guides/features/migrations.md)
- [Exemples de migration](../../examples/migrations.md)
