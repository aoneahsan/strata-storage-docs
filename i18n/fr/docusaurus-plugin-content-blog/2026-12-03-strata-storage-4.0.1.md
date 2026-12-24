---
slug: strata-storage-4-0-1
title: "Strata Storage 4.0.1"
description: "Strata Storage 4.0.1 met à jour l’outillage de développement et de la démo Android pour Capacitor 9, sans toucher à l’API ni aux formats de données."
date: 2026-12-03
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## Qu’est-ce qui change dans Strata Storage 4.0.1 ? {#what-changed-in-strata-storage-401}

Strata Storage 4.0.1 met à jour l’outillage de développement et de la démonstration Android pour les applications Capacitor 9, sans changer l’API de stockage ni les formats de données. Android Gradle Plugin passe à 9.5.3, Gradle à 9.9.3, Google Services à 4.6.0 et AndroidX WebKit à 1.18.0.

<!-- truncate -->

La compilation de la bibliothèque Android échoue maintenant en cas d’erreur de lint. La version de production de la démonstration réduit ses ressources pour que son rapport de lint se termine. Il n’y a toujours aucune dépendance d’exécution. La plage peer Capacitor 9 ne change pas. Si votre application utilise Capacitor 8, elle peut rester en 3.x, qui ne reçoit plus de version.

Mettez à jour une application Capacitor 9 avec :

```bash
yarn add strata-storage@4.0.1
```

Lisez le [journal complet](https://stratastorage-docs.aoneahsan.com/reference/changelog/) pour le détail de la version.

Pour la mise en place de Capacitor 9, suivez le [guide Capacitor](https://stratastorage-docs.aoneahsan.com/guides/platforms/capacitor/), puis la [vérification sur appareil](https://stratastorage-docs.aoneahsan.com/guides/platforms/device-verification/).
