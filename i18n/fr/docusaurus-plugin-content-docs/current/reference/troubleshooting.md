---
title: "Dépannage de Strata Storage"
topics: [troubleshooting, capacitor]
description: "Réglez les problèmes de Strata Storage : installation, dépendances peer, erreurs d’exécution, navigateur, iOS, Android, lenteur, données perdues, types."
---

# Dépannage

Les problèmes courants de Strata Storage et leurs solutions.

## Sommaire {#table-of-contents}

- [Problèmes d’installation](#installation-issues)
- [Erreurs d’exécution](#runtime-errors)
- [Problèmes propres à une plateforme](#platform-specific-issues)
- [Problèmes de performance](#performance-issues)
- [Problèmes de persistance des données](#data-persistence-issues)
- [Problèmes TypeScript](#typescript-issues)

## Problèmes d’installation {#installation-issues}

### Paquet introuvable {#package-not-found}

**Problème** : `npm install strata-storage` échoue avec une erreur de paquet introuvable.

**Solution** :
```bash
# Clear npm cache
npm cache clean --force

# Try installing again
npm install strata-storage

# Or use specific version
npm install strata-storage@latest
```

### Avertissements de dépendances peer {#peer-dependency-warnings}

**Problème** : des avertissements signalent des dépendances peer manquantes.

**Solution** : les dépendances peer sont facultatives. N’installez que ce qu’il vous faut :

```bash
# For React projects
npm install react

# For Vue projects
npm install vue

# For Angular projects
npm install @angular/core

# For Capacitor projects
npm install @capacitor/core
```

### Erreurs de compilation à l’installation {#build-errors-during-installation}

**Problème** : erreurs de compilation du module natif sur iOS/Android.

**Solution** :
```bash
# iOS: Update CocoaPods
cd ios && pod update && cd ..

# Android: Clean gradle cache
cd android && ./gradlew clean && cd ..

# Sync Capacitor
npx cap sync
```

## Erreurs d’exécution {#runtime-errors}

### « Storage not initialized » {#storage-not-initialized}

**Problème** : une instance `Strata` construite à la main n’a aucun adaptateur enregistré, ou l’adaptateur demandé est indisponible.

**Solution** : utilisez `defineStorage()` pour les adaptateurs web standards. Elle s’initialise à la première utilisation :

```typescript
import { defineStorage } from 'strata-storage';
const storage = defineStorage();

await storage.set('key', 'value');
```

### « Failed to get key … is not valid JSON » dans la console {#failed-to-get-key--is-not-valid-json-in-the-console}

**Symptôme.** À chaque chargement de page, un ou plusieurs de ces messages :

```
[strata-storage] Failed to get key _cltk from sessionStorage: SyntaxError: Unexpected token 's', "ts3hsf" is not valid JSON
[strata-storage] Failed to get key logger-level from localStorage: SyntaxError: Unexpected token 'w', "warn" is not valid JSON
```

**Corrigé dans 2.9.0 : mettez à jour.** `yarn up strata-storage` (ou `npm i strata-storage@latest`). Aucun changement de code et aucune migration : vos clés restent exactement où elles sont.

**Ce qui se passait.** `localStorage` et `sessionStorage` sont partagés avec tous les autres scripts de l’origine, et le préfixe de clé des adaptateurs web était vide avant 3.0.0 : le test de l’adaptateur sur le nom retenait donc toutes les clés de l’origine, y compris celles de tiers. Il analysait ensuite chacune comme du JSON et signalait l’échec au niveau `error`. `_cltk` est la clé de session de Microsoft Clarity ; le déclencheur est en général une balise d’analyse, pas votre code. Les projets qui envoient leur journal vers Sentry recevaient un rapport par clé étrangère et par balayage.

Deux autres conséquences, fermées par la même correction : `keys()` renvoyait des clés que la bibliothèque n’avait jamais écrites, et le balayage du TTL pouvait **supprimer** une clé étrangère dont le JSON portait par hasard un `expires` passé.

**Depuis 2.9.0**, un adaptateur ne considère une clé comme la sienne que si la valeur stockée est une enveloppe `StorageValue`. Les clés étrangères sont ignorées en silence : une valeur qui n’est pas à nous montre que la clé appartient à quelqu’un d’autre, ce n’est pas une erreur. Pour voir ce qui est ignoré :

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');
// [strata-storage] sessionStorage: skipping key "_cltk" — value is not readable as
// sessionStorage data (not written by this adapter).
```

**Si vous ne pouvez pas encore mettre à jour**, relevez le seuil du journal pour masquer les sorties `error` (`setLogLevel('silent')` ; attention, cela masque aussi les vraies erreurs), ou construisez `Strata` directement et n’enregistrez que les adaptateurs que vous utilisez. Ni l’un ni l’autre n’est nécessaire en 2.9.0.

### « Operation 'subscribe' is not supported by indexedDB adapter » {#operation-subscribe-is-not-supported-by-indexeddb-adapter}

**Symptôme.** `storage.subscribe(cb)` sans options lève une erreur et empêche souvent l’application de démarrer :

```
NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter
```

**Corrigé dans 2.9.0 : mettez à jour.** La forme sans portée s’adressait à tous les adaptateurs enregistrés, et `indexedDB`, `cookies` et `cache` ne peuvent pas émettre d’événements de changement : la forme documentée pour « écouter tous les adaptateurs » échouait donc sur toute instance par défaut. Les stockages non observables sont maintenant ignorés, et vous obtenez un abonnement à ceux qui savent parler.

**Contournement avant 2.9.0** (toujours valable, et plus précis si un seul stockage vous intéresse) :

```typescript
storage.subscribe(cb, { storage: 'localStorage' });
```

### QuotaExceededError {#quotaexceedederror}

**Problème** : le quota de stockage du navigateur est dépassé.

**Solution** : `localStorage` et `sessionStorage` contiennent environ 5 Mo par origine. Gardez les valeurs plus grandes dans IndexedDB, et retirez ce qui a expiré avant de réessayer :

```typescript
import { QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData, { storage: 'localStorage' });
} catch (error) {
  if (!(error instanceof QuotaExceededError)) throw error;
  await storage.cleanupExpired();
  await storage.set('data', largeData, { storage: 'indexedDB' });
}
```

### EncryptionError {#encryptionerror}

**Problème** : le chiffrement ou le déchiffrement échoue.

**Solution** :

```typescript
// Ensure encryption is properly configured
const storage = defineStorage({
  encryption: {
    enabled: true,
    password: 'your-password' // Use consistent password
  }
});

// Don't change password after storing encrypted data
// or you won't be able to decrypt it
```

### StorageNotAvailableError {#storagenotavailableerror}

**Problème** : l’adaptateur de stockage demandé n’est pas disponible.

**Solution** :

```typescript
// Check available storage types first
const storage = defineStorage();

const available = storage.getAvailableStorageTypes();
console.log('Available:', available);

// Use available storage type
if (available.includes('indexedDB')) {
  await storage.set('key', 'value', { storage: 'indexedDB' });
} else {
  // Fallback to default
  await storage.set('key', 'value');
}
```

## Problèmes propres à une plateforme {#platform-specific-issues}

### Navigateurs web {#web-browser-issues}

#### Navigation privée {#privateincognito-mode}

**Problème** : le stockage ne fonctionne pas en navigation privée.

**Solution** : utilisez l’adaptateur mémoire en repli :

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage', 'indexedDB', 'memory']
});
```

#### localStorage désactivé dans Safari {#safari-localstorage-disabled}

**Problème** : localStorage est désactivé dans les réglages de confidentialité de Safari.

**Solution** : le repli automatique est intégré, ou configurez-le à la main :

```typescript
const storage = defineStorage({
  defaultStorages: ['indexedDB', 'memory'] // Skip localStorage
});
```

#### Accès depuis une autre origine {#cross-origin-issues}

**Problème** : impossible d’accéder au stockage depuis une autre origine.

**Solution** : le navigateur sépare le stockage de chaque origine. Transmettez la valeur avec `postMessage`, nommez l’origine à laquelle vous écrivez et vérifiez l’origine de ce que vous recevez :

```typescript
// In the iframe
window.parent.postMessage({ theme: 'dark' }, 'https://app.example.com');

// In the parent
window.addEventListener('message', async (event) => {
  if (event.origin !== 'https://widget.example.com') return;
  await storage.set('theme', event.data.theme);
});
```

### Problèmes sur iOS {#ios-issues}

#### La lecture du Keychain échoue après un redémarrage {#keychain-read-fails-after-a-restart}

**Problème** : l’adaptateur `secure` lève `StorageReadError` sur iOS.

**Solution** : les éléments du Keychain ne peuvent pas être lus tant que l’appareil n’a pas été déverrouillé une fois après un redémarrage. Si votre application tourne en arrière-plan, réessayez quand elle revient au premier plan. Ne traitez pas l’erreur comme « rien n’est stocké ». Strata ne demande pas l’autorisation Face ID : `Info.plist` n’a donc besoin d’aucune entrée pour cela.

#### Données perdues après une mise à jour de l’application {#data-lost-after-app-update}

**Problème** : des données disparaissent après la mise à jour de l’application.

**Solution** : le système peut effacer les valeurs gardées dans le stockage propre à la WebView. Dans une application native, gardez dans un adaptateur natif ce qui doit durer :

```typescript
await storage.set('key', 'value', { storage: 'preferences' });
```

#### La base SQLite ne s’ouvre pas {#sqlite-database-cant-be-opened}

**Problème** : impossible de créer la base SQLite ou d’y accéder.

**Solution** : Strata crée la base dans le dossier de documents de l’application : il n’y a pas de chemin à régler. Lancez `npx cap sync`, recompilez l’application et lisez le message natif dans l’erreur.

### Problèmes sur Android {#android-issues}

#### Le chiffrement des SharedPreferences échoue {#sharedpreferences-encryption-fails}

**Problème** : l’adaptateur `secure` lève une erreur.

**Solution** : Strata Storage 5.x demande l’API Android 26 ou plus récente. Vérifiez la version d’Android de l’appareil et le `minSdk` fusionné, puis examinez l’exception native de l’adaptateur secure. Ne réessayez pas des données sensibles avec un adaptateur non chiffré.

Une `StorageReadError` disant que les données ont été chiffrées avec une clé qui n’est « pas sur cet appareil » signifie que les données de l’application viennent d’une sauvegarde restaurée ; Android ne sauvegarde jamais la clé. Appelez `await storage.clear({ storage: 'secure' })`, puis demandez à la personne de se reconnecter.

#### Base SQLite verrouillée {#sqlite-database-locked}

**Problème** : erreur de base de données verrouillée.

**Solution** : créez une seule instance et importez-la partout où vous en avez besoin :

```typescript
// storage.ts
export const storage = defineStorage();
```

## Problèmes de performance {#performance-issues}

### Écritures lentes {#slow-writes}

**Problème** : l’écriture des données est lente.

**Solution** : lancez ensemble les écritures indépendantes, et désactivez la compression pour les petites valeurs :

```typescript
await Promise.all([
  storage.set('key1', 'value1'),
  storage.set('key2', 'value2'),
  storage.set('key3', 'value3')
]);

await storage.set('small', 'value', { compress: false });
```

### Lectures lentes {#slow-reads}

**Problème** : la lecture des données est lente.

**Solution** : lisez ensemble les clés indépendantes, et gardez dans l’état de votre application une valeur que vous lisez souvent. Une requête lit tous les enregistrements du stockage : utilisez donc `get()` quand vous connaissez la clé :

```typescript
const values = await Promise.all(
  ['key1', 'key2', 'key3'].map((key) => storage.get(key))
);
```

### Forte utilisation de la mémoire {#high-memory-usage}

**Problème** : l’application utilise trop de mémoire.

**Solution** : donnez à l’adaptateur mémoire une limite en octets, et gardez les grandes valeurs dans IndexedDB ou SQLite :

```typescript
const storage = defineStorage({
  adapters: { memory: { maxSize: 5 * 1024 * 1024 } }
});

await storage.set('large', bigData, { storage: 'indexedDB' });
```

## Problèmes de persistance des données {#data-persistence-issues}

### Données non conservées {#data-not-persisting}

**Problème** : les données disparaissent au rechargement de la page.

**Solution** :

```typescript
// Don't use sessionStorage or memory for persistent data
await storage.set('key', 'value', {
  storage: 'localStorage' // Persists across sessions
});

// Or use default (picks best persistent storage)
await storage.set('key', 'value');
```

### Données perdues après une mise à jour du navigateur {#data-lost-after-browser-update}

**Problème** : une mise à jour du navigateur efface le stockage.

**Solution** : utilisez plusieurs emplacements de stockage :

```typescript
// Store in both localStorage and IndexedDB
await storage.set('important', value, { storage: 'localStorage' });
await storage.set('important', value, { storage: 'indexedDB' });

// Implement backup
async function backupData() {
  const keys = await storage.keys(undefined, { storage: 'indexedDB' });
  const data = Object.fromEntries(await Promise.all(
    keys.map(async (key) => [key, await storage.get(key, { storage: 'indexedDB' })])
  ));
  return data; // Encrypt and transfer through your own authenticated backup API.
}
```

### Le TTL ne fait pas expirer les données {#ttl-not-expiring-data}

**Problème** : les données ne sont pas retirées automatiquement après le TTL.

**Solution** : vérifiez que le nettoyage du TTL est activé :

```typescript
const storage = defineStorage({
  ttl: {
    autoCleanup: true,
    cleanupInterval: 60000 // Check every minute
  }
});

// Verify TTL is set correctly
await storage.set('temp', 'value', {
  ttl: 5000 // 5 seconds
});

// Wait and check
setTimeout(async () => {
  const value = await storage.get('temp'); // Should be null
  console.log(value);
}, 6000);
```

## Problèmes TypeScript {#typescript-issues}

### Erreurs de types {#type-errors}

**Problème** : erreurs de types TypeScript.

**Solution** :

```typescript
// Use generic types
interface User {
  id: number;
  name: string;
}

const storage = defineStorage();

// Type-safe operations
await storage.set<User>('user', { id: 1, name: 'John' });
const user = await storage.get<User>('user');

// user is typed as User | null
if (user) {
  console.log(user.name); // Type-safe
}
```

### Définitions de types manquantes {#missing-type-definitions}

**Problème** : erreurs d’import ou types manquants.

**Solution** :

```typescript
// Ensure types are imported correctly
import { defineStorage, type StrataConfig } from 'strata-storage';

// Or use namespace imports
import * as StrataStorage from 'strata-storage';
const storage = StrataStorage.defineStorage();
```

### Types des intégrations de frameworks {#framework-integration-types}

**Problème** : erreurs de types dans React/Vue/Angular.

**Solution** :

```typescript
// React
import { useStorage } from 'strata-storage/react';

function MyComponent() {
  const [value, setValue, loading] = useStorage<string>('key');
  // value is typed as string | null
}

// Vue
import { useStorage } from 'strata-storage/vue';

interface MyData {
  value: string;
}

const { value, loading } = useStorage<MyData>('key');
// value is Ref<MyData | null>
```

## Le problème persiste ? {#still-having-issues}

Si vous rencontrez encore des difficultés :

1. **Consultez la FAQ** : [FAQ](./faq.md)
2. **Parcourez la documentation** : [Documentation](https://stratastorage-docs.aoneahsan.com)
3. **Activez le mode debug** :
   ```typescript
   const storage = defineStorage({
     debug: { enabled: true, verbosity: 'verbose' }
   });
   ```
4. **Écrivez-nous** : [Signaler un problème](https://stratastorage.aoneahsan.com/contact)

Dans votre signalement, indiquez :
- La version de Strata Storage
- La plateforme (web/iOS/Android)
- La version du navigateur ou du système
- Un code minimal qui reproduit le problème
- Les messages d’erreur et les traces d’appels
- Ce que vous avez déjà essayé

## Obtenir de l’aide {#getting-help}

- **Contact / signaler un problème** : [stratastorage.aoneahsan.com/contact](https://stratastorage.aoneahsan.com/contact)
- **Documentation** : [stratastorage-docs.aoneahsan.com](https://stratastorage-docs.aoneahsan.com)
- **E-mail** : aoneahsan@gmail.com
