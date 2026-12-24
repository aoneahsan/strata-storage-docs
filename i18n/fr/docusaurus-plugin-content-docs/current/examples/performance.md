---
title: "Mesurer le travail de stockage"
topics: [examples, performance]
description: "Mesurez les lectures, écritures et requêtes locales de Strata Storage dans votre application, par adaptateur et appareil, pas d’après le test d’un autre."
---

# Mesurer le travail de stockage

La vitesse du stockage dépend de l’adaptateur, du navigateur ou de l’appareil, de la taille des valeurs et du reste de votre application. Mesurez l’aller-retour que vous utilisez vraiment. L’API Strata n’a pas de méthode `setMany()` ni de configuration `indexedDB.indexes`.

- [Mesurer un échantillon limité](#measure)
- [Choisir la voie de stockage](#path)
- [Le coût des requêtes](#query)

<a id="measure"></a>
## ⏱️ Mesurer un échantillon limité {#measure}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const samples = Array.from({ length: 20 }, (_, index) => ({
  id: index,
  title: `Draft ${index}`,
}));

const started = performance.now();
for (const item of samples) {
  await storage.set(`draft:${item.id}`, item, { storage: 'indexedDB' });
}
const writeMilliseconds = performance.now() - started;

const readStarted = performance.now();
const first = await storage.get<{ id: number; title: string }>(
  'draft:0', { storage: 'indexedDB' },
);
const readMilliseconds = performance.now() - readStarted;
```

Lancez ce code dans chaque navigateur cible avec des valeurs représentatives. `writeMilliseconds` et `readMilliseconds` sont les mesures de cet essai, pas une promesse de vitesse pour tout le paquet. Supprimez les clés de l’échantillon quand la mesure est finie.

<a id="path"></a>
## 🗂️ Choisir la voie de stockage {#path}

`memory` perd ses valeurs au rechargement. `localStorage` écrit de façon synchrone dans le navigateur. `indexedDB` est un stockage asynchrone du navigateur. Indiquez l’adaptateur explicitement quand la persistance de vos données compte :

```typescript
await storage.set('preview', { open: true }, { storage: 'memory' });
await storage.set('draft', { title: 'Working copy' }, {
  storage: 'indexedDB',
});
```

La compression est facultative. Elle ne travaille que si l’instance est configurée pour cela, et peut garder une valeur non compressée si le résultat n’est pas plus petit :

```typescript
const compressedStorage = defineStorage({
  compression: { enabled: true, threshold: 1024 },
});
const articleText = 'A representative paragraph. '.repeat(100);
await compressedStorage.set('article', articleText, {
  storage: 'indexedDB',
  compress: true,
});
```

Remplacez l’exemple `articleText` par la valeur de votre application. Comparez une écriture et une lecture représentatives avec et sans compression avant de l’activer pour un usage donné.

<a id="query"></a>
## 🔎 Le coût des requêtes {#query}

`storage.query()` parcourt les clés de l’adaptateur choisi et décode chaque valeur avant de la comparer. Strata n’expose ni index IndexedDB ni index SQL dans son API clé/valeur. Utilisez une requête côté serveur pour des données volumineuses ou partagées ; gardez les requêtes locales limitées et mesurez-les sur l’appareil cible.
