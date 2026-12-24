---
description: "Des exemples de compression avec Strata Storage : activer le codec LZ fourni, compresser au-delà d’un seuil ou à chaque appel, et voir le gain obtenu."
---

# Exemples de compression

Le codec LZ fourni avec Strata travaille quand l’instance a `compression.enabled: true`. L’option `compress: true` sur une instance non configurée n’initialise pas le compresseur.

## Compression simple {#basic-compression}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ compression: { enabled: true } });
await storage.set('large-dataset', largeData, { compress: true });
const restored = await storage.get('large-dataset');
```

La compression et la décompression utilisent l’API asynchrone.

## Compression automatique {#automatic-compression}

```typescript
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024,
    algorithm: 'lz',
  },
});

await storage.set('user-list', largeUserArray);
await storage.set('small-config', { theme: 'dark' });
```

Le seuil configuré décide si les données sont assez grandes pour être compressées. La compression ne réduit pas forcément la taille de chaque valeur.

## Compression sélective {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

await storage.set('api-response', jsonData, { compress: true });
await storage.set('small-config', { theme: 'dark' }, { compress: false });
```

Pour combiner compression et chiffrement, activez les deux fonctionnalités sur l’instance et fournissez un mot de passe de chiffrement. Strata compresse avant de chiffrer :

```typescript
const storage = defineStorage({
  compression: { enabled: true },
  encryption: { enabled: true },
});

await storage.set('private-draft', draft, {
  compress: true,
  encrypt: true,
  encryptionPassword: password,
});
```

## Statistiques de compression {#compression-stats}

`CompressionManager.compress()` renvoie le résultat de la compression pour la valeur que vous lui passez ; elle ne donne pas le total d’octets économisés dans toute la base. Mesurez une entrée représentative et le contenu réellement stocké si votre application a besoin d’une comparaison de taille.

## Compression conditionnelle {#conditional-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });
const shouldCompress = JSON.stringify(value).length >= 1024;
await storage.set('result', value, { compress: shouldCompress });
```

## Compression en masse {#bulk-compression}

Réécrire toutes les clés existantes change leur représentation stockée et leurs métadonnées d’expiration. Ne migrez qu’un ensemble de clés connu et limité, après avoir testé un aller-retour lecture-écriture-lecture et vos éventuelles exigences de TTL.

## Voir aussi {#see-also}

- [Guide de la compression](../guides/features/compression.md)
- [Configuration](./configuration.md)
