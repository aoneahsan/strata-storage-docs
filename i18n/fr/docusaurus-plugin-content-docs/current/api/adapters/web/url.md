---
title: "Adaptateur URL pour un état d’interface partageable"
sidebar_label: "Adaptateur URL"
description: "Gardez un état d’interface partageable dans l’URL avec l’adaptateur url de Strata Storage : mode requête ou fragment, réaction à la navigation et options."
---
# Adaptateur URL

Garde un état dans l’URL de la page : un état d’interface que l’on peut partager, mettre en favori et retrouver après un rechargement.

## Vue d’ensemble {#overview}

L’adaptateur URL (`URLAdapter`, type de stockage `'url'`) stocke chaque clé comme paramètre d’URL, soit dans la requête (`?strata.tab=pending`), soit dans le fragment (`#strata.tab=pending`). Il est fait pour un petit état d’interface sérialisable qui doit survivre à un rechargement et suivre la navigation : onglet actif, filtres, pagination, élément choisi. Ajouté dans `2.5.0`.

L’accès à l’URL est synchrone par nature : cet adaptateur fonctionne donc avec l’[API synchrone](../../core/strata.md#synchronous-api). Il écoute aussi `popstate` (mode requête) ou `hashchange` (mode fragment) : la navigation avant/arrière et les modifications manuelles de l’URL préviennent les abonnés comme des changements `'remote'`.

### Capacités {#capabilities}

| Fonctionnalité | Prise en charge |
|---------|---------|
| Persistance | ❌ Non (ne vit que le temps de l’URL) |
| Synchrone | ✅ Oui |
| Observable | ✅ Oui (`popstate` / `hashchange`) |
| Recherche | ✅ Oui (par parcours des clés) |
| Itérable | ✅ Oui |
| Capacité | Budget pratique d’environ 2 Ko par URL |
| Entre onglets | ❌ Non |
| Chiffré | ❌ Non |
| Transactions | ❌ Non |

## Utilisation {#usage}

L’adaptateur URL ne fait pas partie du jeu web par défaut : enregistrez-le explicitement :

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

const storage = defineStorage();
storage.registerAdapter(new URLAdapter());

// Write (no await needed — URL access is synchronous)
storage.setSync('tab', 'pending', { storage: 'url' });
storage.setSync('page', 3, { storage: 'url' });

// Read it back, e.g. on reload
const tab = storage.getSync<string>('tab', { storage: 'url' });

// The async API works too and delegates to the synchronous core
await storage.set('q', 'invoices', { storage: 'url' });
```

## Configuration {#configuration}

Configurez l’adaptateur directement avant de l’enregistrer. `StrataConfig.adapters` n’a pas de champ `url`.

```typescript
import { URLAdapter } from 'strata-storage';

const storage = defineStorage();
const url = new URLAdapter();
url.configure({ mode: 'hash', history: 'push' });
storage.registerAdapter(url);
```

### Options de configuration {#configuration-options}

| Option | Type | Par défaut | Signification |
|--------|------|---------|---------|
| `mode` | `'query'` \| `'hash'` | `'query'` | Stocker les paramètres dans la requête ou dans le fragment. |
| `prefix` | `string` | `'strata.'` | Préfixe de chaque nom de paramètre, pour éviter les conflits avec vos propres paramètres. |
| `history` | `'push'` \| `'replace'` | `'replace'` | Ajouter une entrée à l’historique du navigateur à chaque écriture, ou remplacer l’entrée actuelle. |
| `maxLength` | `number` | `2000` | Seuil d’avertissement (en caractères) pour la longueur totale de l’URL. |

## Fonctionnalités {#features}

### Réagir à la navigation {#reacting-to-navigation}

L’adaptateur émet des événements quand l’URL change en dehors de votre code : navigation avant/arrière, ou utilisateur qui modifie la barre d’adresse. Abonnez-vous pour y réagir :

```typescript
storage.subscribe((change) => {
  if (change.key === 'tab') applyTab(change.newValue);
}, { storage: 'url' });
```

### Mode requête ou mode fragment {#query-vs-hash-mode}

Le mode requête (`?strata.tab=...`) est envoyé au serveur à chaque navigation et convient à un état que le SSR doit lire. Le mode fragment (`#strata.tab=...`) garde l’état entièrement côté client : le fragment n’est jamais envoyé au serveur.

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

// Choose one mode for an instance. Query is the default.
const queryStorage = defineStorage();
queryStorage.registerAdapter(new URLAdapter());

// For fragment state, configure a separate adapter before registration.
const hashStorage = defineStorage();
const hashAdapter = new URLAdapter();
hashAdapter.configure({ mode: 'hash' });
hashStorage.registerAdapter(hashAdapter);
```

## Cas d’usage {#use-cases}

### 1. Filtres de liste partageables {#1-shareable-list-filters}

```typescript
function applyFilter(status: string, page: number) {
  storage.setSync('status', status, { storage: 'url' });
  storage.setSync('page', page, { storage: 'url' });
}

// On load, restore the filters from the URL so a shared link reproduces the view
const status = storage.getSync<string>('status', { storage: 'url' }) ?? 'all';
const page = storage.getSync<number>('page', { storage: 'url' }) ?? 1;
```

### 2. Un onglet actif qui survit au rechargement {#2-active-tab-that-survives-reload}

```typescript
function selectTab(tab: string) {
  storage.setSync('tab', tab, { storage: 'url' });
}

window.addEventListener('load', () => {
  selectTab(storage.getSync<string>('tab', { storage: 'url' }) ?? 'overview');
});
```

## Limites {#limitations}

Dit franchement, pour que vous choisissiez le bon stockage :

- **Limites de longueur.** Les URL ont des limites pratiques (environ 2000 caractères dans certains navigateurs et serveurs). Cet adaptateur est fait pour un petit état simple et sérialisable, pas pour des données en volume. Les écritures au-delà de `maxLength` ont quand même lieu, mais un avertissement de débogage suggère un autre stockage.
- **Visibilité côté serveur.** En mode `'query'`, les données sont envoyées au serveur à chaque navigation et apparaissent dans les journaux du serveur, des proxys et des référents. Utilisez le mode `'hash'` pour un état réservé au client. Ne stockez jamais de secrets dans l’URL, quel que soit le mode.
- **Navigateur seulement.** En dehors d’un navigateur (SSR/Node), `isAvailable()` renvoie `false` et l’adaptateur est ignoré.
- **Pas durable.** L’état ne vit que le temps de l’URL. Ce n’est pas un stockage persistant ; associez-le à `localStorage`/IndexedDB si la valeur doit durer plus longtemps que l’URL.
- **Ni chiffrement ni compression.** Comme pour tous les stockages, encrypt/compress demandent le chemin asynchrone ; pour l’adaptateur URL, stocker des valeurs grosses ou sensibles est de toute façon déconseillé.

## Voir aussi {#see-also}

- [Vue d’ensemble des adaptateurs](../README.md)
- [API synchrone](../../core/strata.md#synchronous-api) : lire et écrire l’URL sans `await`
- [Adaptateur LocalStorage](./localstorage.md) : stockage durable, côté client seulement
- [Adaptateur Cookie](./cookies.md) : petit stockage lisible par le serveur
