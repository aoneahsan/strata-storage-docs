---
description: "La référence de la classe Strata : defineStorage(), le singleton storage et new Strata(), puis chaque méthode avec ses paramètres, ses retours et ses limites."
---

# API de la classe Strata

La classe principale pour travailler avec Strata Storage.

## Créer une instance {#creating-an-instance}

Il y a trois façons d’obtenir une instance de stockage prête à l’emploi. La plupart des applications devraient utiliser `defineStorage()` ou le `storage` tout prêt de `strata-storage/default` : les deux enregistrent les adaptateurs web standard et s’initialisent à la première utilisation, donc vous n’avez jamais à appeler `initialize()` vous-même.

### `defineStorage(config?)` : recommandé {#definestorageconfig--recommended}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage'],
});
```

Renvoie une instance `Strata` prête à l’emploi, avec memory, `localStorage`, `sessionStorage`, IndexedDB, les cookies et l’API Cache déjà enregistrés : une entrée indépendante du framework, dans le style de Zustand. Créez-la une fois où vous voulez et importez-la partout ; aucun Provider n’est nécessaire. Elle s’initialise à la demande (chaque opération attend en interne qu’elle soit prête), donc vous pouvez appeler `get`/`set`/`subscribe` tout de suite.

### Le singleton `storage` par défaut {#default-storage-singleton}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('key', 'value'); // works immediately
```

Construit avec la même fabrique que `defineStorage()`. Son import ne fait aucune E/S : l’initialisation a lieu à la première utilisation. `ensureInitialized()` est exporté à côté si vous voulez forcer la préparation avant une série d’appels (c’est facultatif et idempotent).

### `new Strata(config?)` : manuel {#new-strataconfig--manual}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();
```

Utilisez directement le constructeur quand vous voulez choisir vous-même les adaptateurs enregistrés. `registerWebAdapters(strata)` est exporté pour enregistrer le même jeu web par défaut sur une instance personnalisée.

#### Paramètres {#parameters}

- `config` (facultatif) : l’objet de configuration. Voir [StrataConfig](./types.md#strataconfig). Les nouveaux champs de récupération de `2.5.0` (`integrity`, `durableWrites`, `mirror`, `autoBackup`) sont documentés dans [Récupération et intégrité](../features/recovery.md).

## Méthodes {#methods}

### initialize() {#initialize}

```typescript
async initialize(): Promise<void>
```

Initialise une instance explicitement. `defineStorage()` et le singleton exporté s’initialisent à la première utilisation ; une instance manuelle a besoin d’adaptateurs enregistrés avant de servir.

```typescript
import { Strata, registerWebAdapters } from 'strata-storage';

const storage = registerWebAdapters(new Strata());
await storage.initialize();
```

### get() {#get}

```typescript
async get<T = unknown>(key: string, options?: StorageOptions): Promise<T | null>
```

Récupère une valeur du stockage.

#### Paramètres {#parameters-1}
- `key` : la clé à récupérer
- `options` (facultatif) : les options de stockage

#### Retour {#returns}
La valeur stockée, ou `null` si elle est introuvable

#### Exemple {#example}
```typescript
// Simple get
const value = await storage.get('username');

// With type
const user = await storage.get<User>('currentUser');

// With options
const data = await storage.get('data', { 
  storage: 'indexedDB',
  skipDecryption: false 
});
```

### set() {#set}

```typescript
async set<T = unknown>(
  key: string, 
  value: T, 
  options?: StorageOptions
): Promise<void>
```

Stocke une valeur.

#### Paramètres {#parameters-2}
- `key` : la clé sous laquelle stocker
- `value` : la valeur à stocker
- `options` (facultatif) : les options de stockage

#### Exemple {#example-1}
```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('username', 'john_doe');

await storage.set('draft', { status: 'editing' }, {
  storage: 'indexedDB',
  ttl: 3_600_000,
});
```

Le stockage natif `secure` demande l’enregistrement des adaptateurs Capacitor. Le chiffrement et la compression demandent une instance configurée pour ces transformations ; voir les guides de [mise en place native](../../guides/platforms/capacitor.md), de [chiffrement](../features/encryption.md) et de [compression](../features/compression.md).

### remove() {#remove}

```typescript
async remove(key: string, options?: StorageOptions): Promise<void>
```

Supprime une valeur du stockage.

#### Paramètres {#parameters-3}
- `key` : la clé à supprimer
- `options` (facultatif) : les options de stockage

#### Exemple {#example-2}
```typescript
await storage.remove('tempData');
await storage.remove('draft', { storage: 'indexedDB' });
```

### has() {#has}

```typescript
async has(key: string, options?: StorageOptions): Promise<boolean>
```

Vérifie si une clé existe dans le stockage.

#### Paramètres {#parameters-4}
- `key` : la clé à vérifier
- `options` (facultatif) : les options de stockage

#### Retour {#returns-1}
`true` si la clé existe, `false` sinon

#### Exemple {#example-3}
```typescript
if (await storage.has('authToken')) {
  // User is authenticated
}
```

### clear() {#clear}

```typescript
async clear(options?: ClearOptions & StorageOptions): Promise<void>
```

Efface les données stockées.

#### Paramètres {#parameters-5}
- `options` (facultatif) : les options d’effacement et de stockage

#### Exemple {#example-4}
```typescript
// Clear all storage
await storage.clear();

// Clear specific storage
await storage.clear({ storage: 'localStorage' });

// Clear with filters (ClearOptions: storage, namespace, prefix, pattern, tags, olderThan, expiredOnly)
await storage.clear({
  prefix: 'temp_',                  // only keys starting with 'temp_'
  olderThan: Date.now() - 86400000  // and created over 24 hours ago
});
```

### keys() {#keys}

```typescript
async keys(
  pattern?: string | RegExp, 
  options?: StorageOptions
): Promise<string[]>
```

Obtient toutes les clés, avec un filtre facultatif par motif.

#### Paramètres {#parameters-6}
- `pattern` (facultatif) : une chaîne ou une RegExp pour filtrer les clés
- `options` (facultatif) : les options de stockage

#### Retour {#returns-2}
Le tableau des clés correspondantes

#### Exemple {#example-5}
```typescript
// Get all keys
const allKeys = await storage.keys();

// Filter by prefix
const userKeys = await storage.keys('user_');

// Filter by regex
const tempKeys = await storage.keys(/^temp_.*$/);
```

## API synchrone {#synchronous-api}

Pour le code d’interface qui doit lire ou écrire sans `await`, Strata propose les opérations de base en version synchrone. Ajouté dans `2.5.0`.

```typescript
getSync<T = unknown>(key: string, options?: StorageOptions): T | null
setSync<T = unknown>(key: string, value: T, options?: StorageOptions): void
removeSync(key: string, options?: StorageOptions): void
hasSync(key: string, options?: StorageOptions): boolean
keysSync(pattern?: string | RegExp, options?: StorageOptions): string[]
clearSync(options?: ClearOptions & StorageOptions): void
```

Elles ne fonctionnent qu’avec les adaptateurs synchrones : **`memory`, `localStorage`, `sessionStorage`, `cookies` et `url`**. Sans `storage` explicite, `keysSync`/`clearSync` couvrent tous les adaptateurs capables de travailler en synchrone. La recherche passe par le registre, donc les appels synchrones fonctionnent même avant la fin de l’`initialize()` asynchrone.

```typescript
storage.setSync('lastTab', 'inbox');
const tab = storage.getSync<string>('lastTab'); // 'inbox'
storage.setSync('filters', { status: 'open' }, { storage: 'localStorage', ttl: 60_000 });
storage.keysSync();      // string[] across memory/localStorage/sessionStorage/cookies/url
storage.clearSync();
```

### Contraintes {#constraints}

- Viser un adaptateur seulement asynchrone (`indexedDB`, `cache`, `sqlite`, `filesystem`, `secure`, `preferences`) lève une `StorageError` ; utilisez alors l’API asynchrone.
- `setSync` avec `{ encrypt: true }` ou `{ compress: true }` lève une erreur : le chiffrement et la compression sont asynchrones par nature. Utilisez `await storage.set(...)`.
- `getSync` sur une valeur stockée chiffrée ou compressée lève une erreur. Lisez-la avec `await storage.get(...)`.
- Le TTL, les étiquettes et les métadonnées sont pris en charge par l’API synchrone.

### importRawSync() {#importrawsync}

Reprend UNE entrée étrangère de `localStorage` / `sessionStorage`, désignée par sa clé physique exacte, sous une clé Strata, et supprime l’original. C’est le chemin de migration pour des données écrites par autre chose que cette bibliothèque (un `localStorage.setItem` brut, un store zustand d’avant Strata), que la migration implicite des anciennes clés ne reprend jamais, volontairement. Ajouté dans `3.1.0`.

```typescript
importRawSync(rawKey: string, key: string, options?: StorageOptions): string | null
```

```typescript
// Before: the app wrote localStorage.setItem('app-theme', 'dark') itself.
storage.importRawSync('app-theme', 'app-theme', { storage: 'localStorage' }); // 'dark'
storage.getSync<string>('app-theme', { storage: 'localStorage' });            // 'dark'
```

- La chaîne brute est gardée telle quelle (elle n’est pas analysée).
- Renvoie la chaîne reprise, ou `null` s’il n’y avait rien à reprendre ou si `key` contient déjà une valeur. Une valeur existante sous `key` l’emporte, et rien n’est déplacé.
- Seuls `localStorage` et `sessionStorage` peuvent importer. Tout autre adaptateur lève une `StorageError`.
- La source n’est supprimée qu’après la réussite de l’écriture à destination. Depuis `3.1.1`, quand `keyPrefix: false` donne la même clé physique à la source et à la destination, l’enveloppe qui vient d’être écrite est gardée (ISSUE-14).

### size() {#size}

```typescript
async size(detailed?: boolean): Promise<SizeInfo>
```

Obtient la taille du stockage.

#### Paramètres {#parameters-7}
- `detailed` (facultatif) : inclure le détail

#### Retour {#returns-3}
L’objet décrivant la taille

#### Exemple {#example-6}
```typescript
const size = await storage.size();
console.log(`Total: ${size.total} bytes, Items: ${size.count}`);

const detailed = await storage.size(true);
console.log('By storage:', detailed.byStorage);
```

### query() {#query}

```typescript
async query<T = unknown>(
  condition: QueryCondition,
  options?: StorageOptions & QueryOptions
): Promise<Array<{ key: string; value: T }>>
```

Interroge le stockage avec des conditions avancées. Les conditions comparent la **valeur décodée** par ses **noms de champ simples** (par exemple `{ age: { $gte: 18 } }`) ; les champs de l’enveloppe comme `key`, `tags`, `created` et `expires` ne sont **pas** interrogeables. Voir l’[API de requêtes](../features/query.md) pour le modèle complet et les opérateurs (`$eq $ne $gt $gte $lt $lte $in $nin $regex $exists $type $and $or $not`).

#### Paramètres {#parameters-8}
- `condition` : les conditions comparées à la valeur stockée
- `options` (facultatif) : les options de stockage et de requête (`sort`, `skip`, `limit`, `select`)

#### Retour {#returns-4}
Le tableau des paires clé-valeur correspondantes

#### Exemple {#example-7}
```typescript
// Query by a value field
const admins = await storage.query({
  role: 'admin'
});

// Range query on a value field
const adults = await storage.query({
  age: { $gte: 18 }
});

// Complex query — bare value fields + logical operators
const results = await storage.query({
  $and: [
    { status: 'active' },
    { score: { $gte: 10 } }
  ]
});
```

### subscribe() {#subscribe}

```typescript
subscribe(
  callback: SubscriptionCallback,
  options?: StorageOptions
): UnsubscribeFunction
```

S’abonne aux changements du stockage.

#### Paramètres {#parameters-9}
- `callback` : la fonction appelée à chaque changement
- `options` (facultatif) : les options de stockage

#### Retour {#returns-5}
La fonction pour se désabonner

#### Exemple {#example-8}
```typescript
const unsubscribe = storage.subscribe((change) => {
  console.log(`Key ${change.key} changed`);
  console.log('Old value:', change.oldValue);
  console.log('New value:', change.newValue);
});

// Later...
unsubscribe();
```

#### Quels stockages préviennent vraiment {#which-backends-actually-deliver}

Sans `options`, l’abonnement s’attache à chaque adaptateur enregistré **capable d’émettre des événements** : `memory`, `localStorage`, `sessionStorage` et `url`. `indexedDB`, `cookies` et `cache` n’ont pas de notification native et sont ignorés : un abonnement sans stockage précis entend donc moins de stockages qu’il n’y en a d’enregistrés. C’est le résultat voulu : un observateur qui entend tout ce qui peut parler.

Nommer explicitement un stockage non observable journalise un avertissement, car un abonnement qui ne peut jamais se déclencher n’est presque sûrement pas ce que vous vouliez :

```typescript
storage.subscribe(cb, { storage: 'indexedDB' });
// [strata-storage] subscribe: storage "indexedDB" does not support change events,
// so this subscription will never fire.
```

:::note Avant 2.9.0
La forme sans stockage précis **levait** `NotSupportedError: Operation 'subscribe' is not supported by indexedDB adapter`, parce que la diffusion n’ignorait pas les stockages incapables de s’abonner, et `indexedDB` est enregistré sur chaque instance par défaut. L’erreur remontait à travers ce qui créait l’abonnement et faisait souvent échouer le démarrage de l’application. Le contournement était de préciser `{ storage: 'localStorage' }` ; il marche toujours et reste plus précis quand un seul stockage compte.
:::

### export() {#export}

```typescript
async export(options?: ExportOptions): Promise<string>
```

Exporte les données stockées.

#### Paramètres {#parameters-10}
- `options` (facultatif) : les options d’exportation

#### Retour {#returns-6}
Les données exportées sous forme de chaîne

#### Exemple {#example-9}
```typescript
// Export all data
const backup = await storage.export();

// Export specific keys
const userData = await storage.export({
  keys: ['user', 'preferences', 'settings'],
  format: 'json',
  pretty: true
});
```

### import() {#import}

```typescript
async import(data: string, options?: ImportOptions): Promise<void>
```

Importe des données dans le stockage.

#### Paramètres {#parameters-11}
- `data` : les données à importer
- `options` (facultatif) : les options d’importation

#### Exemple {#example-10}
```typescript
// Import with overwrite
await storage.import(backupData, {
  format: 'json',
  overwrite: true
});

// Import with merge
await storage.import(partialData, {
  merge: 'shallow'
});
```

### snapshot() {#snapshot}

```typescript
async snapshot(options?: ExportOptions): Promise<string>
```

Crée une sauvegarde portable de toutes les données stockées, avec contrôle d’intégrité. Ajouté dans `2.5.0`. La chaîne renvoyée contient un manifeste (version, horodatage, somme de contrôle FNV-1a et l’export complet avec ses métadonnées), ce qui permet à [`restore()`](#restore) de détecter une sauvegarde corrompue. Associez-le à `config.autoBackup` pour des instantanés planifiés.

#### Retour {#returns-7}
Une chaîne JSON avec le manifeste, sa somme de contrôle et les données.

#### Exemple {#example-11}
```typescript
const backup = await storage.snapshot();
// Persist `backup` to a file, server, or another storage type.
```

### restore() {#restore}

```typescript
async restore(snapshot: string, options?: ImportOptions): Promise<void>
```

Restaure les données d’une chaîne [`snapshot()`](#snapshot). Ajouté dans `2.5.0`. Valide la somme de contrôle du manifeste et lève `IntegrityError` si la sauvegarde est corrompue. Une simple chaîne d’export (sans manifeste) est aussi acceptée et importée directement. Les données d’un instantané sont réécrites avec leur enveloppe complète, ce qui conserve le TTL, les étiquettes, les indicateurs de chiffrement et les sommes de contrôle.

#### Paramètres {#parameters-12}
- `snapshot` : une chaîne produite par `snapshot()` (ou une chaîne brute d’`export()`)
- `options` (facultatif) : les options d’importation

#### Exemple {#example-12}
```typescript
try {
  await storage.restore(backup);
} catch (error) {
  if (error instanceof IntegrityError) {
    // The backup is corrupted — checksum mismatch.
  }
}
```

Voir [Récupération et intégrité](../features/recovery.md) pour tous les outils de récupération (intégrité, écritures durables, copie miroir, sauvegarde automatique).

### getTTL() {#getttl}

```typescript
async getTTL(key: string, options?: StorageOptions): Promise<number | null>
```

Obtient la durée de vie restante d’une clé.

#### Paramètres {#parameters-13}
- `key` : la clé à vérifier
- `options` (facultatif) : les options de stockage

#### Retour {#returns-8}
Les millisecondes avant l’expiration, ou `null` sans TTL

#### Exemple {#example-13}
```typescript
const ttl = await storage.getTTL('sessionToken');
if (ttl && ttl < 60000) {
  // Token expires in less than 1 minute
  await refreshToken();
}
```

### extendTTL() {#extendttl}

```typescript
async extendTTL(
  key: string,
  extension: number,
  options?: StorageOptions
): Promise<void>
```

Prolonge le TTL d’une clé.

#### Paramètres {#parameters-14}
- `key` : la clé à prolonger
- `extension` : les millisecondes à ajouter au TTL actuel
- `options` (facultatif) : les options de stockage

#### Exemple {#example-14}
```typescript
// Extend by 1 hour
await storage.extendTTL('session', 3600000);
```

### persist() {#persist}

```typescript
async persist(key: string, options?: StorageOptions): Promise<void>
```

Rend une clé persistante (supprime son TTL).

#### Paramètres {#parameters-15}
- `key` : la clé à rendre persistante
- `options` (facultatif) : les options de stockage

#### Exemple {#example-15}
```typescript
await storage.persist('importantData');
```

### getExpiring() {#getexpiring}

```typescript
async getExpiring(
  timeWindow: number,
  options?: StorageOptions
): Promise<Array<{ key: string; expiresIn: number }>>
```

Obtient les éléments qui expirent dans un intervalle de temps.

#### Paramètres {#parameters-16}
- `timeWindow` : les millisecondes à regarder devant soi
- `options` (facultatif) : les options de stockage

#### Retour {#returns-9}
Le tableau des éléments qui expirent

#### Exemple {#example-16}
```typescript
// Get items expiring in next hour
const expiring = await storage.getExpiring(3600000);
for (const item of expiring) {
  console.log(`${item.key} expires in ${item.expiresIn}ms`);
}
```

### cleanupExpired() {#cleanupexpired}

```typescript
async cleanupExpired(options?: StorageOptions): Promise<number>
```

Lance à la main le nettoyage des éléments expirés.

#### Paramètres {#parameters-17}
- `options` (facultatif) : les options de stockage

#### Retour {#returns-10}
Le nombre d’éléments supprimés

#### Exemple {#example-17}
```typescript
const removed = await storage.cleanupExpired();
console.log(`Cleaned up ${removed} expired items`);
```

### generatePassword() {#generatepassword}

```typescript
generatePassword(length?: number): string
```

Génère un mot de passe aléatoire sûr.

#### Paramètres {#parameters-18}
- `length` (facultatif) : la longueur du mot de passe (par défaut : 32)

#### Retour {#returns-11}
Le mot de passe généré

#### Exemple {#example-18}
```typescript
const password = storage.generatePassword(16);
```

### hash() {#hash}

```typescript
async hash(data: string): Promise<string>
```

Calcule l’empreinte SHA-256 de données.

#### Paramètres {#parameters-19}
- `data` : les données à traiter

#### Retour {#returns-12}
L’empreinte en hexadécimal

#### Exemple {#example-19}
```typescript
const hash = await storage.hash('sensitive-data');
```

### getAvailableStorageTypes() {#getavailablestoragetypes}

```typescript
getAvailableStorageTypes(): StorageType[]
```

Obtient la liste des types de stockage disponibles.

#### Retour {#returns-13}
Le tableau des noms de types de stockage disponibles

#### Exemple {#example-20}
```typescript
const types = storage.getAvailableStorageTypes();
// ['indexedDB', 'localStorage', 'sessionStorage', 'memory']
```

### getCapabilities() {#getcapabilities}

```typescript
getCapabilities(storage?: StorageType): StorageCapabilities | Record<string, StorageCapabilities>
```

Obtient les capacités des adaptateurs de stockage.

#### Paramètres {#parameters-20}
- `storage` (facultatif) : un type de stockage précis

#### Retour {#returns-14}
L’objet des capacités, ou un Map de toutes les capacités

#### Exemple {#example-21}
```typescript
// Get specific adapter capabilities
const indexedDBCaps = storage.getCapabilities('indexedDB');

// Get all capabilities
const allCaps = storage.getCapabilities();
```

### close() {#close}

```typescript
async close(): Promise<void>
```

Ferme toutes les connexions de stockage et libère les ressources.

#### Exemple {#example-22}
```typescript
// Clean shutdown
await storage.close();
```

## Fonctions de fabrique {#factory-functions}

Ce sont des exports du module (pas des méthodes statiques de la classe).

### defineStorage() {#definestorage}

```typescript
function defineStorage(config?: StrataConfig): Strata
```

Crée une instance `Strata` avec les adaptateurs web standard déjà enregistrés. L’entrée recommandée ; voir [Créer une instance](#creating-an-instance).

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true, password: '…' } });
```

### registerWebAdapters() {#registerwebadapters}

```typescript
function registerWebAdapters(strata: Strata): Strata
```

Enregistre les adaptateurs memory, `localStorage`, `sessionStorage`, IndexedDB, cookies et API Cache sur une instance existante et la renvoie pour enchaîner. `defineStorage()` l’utilise en interne ; appelez-la directement pour ajouter le jeu web par défaut à un `new Strata(...)` que vous avez configuré vous-même.

### ensureInitialized() {#ensureinitialized}

```typescript
function ensureInitialized(): Promise<void>
```

Exporté par `strata-storage/default`. Force l’initialisation du singleton `storage` par défaut et attend qu’il soit prêt. Facultatif (chaque opération attend d’elle-même) et idempotent.

## Événements {#events}

La classe Strata émet des événements par le système d’abonnement :

- `set` - Quand une valeur est écrite
- `remove` - Quand une valeur est supprimée  
- `clear` - Quand le stockage est effacé
- `expire` - Quand un élément expire

## Traitement des erreurs {#error-handling}

Toutes les méthodes asynchrones peuvent lever des erreurs. Voir les [classes d’erreur](./errors.md) pour les détails.

```typescript
import { StorageError, QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData);
} catch (error) {
  if (error instanceof QuotaExceededError) {
    // Handle quota exceeded
  } else if (error instanceof StorageError) {
    // Handle other storage errors
  }
}
```

## Étapes suivantes {#next-steps}

- Découvrez les [options de stockage](./types.md#storageoptions)
- Parcourez les [adaptateurs de stockage](../adapters/README.md)
- Lisez la page du [traitement des erreurs](./errors.md)
