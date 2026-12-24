---
description: "La récupération facultative de Strata Storage pour des données à ne pas perdre en silence : sommes de contrôle, écritures durables, miroir et sauvegardes."
---

# Récupération et intégrité

## Vue d’ensemble {#overview}

Strata Storage inclut des fonctionnalités de récupération facultatives, pour les données que vous ne pouvez pas perdre en silence : sommes de contrôle, écritures durables, copie miroir avec réparation à la lecture et instantanés vérifiés. Ajouté dans `2.5.0`. **Tout est désactivé par défaut** : chaque fonctionnalité a un coût, donc n’activez que ce qu’un jeu de données demande.

## Fonctionnalités {#features}

- **Sommes de contrôle** : détectent une corruption accidentelle à la lecture avec une somme FNV-1a rapide.
- **Écritures durables** : relisent chaque écriture et recommencent jusqu’à ce qu’elle soit confirmée.
- **Copie miroir** : copie les écritures vers des adaptateurs de sauvegarde et s’en sert pour réparer (à la lecture) en cas de corruption ou de valeur absente du stockage principal.
- **Instantanés et sauvegarde automatique** : produisent des sauvegardes portables, vérifiées par somme de contrôle, et les planifient.

## Sommes de contrôle d’intégrité {#integrity-checksums}

Activez-les avec `integrity: true` sur l’instance, ou par appel avec `{ verify: true }`. Strata calcule une somme de contrôle FNV-1a sur chaque valeur stockée et la vérifie à chaque lecture.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ integrity: true });

await storage.set('config', settings);     // checksum stored alongside the value
const config = await storage.get('config'); // verified on read
```

Quand une lecture échoue à la vérification, Strata réagit dans cet ordre :

1. Si `mirror` est configuré, il tente une réparation depuis un miroir (voir plus bas).
2. Sinon, si `{ ignoreCorruption: true }` a été passé, il renvoie `null`.
3. Sinon, il lève une `IntegrityError` typée.

```typescript
import { IntegrityError } from 'strata-storage';

try {
  const value = await storage.get('config');
} catch (error) {
  if (error instanceof IntegrityError) {
    // The stored value did not match its checksum.
  }
}

// Or degrade gracefully:
const value = await storage.get('config', { ignoreCorruption: true }); // null if corrupted
```

> **À savoir :** ces sommes de contrôle sont en **FNV-1a, qui n’est pas cryptographique**. Elles détectent à peu de frais une corruption *accidentelle* : écritures tronquées, bits inversés, stockage partiel. Elles ne résistent **pas** à une modification volontaire : un attaquant qui peut changer la valeur peut recalculer la somme. Pour résister aux altérations, utilisez le [chiffrement](../../guides/features/encryption.md).

### Fonctions de somme de contrôle autonomes {#standalone-checksum-helpers}

Les fonctions de somme de contrôle sont exportées pour un usage direct :

```typescript
import { computeChecksum, verifyChecksum } from 'strata-storage';

const sum = computeChecksum({ a: 1 });          // 8-char hex string
const ok = verifyChecksum({ a: 1 }, sum);        // true
verifyChecksum({ a: 1 }, undefined);             // true — nothing to verify
```

`verifyChecksum` renvoie `true` quand aucune somme n’est fournie : vous pouvez donc l’appeler sans condition.

## Écritures durables {#durable-writes}

Activez-les avec `durableWrites: true` sur l’instance, ou par appel avec `{ durable: true }`. Après l’écriture, Strata relit la valeur et compare les sommes de contrôle, en recommençant si elles diffèrent. S’il ne peut pas confirmer l’écriture après quelques essais, il lève une `StorageError`.

```typescript
const storage = defineStorage({ durableWrites: true });
await storage.set('order', order); // confirmed written, or throws StorageError
```

Cela ajoute une lecture par écriture. Réservez-le aux écritures qui ne doivent pas être perdues, pas aux chemins très fréquents.

## Copie miroir (réparation à la lecture) {#mirroring-read-repair}

`mirror: [storageType, ...]` copie chaque écriture et chaque suppression vers les types de stockage de sauvegarde listés. Si une valeur manque dans le stockage principal ou si le contrôle d’intégrité détecte une corruption, Strata récupère la valeur du premier miroir encore valide et répare le stockage principal sur place.

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  integrity: true,        // needed for corruption detection
  mirror: ['indexedDB'],  // localStorage is primary; indexedDB is the backup
});

await storage.set('profile', profile); // written to localStorage AND indexedDB
const profile = await storage.get('profile'); // repaired from indexedDB if localStorage is corrupt
```

Les adaptateurs miroirs doivent être enregistrés sur l’instance (les adaptateurs web par défaut couvrent `localStorage` et `indexedDB`). Les échecs d’un miroir sont journalisés mais ne bloquent jamais l’opération principale.

## Instantanés et sauvegarde automatique {#snapshots--auto-backup}

### snapshot() / restore() {#snapshot--restore}

`snapshot()` exporte toutes les données (métadonnées comprises) dans une chaîne portable qui contient un manifeste avec une somme de contrôle. `restore()` valide cette somme et lève `IntegrityError` si la sauvegarde est corrompue. Une chaîne brute d’`export()` (sans manifeste) est aussi acceptée par `restore()`.

```typescript
const backup = await storage.snapshot();   // store/download this string
await storage.restore(backup);             // validates checksum, then restores
```

Les données d’un instantané sont restaurées avec leur enveloppe complète : le TTL, les étiquettes, les indicateurs de chiffrement et les sommes de contrôle survivent donc à la restauration (contrairement à `import()`, qui remet les valeurs dans une enveloppe par `set()`).

### Sauvegarde automatique planifiée {#scheduled-auto-backup}

`autoBackup` planifie des instantanés périodiques vers un adaptateur durable :

```typescript
const storage = defineStorage({
  autoBackup: {
    interval: 5 * 60_000,   // every 5 minutes
    storage: 'indexedDB',   // where to write the snapshot
    key: '__strata_backup__', // optional, this is the default
  },
});
```

Le minuteur s’arrête automatiquement quand vous appelez `storage.close()`.

## Référence de configuration {#configuration-reference}

| Champ de configuration | Option par appel | Par défaut | Effet |
|--------------|-----------------|---------|--------|
| `integrity: boolean` | `verify: boolean` | désactivé | Calcule et vérifie une somme de contrôle FNV-1a par valeur. |
| `durableWrites: boolean` | `durable: boolean` | désactivé | Relit et vérifie chaque écriture, et recommence si elle diffère. |
| `mirror: StorageType[]` | — | aucun | Copie les écritures et suppressions vers les sauvegardes ; répare à la lecture en cas de corruption ou d’absence. |
| `autoBackup: { interval, storage, key? }` | — | aucun | Un `snapshot()` périodique vers un adaptateur durable. |
| — | `ignoreCorruption: boolean` | désactivé | Si le contrôle d’intégrité échoue (après la réparation par miroir), renvoie `null` au lieu de lever une erreur. |

## Coût et compromis {#cost--trade-offs}

- L’intégrité ajoute un petit calcul par valeur, à la lecture et à l’écriture.
- Les écritures durables ajoutent une lecture par écriture.
- La copie miroir multiplie le coût d’écriture par le nombre de miroirs.
- La sauvegarde automatique sérialise toutes les données à chaque intervalle ; choisissez un intervalle et un adaptateur durable adaptés à la taille de vos données.

Activez-les par jeu de données, pas globalement, sauf si tout le stockage est critique.

## Voir aussi {#see-also}

- [API de la classe Strata](../core/strata.md) : `snapshot()`, `restore()`, configuration de la récupération
- [Classes d’erreur](../core/errors.md) : `IntegrityError`, `StorageError`
- [Chiffrement](../../guides/features/encryption.md) : pour résister aux altérations (les sommes de contrôle ne sont pas cryptographiques)
