---
slug: strata-storage-3-1-2
title: "Strata Storage 3.1.2"
date: 2026-10-30
description: "Strata Storage 3.1.2 ne change pas l’API : plus de script d’installation, le CLI passe dans bin/, et les replis du SDK Android sont à 36. Les effets."
---

Aucun changement d’API : le script d’installation a disparu, le CLI est passé dans bin/, et les valeurs de repli du SDK Android sont à 36.

<!-- truncate -->

Aucun changement de JavaScript ni d’API : `dist/` équivaut à celui de 3.1.1.

## Retiré {#removed}

- **Le script `postinstall`.** Installer le paquet n’exécute plus rien dans votre projet ; les étapes qu’il affichait (dont `npx cap sync` pour les applications Capacitor) sont dans le démarrage rapide du README.

## Modifié {#changed}

- **La commande `npx strata-storage` est passée de `scripts/` à `bin/`.** Elle ne change pas.
- **Android :** les valeurs de repli `compileSdkVersion` et `targetSdkVersion` (utilisées seulement quand votre application ne les fixe pas) sont maintenant 36. Les valeurs de votre application l’emportent toujours.
- **Compilation et contrôles :** `tsc` + `tsc-alias` remplacent le script de compilation maison, et `yarn gates` lance les types, le lint, la compilation et une suite Vitest sur le `dist/` compilé (le test d’appartenance des clés et la ligne de version du README).

Historique complet : [le journal des modifications](/reference/changelog). Installation : `yarn add strata-storage@3.1.2`.

La [page d’installation](/installation) donne les étapes actuelles pour le paquet et les adaptateurs Capacitor facultatifs.
