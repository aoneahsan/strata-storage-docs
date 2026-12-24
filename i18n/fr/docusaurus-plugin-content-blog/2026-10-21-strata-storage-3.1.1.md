---
slug: strata-storage-3-1-1
title: "Strata Storage 3.1.1"
date: 2026-10-21
description: "Strata Storage 3.1.1 corrige les imports bruts sous la même clé : importer une entrée sous sa propre clé garde la valeur migrée (ISSUE-14)."
---

Les imports bruts sous la même clé gardent la valeur migrée (ISSUE-14).

<!-- truncate -->

## Corrigé {#fixed}

- **Les imports bruts sous la même clé gardent la valeur migrée** (ISSUE-14). Quand `keyPrefix: false` fait de la source brute et de la destination la même clé physique, `importRawSync` garde maintenant l’enveloppe Strata fraîchement écrite au lieu de la supprimer. Les imports entre clés distinctes ne suppriment toujours la source qu’après une écriture réussie.

Historique complet : [le journal des modifications](/reference/changelog). Installation : `yarn add strata-storage@3.1.1`.

La [référence d’`importRawSync()`](/api/core/strata#importrawsync) montre comment fonctionne un import brut, y compris le cas de la même clé que cette version corrige.
