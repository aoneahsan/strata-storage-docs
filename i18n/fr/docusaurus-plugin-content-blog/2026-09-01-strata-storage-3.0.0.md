---
slug: strata-storage-3-0-0
title: "Strata Storage 3.0.0"
date: 2026-09-01
description: "Strata Storage 3.0.0 met le préfixe strata: sur les clés localStorage et sessionStorage et déplace les clés 2.x à la lecture ; voici les étapes à suivre."
---

Les adaptateurs web préfixent maintenant leurs clés avec strata:, avec une migration automatique des données existantes.

<!-- truncate -->

**Changement incompatible : les adaptateurs web préfixent maintenant leurs clés avec `strata:`.** Une ligne rétablit l’ancien comportement, et les données existantes migrent d’elles-mêmes à la lecture ; mais lisez les notes de migration avant de mettre à jour, car un projet qui lit une clé physique hors de cette bibliothèque doit refuser le préfixe.

## Changements incompatibles {#breaking}

- **Les clés de `localStorage` et `sessionStorage` sont maintenant écrites sous `strata:`.** `DEFAULT_WEB_KEY_PREFIX` est exporté. Avant cette version, le préfixe par défaut était une chaîne vide : les clés de cette bibliothèque se trouvaient donc sans préfixe parmi celles de tous les autres scripts de l’origine. 2.9.0 rendait cela *sûr* (une clé n’est à nous que si sa valeur est une enveloppe `StorageValue`), et ceci le rend *ordonné* : nos clés se reconnaissent aussi à leur nom.
  - `cookies` ne change pas : leur préfixe par défaut était déjà `strata_`, et les déplacer casserait des cookies existants sans aucun gain.
  - `indexedDB` et `cache` possèdent un stockage nommé, `memory` possède son propre Map, et l’adaptateur URL préfixe déjà ses paramètres. Aucun ne peut entrer en collision avec les clés d’un autre script, donc aucun ne change.
  - `namespace` est un mécanisme distinct et n’est pas touché. La clé physique est `<keyPrefix><namespace>:<key>`.

## Ajouté {#added}

- **`keyPrefix`** : mettez `false` (ou `''`) pour le comportement d’avant 3.0, ou une chaîne pour votre propre préfixe. Un `adapters.localStorage.prefix` par adaptateur l’emporte toujours sur lui.
- **`migrateLegacyKeys`** (par défaut `true`) : reprend à la lecture les entrées sans préfixe d’avant 3.0.

## Migration {#migration}

**La plupart des projets n’ont rien à faire.** En cas d’absence sous `strata:<key>`, l’adaptateur cherche la clé nue `<key>` et, si la valeur est l’une des nôtres, la déplace sous le préfixe et la renvoie. Vos données restent accessibles.

Trois propriétés de cette migration, chacune vérifiée dans un navigateur :

- **Elle se fait clé par clé, à la lecture, jamais par un balayage global.** Un balayage reprendrait toutes les enveloppes sans préfixe de l’origine, y compris les clés d’une instance qui a refusé le préfixe ou d’une application voisine encore en 2.x.
- **Elle ne reprend jamais une valeur qui n’est pas à nous** ; c’est le contrôle d’enveloppe de 2.9.0 qui la rend sûre. Une clé `_cltk` placée exprès reste exactement où elle est.
- **Elle n’écrase jamais.** Une valeur déjà présente sous la clé préfixée l’emporte et l’ancienne entrée n’est pas touchée.

🔴 **Mettez `keyPrefix: false` si quelque chose hors de cette bibliothèque lit directement une clé physique** : un script de thème exécuté avant l’affichage et avant tout module, ou un journal qui lit son propre niveau. Ces lecteurs connaissent le nom exact de la clé, et un préfixe le change sous leurs pieds. La migration garde les *données* accessibles par cette bibliothèque ; elle ne peut pas corriger un lecteur au nom codé en dur.

```typescript
// Frozen physical key names, or an external reader — keep 2.x behaviour:
export const storage = defineStorage({ keyPrefix: false });
```

🔴 **Deux applications partagent une origine, l’une encore en 2.x :** mettez `migrateLegacyKeys: false` sur celle qui est à jour, pour qu’elle ne déplace pas des clés que l’autre lit encore. Mieux, donnez un `namespace` à chaque application ; elles étaient déjà en collision avant cette version.

## Corrigé {#fixed}

- **Un minuteur actif ne garde plus un processus Node en vie.** `setInterval` retient la boucle d’événements : un script court (une étape de build, un CLI, un préchauffage SSR) qui créait une instance ne se terminait donc jamais sans appeler aussi `close()`. Mesuré : un script qui faisait un `set`/`get` restait bloqué jusqu’à son arrêt forcé au bout de 120 s, et se termine maintenant tout de suite. Les trois minuteurs (TTL de l’adaptateur, nettoyage entre adaptateurs, sauvegarde automatique) passent par `unref` ; dans les navigateurs, cela n’a aucun effet.

Historique complet : [le journal des modifications](/reference/changelog). Installation : `yarn add strata-storage@3.0.0`.

Avant de mettre à jour, lisez [le préfixe des clés et la migration de 3.0.0](/configuration#key-prefix) : la page explique quand une ancienne clé est déplacée et comment garder une clé brute avec `keyPrefix: false`.
