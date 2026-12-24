---
sidebar_position: 3
title: "Démarrage rapide : écrire et lire une valeur"
sidebar_label: "Démarrage rapide"
description: "Installez Strata Storage, puis écrivez, lisez et supprimez votre première valeur avec les adaptateurs web fournis, et configurez une instance."
---

# Démarrage rapide

Votre premier `set()` a besoin d’un adaptateur disponible. L’instance `storage` de `strata-storage/default` enregistre les adaptateurs web standards et s’initialise à la première utilisation. Vous n’avez ni à la construire ni à l’initialiser.

<a id="install"></a>
## 📦 Installer {#install}

```bash
yarn add strata-storage
```

Le paquet est uniquement en ESM et demande [Node 24.13 ou plus récent](https://github.com/aoneahsan/strata-storage/blob/main/package.json) dans votre outillage. Il n’a pas de dépendance d’exécution. Les intégrations React, Vue, Angular, Firebase et Capacitor sont des imports facultatifs par sous-chemin, avec leurs propres dépendances peer.

<a id="write-and-read-a-value"></a>
## 🛠️ Écrire et lire une valeur {#write-and-read-a-value}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');

console.log(draft?.title); // First pass

await storage.remove('draft');
console.log(await storage.has('draft')); // false
```

L’ordre de préférence par défaut est `localStorage`, `indexedDB`, `sessionStorage`, puis `memory`. L’instance enregistre aussi `cookies` et `cache` ; `keys()`, `clear()` et `size()` sans option storage couvrent tous les adaptateurs enregistrés. `subscribe()` écoute les adaptateurs enregistrés qui savent émettre des changements. L’adaptateur URL est exporté mais doit être enregistré explicitement. Voir le [choix du stockage](/configuration#storage-selection) avant d’appeler un `clear()` large.

`get<T>()` renvoie `T | null` quand vous indiquez `T` ; sans cela, le résultat est `unknown | null`. Le paramètre de type décrit vos données à TypeScript. Il ne valide pas les données stockées à l’exécution.

<a id="configure-one-instance-for-your-app"></a>
## ⚙️ Configurer une instance pour votre application {#configure-one-instance-for-your-app}

Utilisez `defineStorage()` quand il vous faut un autre ordre d’adaptateurs ou d’autres fonctionnalités. Elle enregistre les adaptateurs web standards et s’initialise à la première utilisation, comme `storage`.

```typescript
import { defineStorage } from 'strata-storage';

export const appStorage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await appStorage.set('theme', 'dark');
const theme = await appStorage.get<string>('theme');
```

`defaultStorages` fixe l’ordre de préférence ; il ne limite **pas** les adaptateurs enregistrés. Pour en exclure un, utilisez `adapters: { <name>: false }` dans la configuration. La page [Configuration](/configuration) explique les options des adaptateurs et le préfixe de clé `strata:` utilisé par `localStorage` et `sessionStorage` depuis 3.0.

<a id="choose-a-framework-or-native-guide"></a>
## 📱 Choisir un guide de framework ou natif {#choose-a-framework-or-native-guide}

L’API principale fonctionne sans provider. Pour un framework, créez une instance avec `defineStorage()` et liez-la :

- [React](/examples/frameworks/react) : liez les hooks avec `createStrataHooks()`.
- [Vue](/examples/frameworks/vue) : liez les composables avec `createStrataComposables()`.
- [Angular](/examples/frameworks/angular) : fournissez une instance avec `provideStrata()`.

Sur iOS et Android, enregistrez les adaptateurs Capacitor, lancez `yarn cap sync`, et vérifiez lectures et écritures sur un appareil. Un test dans le navigateur ne fait pas travailler le Keychain, le chiffrement d’Android Keystore, SQLite ni le système de fichiers natif. Suivez le [guide de vérification sur appareil](/guides/platforms/device-verification).

<a id="explore-feature-guides-and-limits"></a>
## 🎛️ Découvrir les fonctionnalités et leurs limites {#explore-feature-guides-and-limits}

- Le [chiffrement](/guides/features/encryption) et la [compression](/guides/features/compression) s’activent à la demande et utilisent l’API asynchrone.
- L’[expiration](/api/features/ttl) prend en charge un TTL absolu ou glissant.
- Les [requêtes](/guides/features/queries) filtrent les valeurs stockées ; Strata Storage reste un stockage clé-valeur côté client, pas une base de données à plusieurs utilisateurs.
- La [migration du préfixe de clé](/configuration#key-prefix) déplace à la lecture, et non en un seul balayage, les clés 2.x concernées de `localStorage` et `sessionStorage`.
- Si une application navigateur n’a besoin que de `localStorage`, utilisez-le directement.

<a id="api-reference"></a>
## ➡️ Référence de l’API {#api-reference}

Ouvrez la [référence de l’API](/api/core/strata) pour les contrats des méthodes et des options, ou essayez les [exemples d’utilisation de base](/examples/basic-usage) pour un autre aller-retour.
