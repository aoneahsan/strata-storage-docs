---
description: "Les réponses sur Strata Storage : environnements pris en charge, initialize(), valeurs et tailles possibles, chiffrement par défaut, appareils, migration."
---

# Questions fréquentes

## Que fournit Strata Storage ? {#what-does-strata-storage-provide}

Une seule API clé/valeur sur des adaptateurs navigateur et Capacitor. L’adaptateur choisi détermine la persistance et la disponibilité selon la plateforme. Le paquet principal n’a aucune dépendance d’exécution ; les intégrations React, Vue, Angular, Firebase et Capacitor ont des dépendances peer facultatives.

## Quels environnements sont pris en charge ? {#which-runtimes-are-supported}

L’instance navigateur standard enregistre memory, localStorage, sessionStorage, IndexedDB, les cookies et un adaptateur de valeurs JSON appuyé sur Cache. Les applications Capacitor iOS et Android peuvent enregistrer les adaptateurs Preferences, Secure, SQLite et Filesystem. React Native n’est pas pris en charge pour les adaptateurs natifs. Du code Node ou SSR ne peut pas supposer que les objets globaux du navigateur ou de Capacitor existent.

## Dois-je appeler `initialize()` ? {#do-i-call-initialize}

`defineStorage()` et le singleton `storage` de `strata-storage/default` enregistrent les adaptateurs web standards et s’initialisent à la première utilisation. Une instance `new Strata()` manuelle demande d’enregistrer des adaptateurs avant l’initialisation ou toute opération.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
```

## Quelles valeurs puis-je stocker ? {#what-values-can-i-store}

Des chaînes, nombres, booléens, tableaux, objets simples et `null` sérialisables en JSON. `undefined`, les fonctions, les symboles et les références circulaires ne sont pas pris en charge. Une `Date` devient une chaîne JSON ; reconstruisez une `Date` dans votre application s’il vous en faut une.

## Combien de données peut-on stocker ? {#how-much-fits}

Il n’y a pas de quota unique pour tout le paquet. La politique du navigateur, le mode de navigation, la taille des données et l’espace libre de l’appareil jouent sur les limites ; le stockage natif a ses propres contraintes. `maxSize` se règle pour l’adaptateur mémoire, mais ne réserve pas cette quantité de RAM. Traitez les échecs d’écriture et testez des valeurs représentatives sur chaque plateforme.

## Les données sont-elles chiffrées par défaut ? {#is-data-encrypted-by-default}

Non. Pour chiffrer une valeur, configurez le chiffrement sur l’instance et fournissez un mot de passe lors de l’écriture. Un drapeau `encrypt: true` sur une écriture, dans une instance sans chiffrement activé, ne crée pas de chiffreur. N’intégrez jamais un mot de passe fixe au JavaScript du navigateur. Le stockage natif Secure utilise le Keychain d’iOS ou le chiffrement d’Android Keystore après l’enregistrement Capacitor ; Strata n’expose pas d’exigence biométrique. Voir le [guide du chiffrement](../guides/features/encryption.md).

## Une écriture apparaît-elle sur tous les appareils ? {#does-one-write-appear-on-every-device}

Non. Les adaptateurs navigateur, iOS et Android stockent les valeurs localement. La synchronisation entre onglets peut avertir un autre onglet des changements pris en charge, mais ne crée pas de compte multi-appareils et ne départage pas des écritures simultanées. Firebase est une intégration facultative, avec sa propre mise en place et sa propre authentification.

## Puis-je interroger les clés ou les étiquettes de l’enveloppe ? {#can-i-query-wrapper-keys-or-tags}

`query()` teste les champs de chaque valeur décodée. Elle ne traite pas la clé de stockage ni les métadonnées de l’enveloppe de Strata comme des champs. Si une valeur contient `{ tags: ['work'], score: 80 }`, une condition possible est :

```typescript
const matches = await storage.query({
  tags: { $in: ['work'] },
  score: { $gte: 80 },
});
```

Utilisez `keys('prefix')` ou `keys(/^prefix/)` quand c’est sur le nom de la clé que vous devez filtrer.

## Comment migrer des données existantes ? {#how-do-i-migrate-existing-data}

Suivez le [guide de migration](../migration.md) pour le préfixe de clé et les changements d’adaptateurs de Strata. Une migration depuis une autre bibliothèque demande son propre lecteur d’anciennes données et un transfert lecture/écriture/lecture testé ; le guide n’en fournit pas pour chaque bibliothèque.

## Par où commencer ? {#where-do-i-start}

Installez le paquet, suivez le [démarrage rapide](../quick-start.md), puis choisissez un [adaptateur](../api/adapters/README.md). Les applications natives doivent suivre la [vérification sur appareil](../guides/platforms/device-verification.md).
