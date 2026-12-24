---
title: "Installer Strata Storage"
sidebar_position: 2
topics: [installation, capacitor]
description: "Installez Strata Storage 5.0.0 avec Node 24.13 ou plus récent, vérifiez une écriture, puis ajoutez un framework, Capacitor ou Firebase si besoin."
---

# Installation

Strata Storage 5.0.0 demande Node 24.13 ou plus récent dans l’outillage et est livré en ESM. Le paquet principal n’a aucune dépendance d’exécution. Les intégrations de frameworks, de Firebase et de Capacitor sont des imports facultatifs par sous-chemin, avec leurs propres dépendances peer. Son plugin natif vise Capacitor 9. 5.x est la ligne maintenue : 4.x et les versions plus anciennes ne reçoivent plus de publications. Si vous venez de 4.x, lisez d’abord le [guide de migration](./migration.md#from-4x-to-50).

## Ajouter le paquet {#add-the-package}

```bash
yarn add strata-storage
```

Avec un autre gestionnaire de paquets, utilisez sa commande d’ajout habituelle. Le point d’entrée principal pour navigateur est `strata-storage`.

## Vérifier une écriture dans le navigateur {#verify-a-browser-write}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('installation-check', 'ready', { storage: 'memory' });
const result = await storage.get<string>('installation-check', {
  storage: 'memory',
});
console.log(result); // ready
```

`defineStorage()` enregistre les adaptateurs web standards et s’initialise à la première utilisation. Le contrôle en mémoire fonctionne dans une page sans demander de stockage persistant. Suivez ensuite le [démarrage rapide](./quick-start.md) avec l’adaptateur que votre application utilisera.

## N’ajouter un framework que si nécessaire {#add-a-framework-binding-only-when-needed}

Le paquet exporte `strata-storage/react`, `strata-storage/vue` et `strata-storage/angular`. Installez la dépendance peer du framework dans votre application et suivez son [exemple d’intégration](./examples/README.md). Un simple appel `defineStorage()` ne demande ni Provider ni plugin de framework.

## N’ajouter les adaptateurs Capacitor que dans une application Capacitor {#add-capacitor-adapters-only-in-a-capacitor-app}

Installez la dépendance peer facultative `@capacitor/core` avec le gestionnaire de paquets de votre application, et synchronisez le projet natif après l’installation du paquet. Enregistrez les adaptateurs avant de choisir un stockage natif :

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('device-setting', 'ready', { storage: 'preferences' });
const result = await storage.get<string>('device-setting', {
  storage: 'preferences',
});
```

Ce code demande une application Capacitor iOS ou Android en fonctionnement. Dans un onglet de navigateur, la fonction d’enregistrement se termine sans ajouter d’adaptateurs natifs. Suivez la [vérification sur appareil](./guides/platforms/device-verification.md), avec une lecture après redémarrage de l’application. L’adaptateur Secure utilise le stockage de la plateforme mais n’expose pas d’option de demande biométrique ; n’ajoutez pas de texte d’usage de Face ID uniquement pour ce paquet.

## Intégration Firebase facultative {#optional-firebase-integration}

N’installez la dépendance peer `firebase` que si votre application utilise l’[intégration Firebase](./guides/platforms/firebase.md). Sa mise en place et son authentification restent à la charge de votre application. Le paquet principal ne fournit ni compte hébergé ni synchronisation automatique entre appareils.

## Mots de passe de chiffrement {#encryption-passwords}

Ne mettez pas de mot de passe de chiffrement dans un fichier `.env` de navigateur ni dans une configuration compilée : les outils de build peuvent l’intégrer au JavaScript public. Une écriture chiffrée demande une instance avec le chiffrement activé **et** un mot de passe fourni par l’utilisateur ou par un autre moyen adapté à l’exécution. Suivez le [guide du chiffrement](./guides/features/encryption.md) pour les options exactes et leurs conséquences sur la récupération. Un secret serveur n’a sa place que sur le serveur.

## Dépannage {#troubleshooting}

- « No available storage adapters » veut en général dire qu’une instance `new Strata()` construite à la main n’a aucun adaptateur enregistré. Utilisez `defineStorage()` pour l’ensemble navigateur standard, ou enregistrez l’adaptateur explicitement.
- Un adaptateur natif ne peut pas être choisi depuis une page de navigateur ordinaire. Vérifiez l’enregistrement Capacitor et l’environnement de l’appareil.
- Si une écriture chiffrée lève une erreur pour un mot de passe manquant, fournissez-en un par le parcours de l’application ; ne masquez pas l’échec et n’intégrez pas un mot de passe fixe.

Voir le [dépannage](./reference/troubleshooting.md) pour les autres erreurs.
