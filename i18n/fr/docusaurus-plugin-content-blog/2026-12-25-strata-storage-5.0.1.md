---
slug: strata-storage-5-0-1
title: "Strata Storage 5.0.1"
description: "Les écritures chiffrées ne gardent plus chaque clé dérivée en mémoire, et six options qui n’ont jamais rien fait sont signalées comme obsolètes."
date: 2026-12-25
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## Qu’est-ce qui change dans Strata Storage 5.0.1 ? {#what-changed-in-strata-storage-501}

Le cache des clés de chiffrement a une limite. [Chaque écriture chiffrée](/guides/features/encryption/) utilise un nouveau sel : chacune ajoutait donc une clé dérivée qui restait en mémoire jusqu’à la fermeture de la page. Les 100 plus récentes sont conservées.

<!-- truncate -->

[Les options qui n’ont jamais rien fait](/configuration/) sont signalées comme telles : `native`, `cache` au premier niveau, `performance`, `debug.logOperations`, `debug.logPerformance` et `sync.interval`. Elles passent toujours la vérification des types et restent sans effet ; la prochaine version majeure les supprime.

`rxjs`, qu’importe `strata-storage/angular`, est déclaré comme dépendance peer facultative. Les plus gros fichiers source sont découpés en fichiers plus petits. Ce que le paquet exporte et son comportement ne changent pas.

Mettez à jour une application Capacitor 9 avec :

```bash
yarn add strata-storage@5.0.1
```

Lisez le [journal complet](https://stratastorage-docs.aoneahsan.com/reference/changelog/) pour le détail de la version.
