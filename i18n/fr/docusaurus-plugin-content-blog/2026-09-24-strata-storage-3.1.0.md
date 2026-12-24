---
slug: strata-storage-3-1-0
title: "Strata Storage 3.1.0"
date: 2026-09-24
description: "Strata Storage 3.1.0 ajoute importRawSync, qui reprend une entrée étrangère de localStorage ou sessionStorage au format de Strata, et ses corrections."
---

importRawSync reprend une entrée étrangère de localStorage ou sessionStorage ; les clés de sessionStorage ont de nouveau un préfixe (ISSUE-13).

<!-- truncate -->

## Ajouté {#added}

- **`importRawSync(rawKey, key, options)`** : reprend UNE entrée étrangère de `localStorage` / `sessionStorage`, désignée par sa clé physique exacte, dans une clé strata, et supprime l’original. C’est la voie de migration pour des données écrites par autre chose que cette bibliothèque (un store zustand d’avant strata, un `setItem` brut), que les voies implicites ne reprennent jamais, volontairement. La chaîne brute est gardée telle quelle ; une valeur déjà présente sous `key` l’emporte et rien n’est déplacé. Trouvé en faisant passer les 22 stores zustand de ZTools à strata.

## Corrigé {#fixed}

- **Les clés de `sessionStorage` n’avaient pas de préfixe** (ISSUE-13). 3.0.0 documentait les deux zones web comme écrites sous `strata:`, mais le constructeur de `SessionStorageAdapter` mettait son préfixe à `''` par défaut et écrasait la valeur commune. Il utilise maintenant `DEFAULT_WEB_KEY_PREFIX` ; les clés nues existantes migrent d’elles-mêmes à la lecture.

Historique complet : [le journal des modifications](/reference/changelog). Installation : `yarn add strata-storage@3.1.0`.

La [référence d’`importRawSync()`](/api/core/strata#importrawsync) donne la signature, la valeur de retour et les cas où elle renvoie `null`.
