---
slug: strata-storage-3-1-6
title: "Strata Storage 3.1.6"
description: "Strata Storage 3.1.6 garde chiffrement, compression et synchronisation hors de votre bundle tant qu’ils sont désactivés : environ 11 ko minifiés en moins."
date: 2026-11-17
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

Les stockages qui laissent le [chiffrement](/guides/features/encryption), la [compression](/guides/features/compression) et la [synchronisation](/guides/features/sync) désactivés n’en portent plus le code.

<!-- truncate -->

`Strata` charge maintenant ces trois gestionnaires pendant `initialize()`, et seulement quand votre configuration active la fonctionnalité. Cela représente environ 11 ko de code minifié. Dans une application qui utilise le paquet, le premier chargement a baissé de 3,3 ko avec gzip. L’API et le comportement à l’exécution ne changent pas, et les trois gestionnaires sont toujours exportés.

Écrit le 24 décembre 2026 d’après le journal des modifications. Pour la version actuelle, voir le [journal](/reference/changelog).
