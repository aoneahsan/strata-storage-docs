---
slug: strata-storage-3-0-1
title: "Strata Storage 3.0.1"
date: 2026-09-24
description: "Strata Storage 3.0.1 corrige la compilation Android : un Android Gradle Plugin actuel configure de nouveau strata-storage (ISSUE-12). API inchangée."
---

Android : les applications sur un AGP actuel configurent de nouveau strata-storage (ISSUE-12).

<!-- truncate -->

## Corrigé {#fixed}

- **Android : les applications sur un AGP actuel ne pouvaient pas configurer `:strata-storage`** (ISSUE-12). `android/build.gradle` faisait référence à `getDefaultProguardFile('proguard-android.txt')`, que les versions actuelles d’Android Gradle Plugin refusent à la configuration parce qu’il contient `-dontoptimize` ; toute la compilation de l’application échouait donc, alors que la bibliothèque met `minifyEnabled false`. Il utilise maintenant `proguard-android-optimize.txt`, comme tous les plugins Capacitor officiels. Aucun changement de JavaScript ni d’API.

Historique complet : [le journal des modifications](/reference/changelog). Installation : `yarn add strata-storage@3.0.1`.

Vous mettez en place les adaptateurs natifs sur Android ? Le [guide Android](/guides/platforms/android) décrit le plugin Capacitor et le stockage utilisé par chaque adaptateur.
