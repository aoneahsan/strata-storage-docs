---
description: "Les exemples Strata Storage classés par besoin : appels de base, chiffrement et TTL, plateformes web et natives, bindings de frameworks et cas concrets."
---

# Exemples Strata Storage

Cette section contient des exemples pratiques qui montrent comment utiliser Strata Storage dans différentes situations.

## Exemples de base {#basic-examples}

- [Utilisation de base](./basic-usage.md) - Des opérations get/set simples
- [Configuration](./configuration.md) - Différentes options de configuration
- [Traitement des erreurs](./error-handling.md) - Traiter les erreurs de stockage

## Exemples par fonctionnalité {#feature-examples}

- [Chiffrement](./encryption.md) - Stocker des données en sécurité
- [Compression](./compression.md) - Compresser des données
- [TTL/Expiration](./ttl-expiration.md) - Des données qui expirent d’elles-mêmes
- [Synchronisation entre onglets](./cross-tab-sync.md) - Plusieurs onglets synchronisés
- [Requêtes](./queries.md) - Des requêtes avancées sur les données
- [Migrations](./migrations.md) - Faire migrer des données

## Exemples par plateforme {#platform-examples}

- [Application web](./web-app.md) - Utilisation dans le navigateur
- [React Native](./react-native.md) - Ce que le paquet couvre et les autres options
- [Application Capacitor](./capacitor-app.md) - Utiliser le plugin Capacitor
- [Application Ionic](./ionic-app.md) - Intégration au framework Ionic

## Exemples par framework {#framework-examples}

- [Hooks React](./react-hooks.md) - Utiliser l’intégration React
- [Composables Vue](./vue-composables.md) - Intégration Vue 3
- [Services Angular](./angular-services.md) - Intégration Angular

## Exemples avancés {#advanced-examples}

- [Plusieurs stockages](./multi-storage.md) - Utiliser plusieurs types de stockage
- [Optimiser la performance](./performance.md) - Gagner en vitesse
- [Prise en charge hors ligne](./offline-support.md) - Des applications conçues d’abord pour le hors-ligne
- [Synchronisation des données](./data-sync.md) - Synchroniser avec un backend

## Exemples concrets {#real-world-examples}

- [Authentification des utilisateurs](./user-auth.md) - Sessions côté serveur et état local de l’interface
- [Panier d’achat](./shopping-cart.md) - Gérer un panier de boutique en ligne
- [Garder les données d’un formulaire](./form-persistence.md) - Enregistrer la saisie en cours
- [Gestion du cache](./cache-management.md) - Mettre en cache les réponses d’API
- [Suivi d’événements](./analytics.md) - Stocker des données d’analyse

## Lancer les exemples {#running-examples}

Certaines pages montrent du code complet ; d’autres n’en montrent qu’une partie et demandent vos propres données, votre serveur ou votre framework. Commencez par l’aller-retour vérifié dans le navigateur :

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
const draft = await storage.get<string>('draft');
```

Pour une application complète, voyez l’[application de démonstration](https://github.com/aoneahsan/strata-storage/tree/main/example-apps/demo-app) dans le dépôt.
