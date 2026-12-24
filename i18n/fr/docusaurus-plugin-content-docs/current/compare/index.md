---
title: "Passer à Strata Storage"
sidebar_label: "Vue d’ensemble"
description: "Des guides pas à pas pour passer à Strata Storage depuis localForage, Dexie.js, @capacitor/preferences et neuf autres bibliothèques, avec des faits datés."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Passer à Strata Storage

Chaque guide ci-dessous fait correspondre les appels d’une bibliothèque à `storage.set()` et aux autres, montre comment copier les données que vous avez déjà et dit quand il vaut mieux ne pas changer du tout. Plusieurs de ces bibliothèques sont le meilleur choix pour un besoin plus étroit.

Tous suivent le même ordre : installer Strata à côté de l’ancienne bibliothèque, copier une fois derrière un drapeau, relire de vraies clés, puis retirer l’ancienne bibliothèque dans une version ultérieure, pour qu’un retour arrière retrouve ses données.

| Bibliothèque | Ce que c’est | Dernière vérification |
|---|---|---|
| [localForage](./localforage.md) | Un stockage clé-valeur asynchrone pour navigateur, qui écrit dans IndexedDB ou WebSQL et se replie sur localStorage, avec une API qui ressemble à localStorage. | 24 déc. 2026 |
| [idb-keyval](./idb-keyval.md) | Un tout petit stockage clé-valeur à base de promesses au-dessus d’IndexedDB, avec get, set, del et quelques fonctions par lot. | 24 déc. 2026 |
| [Dexie.js](./dexie.md) | Une bibliothèque au-dessus d’IndexedDB avec un schéma, des requêtes et des opérations en masse, plus un service de synchronisation payant et facultatif, Dexie Cloud. | 24 déc. 2026 |
| [store2](./store2.md) | Une petite couche sur localStorage et sessionStorage, qui ajoute la gestion du JSON, les espaces de noms et une zone qui vit le temps de la page. | 24 déc. 2026 |
| [@capacitor/preferences](./capacitor-preferences.md) | Le plugin Capacitor officiel pour un petit stockage clé-valeur de chaînes, avec UserDefaults sur iOS, SharedPreferences sur Android et localStorage sur le web. | 24 déc. 2026 |
| [capacitor-secure-storage-plugin](./capacitor-secure-storage-plugin.md) | Un plugin Capacitor de la communauté pour garder des secrets sous forme de chaînes dans le Keychain d’iOS et des SharedPreferences protégées par Android Keystore. | 24 déc. 2026 |
| [@aparajita/capacitor-secure-storage](./aparajita-capacitor-secure-storage.md) | Un plugin Capacitor 9 pour un stockage clé-valeur sécurisé dans le Keychain d’iOS (avec synchronisation iCloud Keychain facultative) et, sur Android, dans un fichier de l’application chiffré en AES-GCM avec une clé d’Android KeyStore. | 24 déc. 2026 |
| [@capacitor-community/sqlite](./capacitor-community-sqlite.md) | Un plugin Capacitor de la communauté pour des bases SQLite natives et Electron, avec chiffrement SQLCipher en natif et une couche web par jeep-sqlite. | 24 déc. 2026 |
| [@ionic/storage](./ionic-storage.md) | L’outil de stockage clé-valeur d’Ionic, bâti sur localForage : IndexedDB et localStorage d’origine, SQLite avec un pilote en plus, chiffrement avec Ionic Secure Storage. | 24 déc. 2026 |
| [idb](./idb.md) | Une petite bibliothèque qui reprend l’API IndexedDB avec des promesses et un usage plus commode, pour les navigateurs modernes. | 24 déc. 2026 |
| [unstorage](./unstorage.md) | Une couche clé-valeur universelle d’UnJS, avec des pilotes à monter pour la mémoire, les fichiers, le stockage du navigateur, Capacitor Preferences, des bases de données et des stockages d’objets dans le cloud. | 24 déc. 2026 |
| [js-cookie](./js-cookie.md) | Une petite API JavaScript côté client pour lire, écrire et supprimer des cookies avec leurs attributs. | 24 déc. 2026 |

Les faits de chaque guide viennent des pages de la bibliothèque concernée et du registre npm, avec une source et une date à côté de chacun. Les [pages de comparaison](https://stratastorage.aoneahsan.com/compare) du site principal présentent les mêmes faits côte à côte.
