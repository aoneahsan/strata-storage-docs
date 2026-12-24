---
description: "L’adaptateur filesystem de Strata Storage garde les valeurs dans des fichiers natifs sur iOS et Android avec Capacitor : mise en place, capacités, méthodes."
---

# Adaptateur Filesystem

Stockage natif dans le système de fichiers pour iOS et Android, avec Capacitor.

> **v2.6.0 :** `FilesystemAdapter` a maintenant une vraie implémentation native sur iOS et Android. `isAvailable()` renvoie `true` sur les deux plateformes. Les versions antérieures n’avaient pas d’implémentation native et l’adaptateur était de fait indisponible sur l’appareil.
>
> **Vérification sur appareil en attente :** le code natif est complet et relu. La validation sur simulateur et sur appareil réel est suivie dans [`docs/guides/platforms/device-verification.md`](../../../guides/platforms/device-verification.md).

## Vue d’ensemble {#overview}

Chaque clé est stockée dans un seul fichier JSON, dans un sous-dossier dédié de la zone de stockage isolée de l’application :

- **iOS :** `<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- **Android :** `<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

Le fichier contient l’enveloppe `StorageValue` complète sérialisée en JSON : le TTL, les étiquettes et les métadonnées sont donc conservés entre l’écriture et la lecture. L’écriture passe par une étape de préparation atomique : la valeur est écrite dans un fichier temporaire du sous-dossier réservé `strata_storage/.strata-staging/`, puis renommée à sa place. Cela vise à éviter qu’une écriture partielle remplace une valeur stockée ; le cas d’un arrêt brutal demande encore la vérification sur appareil indiquée ci-dessus.

Sur le web (hors Capacitor), `isAvailable()` renvoie `false` et tous les appels passent par la solution de repli en mémoire.

### Capacités {#capabilities}

| Fonctionnalité | Prise en charge |
|---------|---------|
| Persistance | ✅ Oui (système de fichiers isolé de l’application) |
| Synchrone | ❌ Non (E/S asynchrones) |
| Observable | ✅ Oui |
| Recherche | ✅ Limitée (parcours par préfixe de clé) |
| Itérable (`keys()`) | ✅ Oui |
| Capacité | Limitée par l’espace de stockage de l’application sur l’appareil |
| Performance | Vitesse des E/S fichier (variable ; plus lente que SQLite pour beaucoup de petites clés) |
| Prise en charge du TTL | ✅ Oui (stocké dans l’enveloppe de la valeur) |
| Opérations par lot | ✅ Oui |
| Transactions | ❌ Non |
| `size(true)` | ✅ Oui (v2.6.0+) |

## Utilisation {#usage}

```typescript
import { defineStorage } from 'strata-storage';
import { FilesystemAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['filesystem'],
});
storage.registerAdapter(new FilesystemAdapter());
await storage.refreshAdapters();

// Write a value
await storage.set('report_q1', { lines: 42, status: 'final' }, {
  storage: 'filesystem',
});

// Read it back
const report = await storage.get<{ lines: number; status: string }>('report_q1', {
  storage: 'filesystem',
});
console.log(report?.lines);  // 42
```

## Référence de l’API {#api-reference}

Toutes les méthodes suivent le contrat standard de `BaseAdapter`. Les comportements propres à cet adaptateur sont notés ci-dessous.

### `isAvailable(): Promise<boolean>` {#isavailable-promiseboolean}

Renvoie `true` dans une application Capacitor sur iOS ou Android. Renvoie `false` dans un navigateur.

```typescript
const fsAdapter = new FilesystemAdapter();
const available = await fsAdapter.isAvailable();
// true on device, false in browser
```

### `get<T>(key: string): Promise<StorageValue<T> | null>` {#gettkey-string-promisestoragevaluet--null}

Lit `strata_storage/<sanitised-key>.json` et désérialise l’enveloppe `StorageValue<T>` stockée. Renvoie `null` si le fichier n’existe pas. Renvoie `null` (l’entrée est traitée comme absente) si le contenu du fichier n’est pas du JSON valide : les anciens fichiers corrompus ne lèvent pas d’erreur.

### `set<T>(key: string, value: StorageValue<T>): Promise<void>` {#settkey-string-value-storagevaluet-promisevoid}

Sérialise `value` en JSON et l’écrit par un renommage atomique :

1. Écriture dans `strata_storage/.strata-staging/<sanitised-key>.tmp`
2. Renommage en `strata_storage/<sanitised-key>.json`

Aucun fichier partiel n’apparaît donc si le processus est interrompu.

### `remove(key: string): Promise<void>` {#removekey-string-promisevoid}

Supprime `strata_storage/<sanitised-key>.json`. Sans effet si le fichier n’existe pas.

### `clear(): Promise<void>` {#clear-promisevoid}

Supprime tous les fichiers `.json` de `strata_storage/`. Les fichiers du sous-dossier de préparation sont aussi supprimés. Le dossier lui-même reste.

### `keys(pattern?: string): Promise<string[]>` {#keyspattern-string-promisestring}

Liste `strata_storage/`, inverse le nettoyage du nom pour chaque fichier `.json` et renvoie les clés d’origine. Les fichiers temporaires de `.strata-staging/` ne figurent jamais dans cette liste : une clé dont le nom ressemble à un fichier temporaire (par exemple `"backup.tmp"`) est stockée sans risque et renvoyée par `keys()`.

Si `pattern` est fourni, le tableau renvoyé est filtré par préfixe ou par motif glob.

### `size(detailed?: boolean): Promise<StorageSize>` {#sizedetailed-boolean-promisestoragesize}

Additionne la taille en octets de tous les fichiers `.json` de `strata_storage/`.

```typescript
// Basic size
const basic = await fsAdapter.size();
// { total: 4096, count: 12 }

// Detailed breakdown (v2.6.0+)
const detail = await fsAdapter.size(true);
// {
//   total: 4096,
//   count: 12,
//   detailed: { keys: 240, values: 3600, metadata: 256 }
// }
```

`detailed.keys` est la somme en octets de toutes les clés, `detailed.values` celle des valeurs sérialisées, et `detailed.metadata` couvre les horodatages, les étiquettes et les champs de métadonnées.

## Configuration {#configuration}

`FilesystemAdapter` n’accepte pour l’instant aucune option de constructeur. Le nom du sous-dossier de stockage (`strata_storage`) et celui du dossier de préparation (`strata_storage/.strata-staging`) sont fixes.

```typescript
// No options — just instantiate
const fsAdapter = new FilesystemAdapter();
```

## Notes par plateforme {#platform-notes}

### iOS {#ios}

Les fichiers sont placés dans le `NSDocumentsDirectory` de l’application : ils font donc partie des sauvegardes iCloud par défaut. Si vous stockez des données volumineuses ou que l’on peut reconstruire (caches, données dérivées), excluez-les de la sauvegarde en définissant la valeur de ressource `NSURLIsExcludedFromBackupKey` sur le dossier ; l’adaptateur ne le fait pas automatiquement.

### Android {#android}

Les fichiers sont placés dans `Context.getFilesDir()`, la zone de stockage privée et interne de l’application. Aucune autorisation d’accès aux fichiers n’est nécessaire (ni `READ_EXTERNAL_STORAGE` ni `WRITE_EXTERNAL_STORAGE`).

L’adaptateur Filesystem stocke les valeurs en JSON lisible, sans chiffrement propre. Pour des données sensibles, utilisez l’[adaptateur Secure](./secure.md), qui chiffre chaque entrée avec une clé gardée dans Android Keystore.

## Cas d’usage {#use-cases}

### Conserver de gros documents {#persisting-large-documents}

L’adaptateur Filesystem convient surtout aux valeurs trop grosses pour Preferences (prévu pour de petites valeurs) ou qui correspondent naturellement à un fichier : réponses d’API mises en cache, brouillons des utilisateurs ou rapports exportés.

```typescript
async function cacheApiResponse(endpoint: string, data: unknown) {
  // Use a hash of the endpoint as the key to avoid filesystem-illegal chars
  const key = `cache_${btoa(endpoint).replace(/[^A-Za-z0-9]/g, '_')}`;

  await storage.set(key, data, {
    storage: 'filesystem',
    ttl: 3_600_000, // 1 hour
  });
}
```

### Stocker des documents hors ligne {#offline-document-store}

```typescript
class DocumentStore {
  async save(id: string, content: string) {
    await storage.set(`doc_${id}`, { content, savedAt: Date.now() }, {
      storage: 'filesystem',
    });
  }

  async list(): Promise<string[]> {
    const keys = await storage.keys(undefined, { storage: 'filesystem' });
    return keys.filter(k => k.startsWith('doc_')).map(k => k.slice(4));
  }
}
```

## Limites {#limitations}

- **Pas de sous-dossiers** : tous les fichiers sont au même niveau dans `strata_storage/`. Les barres obliques des noms de clé deviennent des tirets bas ; il n’y a pas d’arborescence par clé.
- **Pas de transactions** : contrairement à SQLite, des écritures simultanées sur la même clé peuvent se concurrencer. N’utilisez l’adaptateur que depuis un seul contexte d’exécution à la fois, ou ajoutez votre propre verrou.
- **Plus lent que SQLite pour beaucoup de petites clés** : chaque clé demande son propre aller-retour vers un fichier. Pour des lectures et écritures fréquentes de petites valeurs, préférez l’[adaptateur SQLite](./sqlite.md).
- **Indisponible dans le navigateur** : `isAvailable()` renvoie `false` en dehors d’un environnement Capacitor.

## Voir aussi {#see-also}

- [Vue d’ensemble des adaptateurs](../README.md)
- [Adaptateur SQLite](./sqlite.md) : un meilleur choix pour beaucoup de petites paires clé-valeur
- [Guide de plateforme : iOS](../../../guides/platforms/ios.md)
- [Guide de plateforme : Android](../../../guides/platforms/android.md)
- [Guide de vérification sur appareil](../../../guides/platforms/device-verification.md)
