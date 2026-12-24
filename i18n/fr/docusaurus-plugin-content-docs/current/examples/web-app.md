---
description: "Strata Storage dans des applications web : application monopage, PWA, hors ligne d’abord, site multipage, boutique et tableau de bord ; serveur maître."
---

# Exemples pour une application web

Ces exemples utilisent Strata Storage pour un état clé-valeur côté client. L’authentification, les paiements et les données partagées restent au serveur.

## Application monopage (SPA) {#single-page-application-spa}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-web-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft:123', { title: 'First pass' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

Gardez les décisions d’accès sur le serveur. Une valeur stockée localement ne prouve pas que l’utilisateur est connecté.

## Progressive Web App (PWA) {#progressive-web-app-pwa}

L’adaptateur Cache actuel de Strata demande le `window` du navigateur : il n’est donc pas disponible dans un service worker. Utilisez directement l’API Cache du navigateur dans le worker pour mettre en cache requêtes et réponses, et Strata dans la page pour les données de l’application.

```typescript
// In the page, not the service worker:
const storage = defineStorage({ namespace: 'pwa-drafts' });
await storage.set('draft', draft, { storage: 'indexedDB' });
```

## Application conçue d’abord pour le hors-ligne {#offline-first-app}

```typescript
async function loadDraft(id: string) {
  const cached = await storage.get(`draft:${id}`, {
    storage: 'indexedDB',
  });
  if (!navigator.onLine) return cached;

  const response = await fetch(`/api/drafts/${encodeURIComponent(id)}`);
  if (!response.ok) return cached;
  const current = await response.json();
  await storage.set(`draft:${id}`, current, { storage: 'indexedDB' });
  return current;
}
```

Ceci est une lecture en cache. Les écritures hors ligne demandent une file gérée par l’application, des identifiants d’opération stables et l’idempotence du serveur ; mettre un brouillon en cache ne le synchronise pas plus tard à lui seul.

## Application multipage {#multi-page-application}

```typescript
const storage = defineStorage({ namespace: 'site-preferences' });
await storage.set('theme', 'dark', { storage: 'localStorage' });
```

Les pages de la même origine peuvent lire la préférence avec le même espace de noms. Le préfixe physique `strata:` s’applique par défaut aux zones de stockage web partagées.

## Exemple de boutique en ligne {#e-commerce-example}

Un brouillon de panier peut vivre localement jusqu’à la connexion ou au paiement :

```typescript
const storage = defineStorage({ namespace: 'cart-draft' });
await storage.set('items', cartItems, { storage: 'localStorage' });
```

Le serveur doit recalculer le prix, le stock, les remises et l’état du paiement. Ne prenez jamais un total local comme montant à débiter.

## Tableau de bord {#dashboard-application}

```typescript
const storage = defineStorage({
  namespace: 'dashboard-ui',
  sync: { enabled: true, storages: ['localStorage'] },
});

await storage.set('layout', layout, { storage: 'localStorage' });
```

`sync` est une configuration d’instance, pas une option d’un appel `set()`. Le serveur reste la source de vérité pour les données du tableau de bord partagées entre utilisateurs.

## Optimiser la performance {#performance-optimization}

Utilisez Strata pour des données, pas pour du JavaScript exécutable. Chargez les modules par la voie d’import normale du navigateur et ne mettez en cache que des résultats sérialisables, quand c’est utile :

```typescript
const module = await import('./report-view.js');
const result = module.calculate(reportInput);
await storage.set('report-summary', result, {
  storage: 'indexedDB',
  ttl: 300_000,
});
```

## Voir aussi {#see-also}

- [Exemple Capacitor](./capacitor-app.md)
- [Guide de la plateforme web](../guides/platforms/web.md)
- [Modèles d’état de session](../guides/patterns/sessions.md)
