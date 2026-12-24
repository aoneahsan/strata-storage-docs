---
slug: strata-storage-3-1-4
title: "Strata Storage 3.1.4"
date: 2026-10-31T23:42:51+05:00
description: "Strata Storage 3.1.4 ajoute les adaptateurs Firebase facultatifs à StorageType : { storage: 'firestore' } et { storage: 'realtime' } passent sans cast."
---

La version 3.1.4 corrige les noms TypeScript des adaptateurs Firebase facultatifs. Après avoir enregistré l’adaptateur Firestore ou Realtime Database, vous pouvez choisir `{ storage: 'firestore' }` ou `{ storage: 'realtime' }` sans conversion de type.

<!-- truncate -->

Les adaptateurs fonctionnaient déjà à l’exécution. Cette version ajoute leurs noms à `StorageType` et met à jour les consignes de version du README ; elle ne change pas le comportement à l’exécution. Enregistrez l’adaptateur Firebase facultatif avant de le choisir, et testez la voie que votre application utilise.

Mettez à jour avec :

```bash
yarn add strata-storage@3.1.4
```

Lisez le [journal complet](/reference/changelog) pour le détail exact de la version.

Le [guide Firebase](/guides/platforms/firebase) montre comment enregistrer les adaptateurs Firestore et Realtime Database avant de les choisir.
