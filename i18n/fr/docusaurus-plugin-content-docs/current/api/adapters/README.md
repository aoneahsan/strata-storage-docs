---
description: "Comparez les adaptateurs de Strata Storage : où chacun garde les valeurs, quelle plateforme les lit et les limites à vérifier avant d’en choisir un."
---

# Adaptateurs de stockage

Strata Storage présente les mêmes opérations clé/valeur devant différents stockages. L’adaptateur choisi détermine où vivent les valeurs et quelle plateforme peut les lire.

## Tableau des adaptateurs {#adapter-map}

| Adaptateur | Où il fonctionne | Ce qu’il stocke | Mise en place |
|---|---|---|---|
| [Memory](./web/memory.md) | Environnement JavaScript | Des valeurs temporaires, effacées au rechargement | Inclus dans le jeu web par défaut |
| [LocalStorage](./web/localstorage.md) | Page du navigateur | Des valeurs persistantes pour une origine | Inclus dans le jeu web par défaut |
| [SessionStorage](./web/sessionstorage.md) | Page du navigateur | Des valeurs pour la session d’un onglet | Inclus dans le jeu web par défaut |
| [IndexedDB](./web/indexeddb.md) | Page du navigateur | Des données clé/valeur persistantes | Inclus dans le jeu web par défaut |
| [Cookies](./web/cookies.md) | Page du navigateur | De petites valeurs dans les cookies du navigateur | Inclus dans le jeu web par défaut |
| [Cache](./web/cache.md) | Page du navigateur | Des données clé/valeur sérialisables en JSON, gardées par l’API Cache | Inclus dans le jeu web par défaut |
| [URL](./web/url.md) | Page du navigateur | Un petit état d’interface partageable, dans la requête ou le fragment | Enregistrez `URLAdapter` explicitement |
| [Preferences](./capacitor/preferences.md) | Capacitor iOS/Android | Les préférences natives de l’application | Enregistrez les adaptateurs Capacitor |
| [Secure](./capacitor/secure.md) | Capacitor iOS/Android | Des valeurs protégées par le Keychain ou le chiffrement d’Android Keystore | Enregistrez les adaptateurs Capacitor |
| [SQLite](./capacitor/sqlite.md) | Capacitor iOS/Android | Des données clé/valeur dans une base SQLite native | Enregistrez les adaptateurs Capacitor |
| [Filesystem](./capacitor/filesystem.md) | Capacitor iOS/Android | Un fichier JSON par clé | Enregistrez les adaptateurs Capacitor |

Les quotas du navigateur, les limites du stockage natif et la latence varient selon le navigateur, l’appareil, la taille des données et l’opération. Le tableau ne promet ni capacité ni performance. Testez le chemin de lecture sur chaque plateforme que vous livrez ; la [vérification sur appareil](../../guides/platforms/device-verification.md) reste nécessaire pour les adaptateurs natifs.

## Choisir un adaptateur {#choose-an-adapter}

`defineStorage()` enregistre le jeu standard du navigateur et s’initialise à la première opération. Sans option `storage` explicite, Strata essaie dans l’ordre les `defaultStorages` configurés et utilise le premier adaptateur enregistré et disponible. Il ne classe pas les adaptateurs par vitesse, fiabilité ou capacité.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'Working copy' });
const draft = await storage.get<{ title: string }>('draft');
```

Pour viser un adaptateur précis, donnez son nom. Une liste de repli est essayée dans l’ordre que vous choisissez :

```typescript
await storage.set('draft', { title: 'Working copy' }, { storage: 'indexedDB' });
await storage.set('session-note', 'editing', {
  storage: ['sessionStorage', 'memory'],
});
```

Enregistrez les adaptateurs natifs avant de choisir `preferences`, `secure`, `sqlite` ou `filesystem` :

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const nativeStorage = defineStorage();
await registerCapacitorAdapters(nativeStorage);
await nativeStorage.set('device-setting', 'on', { storage: 'preferences' });
```

L’exemple natif demande un environnement Capacitor et une vérification sur appareil. L’adaptateur Secure s’appuie sur les mécanismes de la plateforme, mais les options publiques de Strata ne demandent pas d’authentification biométrique et ne promettent pas de clés protégées par le matériel. Un test dans le navigateur ne prouve pas le comportement natif.

## Limite des capacités {#capability-boundary}

L’API Strata expose des opérations clé/valeur. Ses adaptateurs IndexedDB et SQLite utilisent leur moteur de stockage, mais Strata n’expose pas par `storage` les transactions, les index ni le SQL brut de la base native. Utilisez directement une API de la plateforme si vous en avez besoin. L’adaptateur Cache stocke des valeurs sérialisables, pas des objets `Request`/`Response` ni les caches de requêtes d’un service worker ; pour ces tâches, utilisez directement l’API Cache du navigateur.

`storage.getCapabilities(name)` indique les capacités déclarées d’un adaptateur une fois qu’il est enregistré. Ces indicateurs décrivent l’interface de l’adaptateur ; ils ne remplacent ni un contrôle de disponibilité à l’exécution ni un test écriture, lecture, relecture.

Pour écrire et enregistrer un adaptateur personnalisé, suivez le [guide des adaptateurs personnalisés](../../guides/advanced/custom-adapters.md). Pour les adaptateurs Firebase facultatifs, suivez le [guide Firebase](../../guides/platforms/firebase.md) et choisissez-les explicitement après la mise en place.
