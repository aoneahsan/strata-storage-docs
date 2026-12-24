---
slug: strata-storage-5-0-0
title: "Strata Storage 5.0.0"
description: "Cinq corrections pour des cas où Strata continuait en silence avec des données inaccessibles ou non chiffrées. Quatre changent ce que voit votre code."
date: 2026-12-24
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## Qu’est-ce qui change dans Strata Storage 5.0.0 ? {#what-changed-in-strata-storage-500}

Cinq corrections pour des cas où Strata continuait en silence alors que des données étaient inaccessibles ou non chiffrées. Quatre d’entre elles changent ce que voit votre code : c’est donc une version majeure.

<!-- truncate -->

### Changements incompatibles {#breaking}

- **Une lecture ratée lève une erreur.** `get()` sur les quatre stockages natifs, `localStorage`, `sessionStorage` et l’API Cache répondait `null` aussi bien quand rien n’était stocké que quand la lecture échouait. Un échec est maintenant rejeté avec la nouvelle `StorageReadError` (`code: 'STORAGE_READ_FAILED'`) ; `null` signifie que rien n’est stocké. Si vous traitez `null` comme « déconnecté », vous ne déconnectez plus personne à cause d’un magasin de clés verrouillé.
- **`secure` ne se replie jamais sur un stockage non chiffré.** Avec `defaultStorages: ['secure', 'localStorage']` et aucun adaptateur natif enregistré, 4.x écrivait la valeur dans `localStorage`. 5.0 lève une erreur. Mettez `allowInsecureFallback: 'web'` pour l’autoriser dans les navigateurs seulement, ou `true` pour l’autoriser partout. Tout autre stockage de la liste que rien n’a enregistré est toujours ignoré, avec un avertissement dans la console.
- **Le `storage` prêt à l’emploi est passé dans `strata-storage/default`,** avec `ensureInitialized` et l’export par défaut. Importer `strata-storage` ne construit plus d’instance. En tirer un seul petit export coûte maintenant 0,3 ko avec gzip, contre 20,4 ko avant. Une application qui appelle `defineStorage()` porte toujours les adaptateurs web et grossit de 0,9 ko.
- **`strata-storage/capacitor` importe lui-même `@capacitor/core`.** Il cherchait auparavant le plugin sur `window.Capacitor`, ce qui ne marche qu’une fois `@capacitor/core` chargé par l’application. Avant cela, chaque stockage natif se déclarait indisponible, pour de bon.
- **La version navigateur du plugin ne propose plus `secure`.** Elle gardait ces valeurs en clair dans IndexedDB.

### Modifié {#changed}

- **Le chiffrement Android utilise des clés gardées dans Android Keystore** (AES-256-GCM pour les entrées, HMAC-SHA256 pour leurs noms) à la place d’`EncryptedSharedPreferences` de Jetpack, déprécié. Les valeurs écrites par 4.x passent dans le nouveau fichier à leur première lecture ; l’ancienne copie ne disparaît qu’une fois la nouvelle sur le disque. L’avis de dépréciation de Gradle a disparu. Si votre propre code natif ouvre directement l’ancien fichier, lisez plutôt ces valeurs avec Strata.
- Les erreurs natives portent leur cause dans le message.
- Les dépendances de développement et l’application de démonstration sont à jour.

### Corrigé {#fixed}

- Un onglet dont la connexion IndexedDB ou le Cache a été fermé par un autre onglet le rouvre à l’appel suivant. Il échouait jusque-là jusqu’au rechargement de la page.
- iOS : les classes de stockage ne marquent plus `@objc` des méthodes qu’Objective-C ne peut pas représenter, ce que le compilateur Swift refuse. Le code iOS de cette version n’a pas été compilé ; si votre compilation signale une erreur, ouvrez un ticket.
- Android et iOS signalent une ligne ou un fichier SQLite endommagé au lieu de le traiter comme absent.

### Déprécié {#deprecated}

- **4.x est fermé et ne reçoit plus de publications.** Utilisez 5.x. Suivez les [étapes de migration](https://stratastorage-docs.aoneahsan.com/migration/#from-4x-to-50).

```bash
yarn add strata-storage@5.0.0
```

Lisez le [journal complet](https://stratastorage-docs.aoneahsan.com/reference/changelog/) pour le détail de la version.
