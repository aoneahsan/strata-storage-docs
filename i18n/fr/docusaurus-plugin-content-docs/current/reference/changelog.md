---
title: "Journal des modifications de Strata Storage"
topics: [releases, capacitor]
description: "Toutes les versions de Strata Storage avec leur date, de la 5.0, où une lecture en échec lève une erreur au lieu de renvoyer null, à la toute première."
---

# Journal des modifications

Tous les changements notables de Strata Storage sont notés dans ce fichier.

Le format suit [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), et ce projet respecte le [versionnage sémantique](https://semver.org/spec/v2.0.0.html).

## [5.0.1] - 2026-12-25 {#501---2026-12-25}

### Corrigé {#fixed}

- **Le cache des clés de chiffrement a une limite.** Chaque écriture chiffrée utilise un nouveau sel : chacune ajoutait donc une clé dérivée qui restait en mémoire jusqu’à la fermeture de la page. Les 100 plus récentes sont conservées.
- `rxjs`, qu’importe `strata-storage/angular`, est déclaré comme dépendance peer facultative.
- Les liens du README et du guide pour IA ouvrent directement la page de la documentation, sans redirection.

### Modifié {#changed}

- Les plus gros fichiers source sont découpés en fichiers plus petits. Ce que le paquet exporte et son comportement ne changent pas.

### Déprécié {#deprecated}

- **Les options qui n’ont jamais rien fait sont signalées comme telles** (ISSUE-33) : `native`, `cache` au premier niveau, `performance`, `debug.logOperations`, `debug.logPerformance` et `sync.interval`. Elles passent toujours la vérification des types et restent sans effet ; la prochaine version majeure les supprime.

## [5.0.0] - 2026-12-24 {#500---2026-12-24}

Cinq corrections pour des cas où Strata continuait en silence alors que des données étaient inaccessibles ou non chiffrées. Quatre d’entre elles changent ce que voit votre code : c’est donc une version majeure.

### Changements incompatibles {#breaking}

- **Une lecture ratée lève une erreur.** `get()` sur les quatre stockages natifs, `localStorage`, `sessionStorage` et l’API Cache répondait `null` aussi bien quand rien n’était stocké que quand la lecture échouait. Un échec est maintenant rejeté avec la nouvelle `StorageReadError` (`code: 'STORAGE_READ_FAILED'`) ; `null` signifie que rien n’est stocké. Si vous traitez `null` comme « déconnecté », vous ne déconnectez plus personne à cause d’un magasin de clés verrouillé.
- **`secure` ne se replie jamais sur un stockage non chiffré.** Avec `defaultStorages: ['secure', 'localStorage']` et aucun adaptateur natif enregistré, 4.x écrivait la valeur dans `localStorage`. 5.0 lève une erreur. Mettez `allowInsecureFallback: 'web'` pour l’autoriser dans les navigateurs seulement, ou `true` pour l’autoriser partout. Tout autre stockage de la liste que rien n’a enregistré est toujours ignoré, avec un avertissement dans la console.
- **Le `storage` prêt à l’emploi est passé dans `strata-storage/default`,** avec `ensureInitialized` et l’export par défaut. Importer `strata-storage` ne construit plus d’instance. En tirer un seul petit export coûte maintenant 0,3 ko avec gzip, contre 20,4 ko avant. Une application qui appelle `defineStorage()` porte toujours les adaptateurs web et grossit de 0,9 ko.
- **`strata-storage/capacitor` importe lui-même `@capacitor/core`.** Il cherchait auparavant le plugin sur `window.Capacitor`, ce qui ne marche qu’une fois `@capacitor/core` chargé par l’application. Avant cela, chaque stockage natif se déclarait indisponible, pour de bon.
- **La version navigateur du plugin ne propose plus `secure`.** Elle gardait ces valeurs en clair dans IndexedDB.

### Modifié {#changed-1}

- **Le chiffrement Android utilise des clés gardées dans Android Keystore** (AES-256-GCM pour les entrées, HMAC-SHA256 pour leurs noms) à la place d’`EncryptedSharedPreferences` de Jetpack, déprécié. Les valeurs écrites par 4.x passent dans le nouveau fichier à leur première lecture ; l’ancienne copie ne disparaît qu’une fois la nouvelle sur le disque. L’avis de dépréciation de Gradle a disparu. Si votre propre code natif ouvre directement l’ancien fichier, lisez plutôt ces valeurs avec Strata.
- Les erreurs natives portent leur cause dans le message.
- Les dépendances de développement et l’application de démonstration sont à jour.

### Corrigé {#fixed-1}

- Un onglet dont la connexion IndexedDB ou le Cache a été fermé par un autre onglet le rouvre à l’appel suivant. Il échouait jusque-là jusqu’au rechargement de la page.
- iOS : les classes de stockage ne marquent plus `@objc` des méthodes qu’Objective-C ne peut pas représenter, ce que le compilateur Swift refuse. Le code iOS de cette version n’a pas été compilé ; si votre compilation signale une erreur, ouvrez un ticket.
- Android et iOS signalent une ligne ou un fichier SQLite endommagé au lieu de le traiter comme absent.

### Déprécié {#deprecated-1}

- **4.x est fermé et ne reçoit plus de publications.** Utilisez 5.x. Étapes : [guide de migration](../migration.md#from-4x-to-50)

## [4.0.1] - 2026-12-03 {#401---2026-12-03}

### Modifié {#changed-2}

- Les dépendances de développement et l’application de démonstration sont passées aux versions prises en charge actuelles, dont Android Gradle Plugin 9.5.3, Gradle 9.9.3, Google Services 4.6.0 et AndroidX WebKit 1.18.0.
- Le lint de la bibliothèque Android échoue maintenant en cas d’erreur. La version de production de la démonstration réduit ses ressources pour que le rapport de lint d’AGP se termine sans l’avertissement précédent.

L’API de stockage, les formats de données, la plage peer Capacitor 9 et la garantie de zéro dépendance d’exécution ne changent pas.

## [4.0.0] - 2026-12-01 {#400---2026-12-01}

### Modifié {#changed-3}

- Le plugin natif vise Capacitor 9, l’API Android 26 ou plus récente et iOS 16 ou plus récent. Les applications Capacitor 8 peuvent rester en 3.x, qui ne reçoit plus de version.
- Android fournit des règles R8 aux applications hôtes. La compilation du plugin utilise Android Gradle Plugin 9.4.1 et l’API 37.
- Les dépendances de développement sont passées aux versions stables prises en charge actuelles. TypeScript reste en 6.0.3 tant que l’analyseur du lint ne prend pas en charge TypeScript 7.

## [3.1.7] - 2026-11-20 {#317---2026-11-20}

### Documentation {#documentation}

- Le README liste le paquet npm, le site web, la documentation et chaque plateforme publiée. Aucun changement de code.

## [3.1.6] - 2026-11-17 {#316---2026-11-17}

### Modifié {#changed-4}

- `Strata` charge les gestionnaires de chiffrement, de compression et de synchronisation quand ces fonctionnalités sont activées, pendant `initialize()`. Les applications qui s’en passent n’emportent plus ce code dans leur bundle initial. L’API publique et le comportement à l’exécution ne changent pas.

## [3.1.5] - 2026-11-16 {#315---2026-11-16}

Version de maintenance : aucun changement d’API ni d’exécution. L’exigence de Node du README et l’outillage de développement ont été mis à jour.

## [3.1.4] - 2026-10-31 {#314---2026-10-31}

### Corrigé {#fixed-2}

- Les noms des adaptateurs Firebase facultatifs `firestore` et `realtime` sont maintenant acceptés par l’option TypeScript publique `storage` une fois que l’intégration les a enregistrés. Le comportement à l’exécution ne change pas.
- Le résumé des versions et le mode de travail décrits dans le README correspondent au processus actuel.

## [3.1.3] - 2026-10-31 {#313---2026-10-31}

Documentation seulement : aucun changement de code, d’API ou de `dist/`.

### Modifié {#changed-5}

- **README :** le badge de CI a disparu (les versions sont compilées et vérifiées localement ; il n’y a pas de CI hébergée), et la section Limitations dit que les contrôles passent avant chaque version.

## [3.1.2] - 2026-10-30 {#312---2026-10-30}

Aucun changement de JavaScript ni d’API : `dist/` équivaut à celui de 3.1.1.

### Retiré {#removed}

- **Le script `postinstall`.** Installer le paquet n’exécute plus rien dans votre projet ; les étapes qu’il affichait (dont `npx cap sync` pour les applications Capacitor) sont dans le démarrage rapide du README.

### Modifié {#changed-6}

- **La commande `npx strata-storage` est passée de `scripts/` à `bin/`.** Elle ne change pas.
- **Android :** les valeurs de repli `compileSdkVersion` et `targetSdkVersion` (utilisées seulement quand votre application ne les fixe pas) sont maintenant 36. Les valeurs de votre application l’emportent toujours.
- **Compilation et contrôles :** `tsc` + `tsc-alias` remplacent le script de compilation maison, et `yarn gates` lance les types, le lint, la compilation et une suite Vitest sur le `dist/` compilé (le test d’appartenance des clés et la ligne de version du README).

## [3.1.1] - 2026-10-21 {#311---2026-10-21}

### Corrigé {#fixed-3}

- **Les imports bruts sous la même clé gardent la valeur migrée** (ISSUE-14). Quand `keyPrefix: false` fait de la source brute et de la destination la même clé physique, `importRawSync` garde maintenant l’enveloppe Strata fraîchement écrite au lieu de la supprimer. Les imports entre clés distinctes ne suppriment toujours la source qu’après une écriture réussie.

## [3.1.0] - 2026-09-24 {#310---2026-09-24}

### Ajouté {#added}

- **`importRawSync(rawKey, key, options)`** : reprend UNE entrée étrangère de `localStorage` / `sessionStorage`, désignée par sa clé physique exacte, dans une clé strata, et supprime l’original. C’est la voie de migration pour des données écrites par autre chose que cette bibliothèque (un store zustand d’avant strata, un `setItem` brut), que les voies implicites ne reprennent jamais, volontairement. La chaîne brute est gardée telle quelle ; une valeur déjà présente sous `key` l’emporte et rien n’est déplacé. Trouvé en faisant passer les 22 stores zustand de ZTools à strata.

### Corrigé {#fixed-4}

- **Les clés de `sessionStorage` n’avaient pas de préfixe** (ISSUE-13). 3.0.0 documentait les deux zones web comme écrites sous `strata:`, mais le constructeur de `SessionStorageAdapter` mettait son préfixe à `''` par défaut et écrasait la valeur commune. Il utilise maintenant `DEFAULT_WEB_KEY_PREFIX` ; les clés nues existantes migrent d’elles-mêmes à la lecture.

## [3.0.1] - 2026-09-24 {#301---2026-09-24}

### Corrigé {#fixed-5}

- **Android : les applications sur un AGP actuel ne pouvaient pas configurer `:strata-storage`** (ISSUE-12). `android/build.gradle` faisait référence à `getDefaultProguardFile('proguard-android.txt')`, que les versions actuelles d’Android Gradle Plugin refusent à la configuration parce qu’il contient `-dontoptimize` ; toute la compilation de l’application échouait donc, alors que la bibliothèque met `minifyEnabled false`. Il utilise maintenant `proguard-android-optimize.txt`, comme tous les plugins Capacitor officiels. Aucun changement de JavaScript ni d’API.

## [3.0.0] - 2026-09-01 {#300---2026-09-01}

:::danger Changement incompatible : les clés des adaptateurs web ont maintenant un préfixe
Les clés de `localStorage` et `sessionStorage` sont écrites sous **`strata:`**. Les données existantes migrent d’elles-mêmes à la lecture, et la plupart des projets n’ont rien à faire ; mais **mettez `keyPrefix: false` si quelque chose hors de cette bibliothèque lit directement une clé physique** (un script de thème avant affichage, un journal qui lit son propre niveau). La migration garde les données accessibles par cette bibliothèque ; elle ne peut pas corriger un lecteur au nom codé en dur.
:::

### Changements incompatibles {#breaking-1}

- **`localStorage`/`sessionStorage` utilisent par défaut le préfixe `strata:`** (`DEFAULT_WEB_KEY_PREFIX`, exporté). 2.9.0 rendait *sûr* un espace de clés sans préfixe (une clé n’est à nous que si sa valeur est une enveloppe `StorageValue`) ; ceci le rend aussi ordonné, et nos clés se reconnaissent à leur nom. `cookies` (déjà `strata_`), `indexedDB`, `cache`, `memory` et `url` ne changent pas : aucun ne partage ses clés avec d’autres scripts. `namespace` n’est pas touché et se compose en `<keyPrefix><namespace>:<key>`.

### Ajouté {#added-1}

- **`keyPrefix`** : `false` (ou `''`) rétablit le comportement d’avant 3.0 ; une chaîne fixe votre propre préfixe. Un `adapters.localStorage.prefix` par adaptateur l’emporte toujours.
- **`migrateLegacyKeys`** (par défaut `true`) : reprend à la lecture les entrées sans préfixe d’avant 3.0.

### Migration {#migration}

Une absence sous `strata:<key>` se replie sur la clé nue `<key>` ; si la valeur est l’une des nôtres, elle est déplacée sous le préfixe et renvoyée. Trois propriétés, chacune vérifiée dans un navigateur :

- **Clé par clé, à la lecture, jamais par un balayage global.** Un balayage reprendrait toutes les enveloppes sans préfixe de l’origine, y compris les clés d’une instance qui a refusé le préfixe ou d’une application voisine encore en 2.x.
- **Ne reprend jamais une valeur qui n’est pas à nous.** Une clé tierce comme `_cltk` de Microsoft Clarity reste exactement où elle est.
- **N’écrase jamais.** Une valeur déjà présente sous la clé préfixée l’emporte ; l’ancienne entrée n’est pas touchée.

Deux applications partagent une origine et l’une est encore en 2.x : mettez `migrateLegacyKeys: false` sur celle qui est à jour ou, mieux, donnez un `namespace` à chacune ; elles étaient déjà en collision avant cette version.

### Corrigé {#fixed-6}

- **Un minuteur actif ne garde plus un processus Node en vie.** Un script court qui créait une instance sans jamais appeler `close()` ne se terminait pas : mesuré bloqué jusqu’à son arrêt forcé au bout de 120 s, il se termine maintenant tout de suite.

## [2.9.0] - 2026-09-01 {#290---2026-09-01}

**Ferme toute la file des problèmes signalés par les utilisateurs du paquet.** Aucun changement d’API et aucune migration de données : chaque clé reste exactement où elle est.

### Corrigé {#fixed-7}

- **Les adaptateurs web ne prennent plus les clés d’autres applications pour les leurs.** `localStorage`, `sessionStorage` et les cookies sont partagés avec tous les scripts de l’origine, et le préfixe par défaut est vide : un test sur le nom y retenait donc toutes les clés. Un adaptateur reconnaît maintenant ses données à leur **forme** : une clé n’est à lui que si la valeur stockée est une enveloppe `StorageValue`. Cela met fin au flot d’erreurs `Failed to get key … is not valid JSON` (souvent déclenché par `_cltk` de Microsoft Clarity), limite `keys()` aux clés écrites par cette bibliothèque et ferme deux voies de perte de données : le balayage du TTL qui supprimait une clé étrangère dont le JSON portait un `expires` passé, et un `clear()` sans filtre qui vidait l’origine. Voir le [dépannage](./troubleshooting.md) et [Configuration ▸ à qui appartiennent les clés](../configuration.md#key-ownership).
- **Un `subscribe()` sans portée ne lève plus d’erreur.** Il s’adressait à tous les adaptateurs enregistrés et `indexedDB` levait `NotSupportedError`, ce qui empêchait souvent l’application de démarrer. Les stockages non observables sont ignorés. Voir [`subscribe()`](../api/core/strata.md#subscribe).
- **La configuration par adaptateur atteint l’adaptateur.** `defineStorage({ adapters: { localStorage: { prefix: 'app:' } } })` ne faisait rien, en silence, sur la voie synchrone, utilisable avant la fin d’`initialize()`. La configuration s’applique maintenant de façon synchrone à l’enregistrement.
- **`defaultStorages` protège aussi la voie synchrone** : quand `localStorage` est indisponible, `setSync` passe maintenant au stockage suivant de la liste au lieu de lever une erreur.
- **`clear({ expiredOnly: true })` ne faisait jamais rien** sur `localStorage`, `sessionStorage` et les cookies, et **`cleanupExpired()` indiquait `0`** tout en faisant le travail. Les deux sont corrigés.
- **`setLogLevel` / `getLogLevel` sont maintenant exportés.** Ils étaient documentés mais inaccessibles, et ils comptent désormais, car les clés étrangères ignorées sont signalées au niveau `debug`.
- **Corrections de la documentation.** La page de l’adaptateur `localStorage` disait que `prefix` vaut `'strata_'` par défaut ; il vaut `''`. La page `preferences` de Capacitor documentait une option `prefix` qui n’existe pas.

### Modifié {#changed-7}

- `adapters: { <name>: false }` saute maintenant l’**enregistrement**, pas seulement l’initialisation. À noter : `defaultStorages` n’est *pas* une liste d’enregistrement ; il choisit l’adaptateur par défaut, alors que les opérations à plusieurs adaptateurs couvrent tout ce qui est enregistré.

### À venir dans 3.0.0 {#coming-in-300}

Un vrai préfixe de clé par défaut pour les adaptateurs web, bâti sur le contrôle de forme de cette version, avec migration à la lecture et un moyen de le refuser pour les projets dont les noms de clés physiques sont figés.

## [2.8.5] - 2026-07-25 {#285---2026-07-25}

Passage sur le README, l’empaquetage et les métadonnées. La ligne de version du tableau récapitulatif n’est plus livrée périmée, `CHANGELOG.md` est inclus dans l’archive, `funding` et un `repository.url` canonique ont été ajoutés, et `homepage` pointe vers ce site de documentation. `dist/package.json` a été réduit à un marqueur de module à deux champs, pour qu’une publication depuis `dist/` ne puisse pas livrer la mauvaise arborescence. Aucun changement du code d’exécution entre 2.8.2 et 2.8.5.

:::caution 2.8.2 était une mauvaise version
`2.8.2` a été publiée depuis une arborescence périmée : sa documentation incluse omettait l’étape native obligatoire `npx cap sync`. Elle est dépréciée sur npm. Utilisez 2.8.3 ou plus récent.
:::

## [2.8.1] - 2026-06-30 {#281---2026-06-30}

Version de documentation et de métadonnées, **sans changement du code d’exécution ni de l’API**. Les signalements de bugs passent maintenant par [GitHub Issues](https://github.com/aoneahsan/strata-storage/issues) ; le guide d’intégration pour l’IA documente l’étape native `npx cap sync`, la fonction `registerCapacitorAdapters()` et l’exigence TypeScript `moduleResolution: "bundler" | "nodenext"` pour les types des sous-chemins. Voir le `CHANGELOG.md` à la racine pour la liste complète.

## [2.8.0] - 2026-06-27 {#280---2026-06-27}

**Changement de licence : Apache-2.0 → MIT.** Des conditions plus souples, sans changement de code de votre côté ; la seule condition est de conserver l’avis de droit d’auteur et de licence. Les versions jusqu’à 2.7.1 incluse restent disponibles sous Apache-2.0 ; 2.8.0 et les suivantes sont sous MIT.

## [2.7.0] - 2026-06-24 {#270---2026-06-24}

Version de justesse et de véracité, issue d’un audit. Aucune surface d’API publique n’a été retirée, hormis de la configuration morte ; le but est que le comportement documenté corresponde au code. Voir le `CHANGELOG.md` à la racine pour la liste détaillée.

### Corrigé {#fixed-8}
- La chaîne combinée `compress` + `encrypt` fait maintenant un aller-retour correct.
- `clear({ olderThan })`, la validation des clés et valeurs et la remise à zéro de l’état par `close()` se comportent comme documenté.
- `import()`/`snapshot()` font l’aller-retour des métadonnées ; la sauvegarde automatique ne s’imbrique plus en elle-même.
- `QueryOptions` (`limit`/`skip`/`sort`/`select`) est respecté et `query()` décode les résultats ; le nettoyage TTL sur plusieurs adaptateurs et l’isolation des clés par espace de noms fonctionnent.
- Le chiffrement fonctionne dans les environnements Node/SSR.

### Modifié {#changed-8}
- L’ordre de stockage par défaut commence maintenant par les stockages persistants.
- **La compression est limitée à l’algorithme `lz`** : `gzip` n’a jamais été implémenté et le type de l’option est maintenant `algorithm?: 'lz'`.

### Retiré {#removed-1}
- La configuration morte `strategy` et le type inutilisé `StorageStrategy` (nettoyage des types).

## [2.6.1] - 2026-05-29 {#261---2026-05-29}

### Modifié {#changed-9}
- Version corrective de documentation : le README et le guide d’intégration pour l’IA couvrent maintenant les fonctionnalités natives de 2.6.0.
- Mises à jour correctives des dépendances de développement seulement ; aucun changement d’exécution ni d’API depuis 2.6.0.

## [2.6.0] - 2026-05-27 {#260---2026-05-27}

### Ajouté {#added-2}
- **Plusieurs stockages SQLite** : les options `database` et `table` sont maintenant respectées sur iOS et Android, et plusieurs stockages SQLite indépendants (fichiers de base et/ou tables distincts) ne se confondent plus dans une seule table physique. Utilisez des instances `defineStorage` séparées (ou une configuration `database`/`table` distincte) pour garder les stockages isolés.
- **Système de fichiers natif** : `FilesystemAdapter` fonctionne maintenant sur iOS et Android (il était jusque-là indisponible sur toutes les plateformes). Un fichier par clé dans le dossier de documents ou de fichiers de l’application (`strata_storage/`), avec l’enveloppe complète en JSON et des écritures atomiques ; `isAvailable()` renvoie maintenant `true`.
- **`size(true)`** : SQLite et le système de fichiers natifs renvoient maintenant le détail en octets `{ keys, values, metadata }` (l’option était ignorée et ne renvoyait que `{ total, count }`).

### Corrigé {#fixed-9}
- **Aller-retour des valeurs SQLite** : le `get` natif renvoie maintenant l’enveloppe `StorageValue` complète (`{ value, created, updated, expires, tags, metadata }`) au lieu d’un blob brut ; TTL, étiquettes et métadonnées survivent donc à un cycle écriture→lecture sur iOS et Android. Les lignes abîmées ou anciennes comptent comme absentes au lieu de lever une erreur.
- **Collision entre clés et fichiers temporaires** : les fichiers temporaires en cours vivent maintenant dans un sous-dossier réservé, et une clé dont le nom ressemble à un fichier temporaire (par exemple `"backup.tmp"`) n’est jamais sautée par `keys()`/`size()` ni supprimée à tort par `clear()`.
- **Cohérence de `size().total`** : les stockages natifs comptent maintenant les octets des clés dans `total`, comme les adaptateurs web.
- **Sûreté des liaisons SQLite sur iOS** : les liaisons de texte et de blob utilisent `SQLITE_TRANSIENT`, ce qui supprime un accès latent à de la mémoire libérée pour les tampons Swift temporaires.

### Modifié {#changed-10}
- **`androidx.security:security-crypto`** passe de `1.1.0-alpha06` → `1.1.0` (stable). L’API `EncryptedSharedPreferences` / `MasterKey` ne change pas.
- Le fichier de la base SQLite native vient maintenant de l’option `database` (par défaut `strata_storage` → `strata_storage.db`) ; les identifiants de table sont réduits à `[A-Za-z0-9_]`. Les valeurs stockées restent des paramètres liés.
- L’outillage du site web est passé à Yarn 4 (Corepack).

### Notes {#notes}
- Les changements natifs iOS/Android de cette version sont terminés et relus, mais demandent une vérification sur appareil ; suivez `docs/guides/platforms/device-verification.md`. Le fonctionnement web est validé par les contrôles de qualité (types + compilation + lint) ; le projet ne livre pas de tests automatisés.

## [2.5.0] - 2026-05-26 {#250---2026-05-26}

### Ajouté {#added-3}
- **Utilisation sans framework imposé ni provider** : `defineStorage()` renvoie une instance prête à l’emploi, à créer une fois et à utiliser partout, sans Provider ni injection de dépendances (à la manière de Zustand). `createStrataHooks(instance)` (React), `createStrataComposables(instance)` (Vue) et `provideStrata(instance)` (Angular) se lient à une instance créée ; les API Provider/Plugin/Service restent facultatives.
- **API synchrone** : `getSync`/`setSync`/`removeSync`/`hasSync`/`keysSync`/ `clearSync` pour les adaptateurs qui le permettent (memory, localStorage, sessionStorage, cookies, url). Les stockages uniquement asynchrones (indexedDB, cache, natifs) lèvent une erreur claire ; une écriture synchrone avec encrypt/compress aussi (ces opérations sont asynchrones).
- **Adaptateur d’état d’URL** (`URLAdapter`) : garde l’état dans la chaîne de requête (par défaut) ou le fragment, avec des événements de changement `popstate`/`hashchange`.
- **Reprise après incident** (le tout à la demande) : sommes de contrôle d’intégrité FNV-1a avec détection de corruption, écriture durable vérifiée par relecture, copie miroir vers des adaptateurs de secours avec réparation à la lecture, et `snapshot()`/`restore()` plus un `autoBackup` planifié.
- Des fonctions d’intégrité exportées (`computeChecksum`/`verifyChecksum`) et des classes d’erreur (par exemple `IntegrityError`) à utiliser avec `instanceof`.

### Corrigé {#fixed-10}
- **Les points d’entrée React/Vue/Angular sont maintenant vraiment compilés et livrés** : `strata-storage/react|vue|angular` pointaient vers des fichiers jamais compilés dans `dist/`, et chaque import de framework échouait.
- Les opérations à plusieurs adaptateurs (`keys`/`clear`/`size`/`subscribe` sans `storage` explicite) couvrent maintenant tous les adaptateurs enregistrés au lieu du seul adaptateur par défaut.
- La synchronisation entre onglets applique maintenant les changements reçus aux adaptateurs locaux memory/IndexedDB/cache (les messages étaient envoyés mais jamais appliqués).
- AES-CBC utilise maintenant un IV correct de 16 octets.
- Sécurité : protections contre la pollution de prototype dans la fusion profonde, l’import et la restauration, expressions régulières limitées contre le ReDoS, et cookies en `SameSite=Lax` + `Secure` automatique par défaut.
- Le plugin natif iOS s’enregistre maintenant auprès de Capacitor (il n’avait pas d’enregistrement et ne fonctionnait pas) ; méthodes natives manquantes ajoutées sur iOS et Android ; accessibilité du Keychain renforcée.

### Modifié {#changed-11}
- Toutes les sorties de diagnostic passent maintenant par un journal interne à niveaux (par défaut `warn`) ; la bibliothèque n’écrit plus par défaut dans la console du projet. À activer avec `new Strata({ debug: { enabled: true } })`.
- Dépendances passées aux dernières versions stables (dont TypeScript 6 et ESLint 10). L’instance par défaut s’initialise à la première utilisation : importer le paquet ne fait donc aucune entrée-sortie. Les contrôles actuels sont les types, la compilation, le lint et la CI ; le projet ne livre plus de tests automatisés.

## [2.4.1] - 2024-12-26 {#241---2024-12-26}

### Ajouté {#added-4}
- Exports d’intégration pour React, Vue et Angular
- Un README.md complet à la racine
- Documentation de référence complète (journal, dépannage, FAQ)
- Documentation manquante de fonctionnalités de l’API
- Politique des ressources SVG dans CLAUDE.md

### Corrigé {#fixed-11}
- Les exports de package.json comprennent maintenant les intégrations de frameworks
- Version de Node.js exigée alignée sur la documentation (18.0.0+)
- Liens cassés dans la documentation

### Modifié {#changed-12}
- Structure de la documentation revue pour mieux s’y retrouver
- Instructions d’installation améliorées

## [2.4.0] - 2024-12-20 {#240---2024-12-20}

### Ajouté {#added-5}
- Intégration d’un adaptateur Firebase
- Types TypeScript enrichis
- Structure de plugin Capacitor

### Modifié {#changed-13}
- Meilleur traitement des erreurs dans tous les adaptateurs
- Performance d’IndexedDB optimisée

### Corrigé {#fixed-12}
- Problèmes de synchronisation entre onglets dans Safari
- Cas limites de l’expiration TTL

## [2.3.0] - 2024-12-15 {#230---2024-12-15}

### Ajouté {#added-6}
- Moteur de requêtes avancé avec filtrage par étiquettes
- Outils de migration de données
- Configuration du seuil de compression
- Sérialisation personnalisée

### Modifié {#changed-14}
- Performance du chiffrement améliorée
- Meilleure gestion de la mémoire pour de grands volumes

### Corrigé {#fixed-13}
- Fuite de mémoire dans le système d’abonnement
- Cas limites du nettoyage TTL

## [2.2.0] - 2024-12-10 {#220---2024-12-10}

### Ajouté {#added-7}
- Synchronisation entre onglets
- Prise en charge de BroadcastChannel dans les navigateurs modernes
- Repli sur l’événement storage pour les navigateurs plus anciens

### Modifié {#changed-15}
- API d’abonnement enrichie
- Meilleur traitement des événements

### Corrigé {#fixed-14}
- Concurrence entre opérations simultanées
- Détection du quota en navigation privée

## [2.1.0] - 2024-12-05 {#210---2024-12-05}

### Ajouté {#added-8}
- Compression avec l’algorithme LZ-string
- Seuil de compression réglable
- Compression automatique des gros objets

### Modifié {#changed-16}
- Sérialisation et désérialisation optimisées
- Sûreté des types améliorée

### Corrigé {#fixed-15}
- Problèmes avec les valeurs null/undefined
- Traitement des références circulaires

## [2.0.0] - 2024-12-01 {#200---2024-12-01}

### Ajouté {#added-9}
- Réécriture complète sans aucune dépendance
- Mobile natif avec Capacitor
- Chiffrement avec l’API Web Crypto
- Prise en charge du TTL (durée de vie)
- Système à plusieurs adaptateurs de stockage

### Modifié {#changed-17}
- **INCOMPATIBLE** : nouvelle conception de l’API, plus cohérente
- **INCOMPATIBLE** : dépendance à @capacitor/preferences retirée
- **INCOMPATIBLE** : structure de configuration modifiée

### Retiré {#removed-2}
- Toutes les dépendances d’exécution externes

### Guide de migration {#migration-guide}
Voir [MIGRATION.md](../migration.md) pour les instructions détaillées de migration de v1.x à v2.x.

## [1.5.0] - 2024-11-15 {#150---2024-11-15}

### Ajouté {#added-10}
- Adaptateur de stockage par cookies
- Adaptateur Cache API
- Adaptateur FileSystem pour Capacitor

### Corrigé {#fixed-16}
- Gestion des transactions IndexedDB
- Détection de la navigation privée dans Safari

## [1.4.0] - 2024-11-01 {#140---2024-11-01}

### Ajouté {#added-11}
- Adaptateur SQLite pour les plateformes mobiles
- Stockage sécurisé avec Keychain (iOS) et EncryptedSharedPreferences (Android)
- Opérations par lot

### Modifié {#changed-18}
- Messages d’erreur améliorés
- Meilleurs types TypeScript

## [1.3.0] - 2024-10-15 {#130---2024-10-15}

### Ajouté {#added-12}
- Intégration des hooks React
- Composables Vue
- Services Angular

### Corrigé {#fixed-17}
- Problèmes de persistance de l’adaptateur mémoire
- Cas limites du repli localStorage

## [1.2.0] - 2024-10-01 {#120---2024-10-01}

### Ajouté {#added-13}
- Adaptateur IndexedDB avec une API à base de Promise
- Chaîne de repli automatique
- Détection de la disponibilité du stockage

### Modifié {#changed-19}
- Détection de la plateforme améliorée
- Traitement des erreurs amélioré

## [1.1.0] - 2024-09-15 {#110---2024-09-15}

### Ajouté {#added-14}
- Adaptateur SessionStorage
- Adaptateur de stockage en mémoire
- Validation de la configuration

### Corrigé {#fixed-18}
- Traitement du dépassement de quota de localStorage
- Cas limites de la sérialisation des types

## [1.0.0] - 2024-09-01 {#100---2024-09-01}

### Ajouté {#added-15}
- Première version
- Adaptateur localStorage de base
- Prise en charge de TypeScript
- Classe principale Strata
- Opérations simples get/set/remove/clear

## Numérotation des versions {#version-numbering}

- **Version majeure** (X.0.0) : changements incompatibles, changements d’API
- **Version mineure** (0.X.0) : nouvelles fonctionnalités, compatibles avec l’existant
- **Version corrective** (0.0.X) : corrections de bugs, compatibles avec l’existant

## Politique de prise en charge {#support-policy}

Seule la version majeure actuelle, 5.x, reçoit des publications : fonctionnalités, corrections et mises à jour de dépendances. Toutes les versions majeures précédentes sont fermées. Si vous en utilisez une, passez à la version actuelle avec le [guide de migration](../migration.md).

## Signaler un problème {#reporting-issues}

Vous avez trouvé un bug ou souhaitez une fonctionnalité ? [Écrivez-nous](https://stratastorage.aoneahsan.com/contact).

## Liens {#links}

- [Site web](https://stratastorage.aoneahsan.com)
- [Paquet npm](https://www.npmjs.com/package/strata-storage)
- [Documentation](https://stratastorage-docs.aoneahsan.com)
