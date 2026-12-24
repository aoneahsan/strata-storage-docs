---
title: "Vérification du stockage natif sur appareil"
topics: [capacitor, ios, android, testing]
description: "Vérifiez les adaptateurs natifs de Strata Storage dans une application iOS ou Android installée : Capacitor 9, synchronisation, écriture et redémarrage."
---

# Vérifier le stockage natif sur un appareil

> **Pour qui :** l’auteur du paquet (ou un contributeur qui dispose de Xcode et d’Android Studio).
>
> **But :** les contrôles de qualité (types + build + lint) couvrent la couche JS/TS mais n’atteignent pas le pont natif. Tout changement du code Swift d’iOS ou Java d’Android doit être vérifié à la main, dans un simulateur ou sur un vrai appareil. Ce guide donne les étapes exactes et les résultats attendus pour que rien ne soit oublié.
>
> **Couvre 5.x :** un hôte Capacitor 9 avec l’API Android 26 ou plus récente et le SDK de compilation 37, ou iOS 16 ou plus récent.

---

## Sommaire {#contents}

1. [Pourquoi la vérification native ne peut pas être automatisée](#1-why-native-verification-cannot-be-automated)
2. [Préparer l’application hôte](#2-host-app-setup)
3. [Grille de tests](#3-test-matrix)
   - [3.1 Preferences (UserDefaults / SharedPreferences)](#31-preferences-userdefaults--sharedpreferences)
   - [3.2 Secure (Keychain / Android Keystore)](#32-secure-keychain--android-keystore)
   - [3.3 SQLite](#33-sqlite)
   - [3.4 Filesystem](#34-filesystem)
   - [3.5 `isAvailable` par type de stockage](#35-isavailable-per-storage-type)
4. [Liste attendu / obtenu](#4-expected-vs-actual-checklist)
5. [Dépannage](#5-troubleshooting)

---

## 1. Pourquoi la vérification native ne peut pas être automatisée {#1-why-native-verification-cannot-be-automated}

Le pont Capacitor sérialise chaque appel JavaScript vers une méthode native enregistrée dans `StrataStoragePlugin.m`. Dans tout environnement web ou Node, `isCapacitor()` renvoie `false` et chaque appel `StrataStorage.*` passe par le repli web : il n’existe aucun moyen de démarrer iOS ou Android hors d’un vrai appareil ou d’un simulateur.

Quatre choses ne peuvent donc pas être vérifiées hors d’un vrai appareil :

- **Plusieurs stockages SQLite** : deux instances `SqliteAdapter` avec des valeurs `database`/`table` différentes produisent-elles des tables physiquement séparées sur le disque ?
- **Forme de la valeur relue** : le `get` natif renvoie-t-il l’enveloppe `StorageValue` complète (avec `created`, `updated`, `expires`, `tags`, `metadata`) et pas seulement la valeur intérieure ?
- **`size(true)`** : le côté natif remplit-il le détail en octets `detailed.keys / values / metadata` ?
- **Filesystem** : les lectures et écritures arrivent-elles vraiment dans le dossier de documents de l’application, sur les deux plateformes ?

La macro CAP_PLUGIN de `StrataStoragePlugin.m` est le point d’enregistrement : si une méthode manque dans cette liste, chaque appel JS renvoie `undefined` sans rien dire. Vérifiez d’abord cette liste dès qu’une méthode semble indisponible.

---

## 2. Préparer l’application hôte {#2-host-app-setup}

Il vous faut une application Capacitor avec `strata-storage` comme dépendance locale. L’application de démonstration dans `example-apps/demo-app/` est le choix de référence. Si vous préférez une application d’essai vierge, les étapes ci-dessous en créent une à partir de rien.

### 2.1 Créer (ou réutiliser) une application hôte Capacitor {#21-create-or-reuse-a-capacitor-host-app}

```bash
# Option A — use the existing demo app
cd /path/to/strata-storage/example-apps/demo-app
yarn install

# Option B — create a minimal host from scratch
mkdir strata-verify && cd strata-verify
yarn init -y
yarn add @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init StrataVerify com.example.strataverify --web-dir dist
```

### 2.2 Pointer vers votre version locale de strata-storage {#22-point-to-your-local-build-of-strata-storage}

Compilez d’abord le paquet, puis utilisez une référence `file:` pour que l’application hôte voie exactement votre code natif.

```bash
# From the strata-storage root
yarn build

# In your host app's package.json, add:
# "strata-storage": "file:../../"   (adjust the relative path)
yarn install
```

### 2.3 Ajouter les plateformes natives (à sauter si elles existent déjà) {#23-add-native-platforms-skip-if-they-already-exist}

```bash
npx cap add ios
npx cap add android
```

### 2.4 Synchroniser {#24-sync}

Synchronisez à chaque fois que vous recompilez `strata-storage` ou touchez à un fichier natif.

```bash
npx cap sync ios
npx cap sync android
```

`cap sync` copie le bundle JS compilé et le plugin natif dans les projets Xcode et Gradle. Il n’installe pas CocoaPods.

### 2.5 iOS : CocoaPods / SPM {#25-ios--cocoapods--spm}

```bash
cd ios/App
pod install
cd ../..
```

Si le projet utilise Swift Package Manager au lieu de CocoaPods, ouvrez `ios/App/App.xcodeproj` dans Xcode, allez dans **File > Packages > Resolve Package Versions** et attendez la fin de la résolution.

Avec CocoaPods, ouvrez l’espace de travail, jamais le `.xcodeproj` :

```bash
npx cap open ios
# or, with CocoaPods: open ios/App/App.xcworkspace
```

Choisissez un simulateur ou un appareil connecté dans la barre d’outils de Xcode, puis appuyez sur **Run** (⌘R).

### 2.6 Android : synchronisation Gradle {#26-android--gradle-sync}

```bash
npx cap open android
```

Android Studio s’ouvre. Attendez la fin de **Gradle sync** (barre de progression en bas). En cas d’échec, essayez **Build > Sync Project with Gradle Files** et lisez les erreurs dans le panneau **Build**.

Choisissez un émulateur ou un appareil connecté dans la liste des appareils, puis appuyez sur **Run** (le triangle vert).

### 2.7 Brancher le script de test dans l’application {#27-plumbing-the-test-script-into-the-app}

Le plus simple est d’ajouter dans l’application hôte un bouton qui appelle une fonction `runStorageTests()` et affiche les résultats dans un élément `<pre>` visible ou dans le journal natif. Les extraits du §3 sont des fonctions asynchrones autonomes que ce bouton peut appeler. Utilisez `console.log` (visible dans la console d’appareil de Xcode et dans `adb logcat`) pour noter les succès et les échecs pendant que vous suivez la grille.

---

## 3. Grille de tests {#3-test-matrix}

Tous les extraits utilisent `defineStorage()` de `strata-storage`. Importez-la en haut de votre fichier de test :

```typescript
import { defineStorage } from 'strata-storage';
import { PreferencesAdapter } from 'strata-storage/capacitor';
import { SecureAdapter } from 'strata-storage/capacitor';
import { SqliteAdapter } from 'strata-storage/capacitor';
import { FilesystemAdapter } from 'strata-storage/capacitor';
```

Chaque section est indépendante. Vous pouvez les lancer séparément et dans n’importe quel ordre.

---

### 3.1 Preferences (UserDefaults / SharedPreferences) {#31-preferences-userdefaults--sharedpreferences}

**Support natif :** `NSUserDefaults` sur iOS, `SharedPreferences` sur Android. Les données survivent aux redémarrages de l’application mais ne sont pas chiffrées. N’y stockez ni jetons ni identifiants.

```typescript
async function testPreferences() {
  const storage = defineStorage({
    defaultStorages: ['preferences'],
  });
  storage.registerAdapter(new PreferencesAdapter());
  await storage.refreshAdapters();

  // --- set / get round-trip ---
  await storage.set('pref_test_key', 'hello-native', { storage: 'preferences' });
  const got = await storage.get<string>('pref_test_key', { storage: 'preferences' });
  console.assert(got === 'hello-native', 'FAIL preferences: get after set');

  // --- keys ---
  await storage.set('pref_key_a', 1, { storage: 'preferences' });
  await storage.set('pref_key_b', 2, { storage: 'preferences' });
  const keys = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(keys.includes('pref_test_key'), 'FAIL preferences: keys missing pref_test_key');
  console.assert(keys.includes('pref_key_a'), 'FAIL preferences: keys missing pref_key_a');

  // --- remove ---
  await storage.remove('pref_key_a', { storage: 'preferences' });
  const afterRemove = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(!afterRemove.includes('pref_key_a'), 'FAIL preferences: key still present after remove');

  // --- clear ---
  await storage.clear({ storage: 'preferences' });
  const afterClear = await storage.keys(undefined, { storage: 'preferences' });
  console.assert(afterClear.length === 0, 'FAIL preferences: keys not empty after clear');

  console.log('PASS preferences');
}
```

**Résultats attendus :**

| Étape | Attendu |
|------|----------|
| `get` après `set` | Renvoie `'hello-native'` (une chaîne, pas null) |
| `keys` | Le tableau contient les deux clés écrites |
| `keys` après `remove` | `pref_key_a` absente ; les autres clés présentes |
| `keys` après `clear` | Tableau vide `[]` |

**Contrôle de persistance :** arrêtez complètement l’application (balayez-la sur iOS, arrêt forcé sur Android), relancez-la et appelez `storage.get('pref_test_key', { storage: 'preferences' })` avant d’appeler `clear`. L’appel doit encore renvoyer `'hello-native'`.

---

### 3.2 Secure (Keychain / Android Keystore) {#32-secure-keychain--android-keystore}

**Support natif :** Keychain sur iOS (`SecItemAdd`/`SecItemCopyMatching`) ; AES-256-GCM sur Android, avec des clés générées dans Android Keystore. Votre application ne fournit aucune clé.

**Note pour Android :** Strata Storage 5.x se compile avec l’API 37. Si la synchronisation Gradle échoue, vérifiez l’outillage Capacitor 9 et le SDK de compilation de l’application hôte avant de relancer **File > Sync Project with Gradle Files** dans Android Studio.

```typescript
async function testSecure() {
  const storage = defineStorage({
    defaultStorages: ['secure'],
  });
  storage.registerAdapter(new SecureAdapter());
  await storage.refreshAdapters();

  const secret = 'super-secret-token-abc123';
  await storage.set('secure_token', secret, { storage: 'secure' });

  // --- basic round-trip ---
  const got = await storage.get<string>('secure_token', { storage: 'secure' });
  console.assert(got === secret, 'FAIL secure: get after set');

  // --- keys and remove ---
  const keys = await storage.keys(undefined, { storage: 'secure' });
  console.assert(keys.includes('secure_token'), 'FAIL secure: key missing from keys()');

  await storage.remove('secure_token', { storage: 'secure' });
  const gone = await storage.get<string>('secure_token', { storage: 'secure' });
  console.assert(gone === null, 'FAIL secure: key still readable after remove');

  console.log('PASS secure');
}
```

**Persistance après un redémarrage de l’application :** c’est la propriété la plus importante de l’adaptateur Secure. Après avoir appelé `set`, forcez l’arrêt de l’application et relancez-la. Ensuite :

```typescript
// Run this in isolation AFTER relaunching the app — do NOT call clear() before restarting
const storage = defineStorage({
  defaultStorages: ['secure'],
});
storage.registerAdapter(new SecureAdapter());
await storage.refreshAdapters();
const token = await storage.get<string>('secure_token', { storage: 'secure' });
console.assert(token === 'super-secret-token-abc123', 'FAIL secure: not persisted across restart');
console.log('PASS secure persistence');
```

**Résultats attendus :**

| Étape | Attendu |
|------|----------|
| `get` après `set` | Renvoie exactement la chaîne secrète |
| `keys` | Contient `'secure_token'` |
| `get` après `remove` | Renvoie `null` |
| `get` après un redémarrage de l’application | Renvoie exactement la chaîne secrète (Keychain / Android Keystore a survécu au redémarrage) |

#### 3.2b Android : mise à niveau depuis 4.x {#32b-android-upgrading-from-4x}

La version 4.x gardait les valeurs sécurisées dans `EncryptedSharedPreferences` de Jetpack. 5.x les garde dans son propre fichier, chiffré avec des clés d’Android Keystore, et déplace chaque ancienne valeur à sa première lecture.

1. Installez une version de l’application hôte qui utilise `strata-storage@4.0.1` et écrivez `secure_token` avec l’extrait ci-dessus.
2. Installez par-dessus une version qui utilise 5.x. Ne désinstallez pas entre les deux, car cela supprime les données.
3. Lisez `secure_token`. L’appel doit renvoyer le même secret.
4. Forcez l’arrêt de l’application, rouvrez-la et relisez. La valeur vient maintenant du nouveau fichier.

#### 3.2c Android : après une restauration {#32c-android-after-a-restore}

Une sauvegarde peut ramener le fichier chiffré, mais jamais sa clé. Lisez une valeur sécurisée dans l’installation restaurée : `get()` doit être rejeté avec `StorageReadError` (`code: 'STORAGE_READ_FAILED'`). Un `null` voudrait dire ici « rien n’est stocké », ce qui est faux.

---

### 3.3 SQLite {#33-sqlite}

Quatre choses à vérifier : (a) l’enveloppe `StorageValue` complète survit à un aller-retour, (b) l’expiration TTL renvoie null après l’échéance, (c) deux instances d’adaptateur avec des `database`/`table` différents ne partagent pas de données, et (d) `size(true)` renvoie le détail `detailed`.

#### 3.3a Aller-retour d’une valeur avec étiquettes, TTL et métadonnées {#33a-value-round-trip-with-tags-ttl-and-metadata}

```typescript
async function testSqliteRoundTrip() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  const payload = {
    userId: 'u_001',
    profile: { name: 'Alice', role: 'admin' },
    scores: [10, 20, 30],
  };

  await storage.set('rt_test', payload, {
    storage: 'sqlite',
    tags: ['user', 'profile'],
    expireAt: Date.now() + 60_000,          // 60 s from now
    metadata: { source: 'verify-run' },
  });

  const wrapper = await sqlite.get<typeof payload>('rt_test');

  // Shape assertions — these all fail if native returns a bare value instead of the wrapper
  console.assert(wrapper !== null, 'FAIL sqlite round-trip: get returned null');
  console.assert(typeof wrapper?.created === 'number', 'FAIL sqlite round-trip: created missing');
  console.assert(typeof wrapper?.updated === 'number', 'FAIL sqlite round-trip: updated missing');
  console.assert(typeof wrapper?.expires === 'number', 'FAIL sqlite round-trip: expires missing');
  console.assert(Array.isArray(wrapper?.tags), 'FAIL sqlite round-trip: tags not an array');
  console.assert(wrapper?.tags?.includes('profile'), 'FAIL sqlite round-trip: tag "profile" missing');
  console.assert(wrapper?.metadata?.source === 'verify-run', 'FAIL sqlite round-trip: metadata wrong');

  // Value shape
  console.assert(wrapper?.value?.userId === 'u_001', 'FAIL sqlite round-trip: value.userId wrong');
  console.assert(wrapper?.value?.scores?.length === 3, 'FAIL sqlite round-trip: value.scores length wrong');

  console.log('PASS sqlite round-trip');
}
```

**Ce qui est vérifié :** le `get` natif renvoie l’objet `StorageValue<T>` complet, pas les octets bruts de la colonne. L’adaptateur JS fait `result.value as StorageValue<T>` ; si le natif ne renvoie que la valeur intérieure, tous les contrôles de forme ci-dessus échouent.

#### 3.3b Expiration TTL {#33b-ttl-expiry}

```typescript
async function testSqliteTtl() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  // Write with a 1-second TTL
  await storage.set('ttl_test', 'ephemeral', {
    storage: 'sqlite',
    expireAt: Date.now() + 1_000,
  });

  // Immediately readable
  const before = await storage.get<string>('ttl_test', { storage: 'sqlite' });
  console.assert(before === 'ephemeral', 'FAIL sqlite TTL: not readable before expiry');

  // Wait for expiry
  await new Promise(resolve => setTimeout(resolve, 1_500));

  const after = await storage.get<string>('ttl_test', { storage: 'sqlite' });
  console.assert(after === null, 'FAIL sqlite TTL: key still readable after expiry');

  console.log('PASS sqlite TTL');
}
```

#### 3.3c Isolation entre stockages {#33c-multi-store-isolation}

C’est le cœur du contrat à plusieurs stockages : deux instances `SqliteAdapter` avec des paramètres `database` ou `table` différents doivent correspondre à des tables physiques séparées et ne jamais mélanger leurs données.

```typescript
async function testSqliteMultiStore() {
  // Adapter A — database 'alpha', table 'main'
  const adapterA = new SqliteAdapter({ database: 'alpha', table: 'main' });
  const storageA = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storageA.registerAdapter(adapterA);
  await storageA.refreshAdapters();

  // Adapter B — database 'beta', table 'main'
  const adapterB = new SqliteAdapter({ database: 'beta', table: 'main' });
  const storageB = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storageB.registerAdapter(adapterB);
  await storageB.refreshAdapters();

  // Write the SAME key with different values to each store
  await storageA.set('collision_key', 'value-from-alpha', { storage: 'sqlite' });
  await storageB.set('collision_key', 'value-from-beta', { storage: 'sqlite' });

  const fromA = await storageA.get<string>('collision_key', { storage: 'sqlite' });
  const fromB = await storageB.get<string>('collision_key', { storage: 'sqlite' });

  console.assert(fromA === 'value-from-alpha', 'FAIL sqlite multi-store: alpha value wrong');
  console.assert(fromB === 'value-from-beta', 'FAIL sqlite multi-store: beta value wrong');
  console.assert(fromA !== fromB, 'FAIL sqlite multi-store: stores are not isolated');

  // Clearing one store must not affect the other
  await storageA.clear({ storage: 'sqlite' });
  const afterClearA = await storageA.get<string>('collision_key', { storage: 'sqlite' });
  const stillInB = await storageB.get<string>('collision_key', { storage: 'sqlite' });

  console.assert(afterClearA === null, 'FAIL sqlite multi-store: clear did not remove from alpha');
  console.assert(stillInB === 'value-from-beta', 'FAIL sqlite multi-store: clear leaked into beta');

  console.log('PASS sqlite multi-store');
}
```

**Ce qui est vérifié :** le code natif utilise les `database` et `table` qu’il reçoit, donc `alpha.db` et `beta.db` sont des fichiers distincts sur le disque. S’il les ignorait, les deux stockages renverraient la dernière valeur écrite.

#### 3.3d Forme de `size(true)` {#33d-sizetrue-shape}

```typescript
async function testSqliteDetailedSize() {
  const sqlite = new SqliteAdapter({ database: 'strata', table: 'storage' });
  const storage = defineStorage({
    defaultStorages: ['sqlite'],
  });
  storage.registerAdapter(sqlite);
  await storage.refreshAdapters();

  // Seed a couple of entries so size is non-zero
  await storage.set('sz_a', { x: 1 }, { storage: 'sqlite', tags: ['t1'] });
  await storage.set('sz_b', 'plain string', { storage: 'sqlite' });

  const info = await sqlite.size(true);

  console.assert(typeof info.total === 'number', 'FAIL sqlite size: total not a number');
  console.assert(typeof info.count === 'number', 'FAIL sqlite size: count not a number');
  console.assert(info.count >= 2, 'FAIL sqlite size: count below 2 after seeding');

  // These must be populated when detailed=true
  console.assert(info.detailed !== undefined, 'FAIL sqlite size: detailed undefined');
  console.assert(typeof info.detailed?.keys === 'number', 'FAIL sqlite size: detailed.keys not a number');
  console.assert(typeof info.detailed?.values === 'number', 'FAIL sqlite size: detailed.values not a number');
  console.assert(typeof info.detailed?.metadata === 'number', 'FAIL sqlite size: detailed.metadata not a number');

  // Sanity: the sum of the three columns should be close to total
  const colSum = (info.detailed?.keys ?? 0) + (info.detailed?.values ?? 0) + (info.detailed?.metadata ?? 0);
  // Allow for padding / overhead — just check it's within an order of magnitude
  console.assert(colSum > 0 && colSum <= info.total * 5, 'FAIL sqlite size: column sum implausible');

  console.log('PASS sqlite size detailed', info);
}
```

**Forme attendue de `info` :**

```json
{
  "total": 312,
  "count": 2,
  "detailed": {
    "keys": 10,
    "values": 280,
    "metadata": 22
  }
}
```

Les octets exacts varient selon l’appareil et le contenu des lignes ; ce qui compte, c’est que les trois champs de `detailed` soient présents et non négatifs.

---

### 3.4 Filesystem {#34-filesystem}

**Support natif :** un fichier JSON par clé, écrit dans un sous-dossier réservé du stockage isolé de l’application :

- iOS : `<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- Android : `<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

L’enveloppe `StorageValue` complète est sérialisée en JSON et écrite comme contenu du fichier. `keys()` liste le dossier. `size()` additionne la taille des fichiers.

```typescript
async function testFilesystem() {
  const fsAdapter = new FilesystemAdapter();

  // Confirm the adapter reports itself as available on-device
  const available = await fsAdapter.isAvailable();
  console.assert(available === true, 'FAIL filesystem: isAvailable() returned false — plugin not wired?');

  const storage = defineStorage({
    defaultStorages: ['filesystem'],
  });
  storage.registerAdapter(fsAdapter);
  await storage.refreshAdapters();

  // --- set / get ---
  const testValue = { report: 'q1-2026', lines: 42 };
  await storage.set('fs_doc', testValue, { storage: 'filesystem' });

  const got = await storage.get<typeof testValue>('fs_doc', { storage: 'filesystem' });
  console.assert(got?.report === 'q1-2026', 'FAIL filesystem: get after set — report field wrong');
  console.assert(got?.lines === 42, 'FAIL filesystem: get after set — lines field wrong');

  // --- keys ---
  await storage.set('fs_doc_b', 'extra', { storage: 'filesystem' });
  const keys = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(keys.includes('fs_doc'), 'FAIL filesystem: keys missing fs_doc');
  console.assert(keys.includes('fs_doc_b'), 'FAIL filesystem: keys missing fs_doc_b');

  // --- remove ---
  await storage.remove('fs_doc_b', { storage: 'filesystem' });
  const afterRemove = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(!afterRemove.includes('fs_doc_b'), 'FAIL filesystem: key present after remove');

  // --- size ---
  const sizeInfo = await fsAdapter.size();
  console.assert(typeof sizeInfo.total === 'number' && sizeInfo.total > 0, 'FAIL filesystem: size().total not positive');
  console.assert(sizeInfo.count >= 1, 'FAIL filesystem: size().count is 0 after writing');

  // --- clear ---
  await storage.clear({ storage: 'filesystem' });
  const afterClear = await storage.keys(undefined, { storage: 'filesystem' });
  console.assert(afterClear.length === 0, 'FAIL filesystem: keys not empty after clear');

  console.log('PASS filesystem');
}
```

**Vérification du fichier physique (facultative mais recommandée) :**

Dans le simulateur iOS, vous pouvez confirmer que le fichier existe avec la fenêtre des appareils de Xcode : **Window > Devices and Simulators**, choisissez votre simulateur, cliquez sur l’icône de réglages à côté de l’application, puis **Download Container**. Décompressez le `.xcappdata` et cherchez `AppData/Documents/strata_storage/fs_doc.json`.

Dans l’émulateur Android, utilisez le **Device File Explorer** d’Android Studio (panneau en bas à droite) : allez dans `data/data/<your.app.id>/files/strata_storage/`. Après un `set` réussi, `fs_doc.json` doit y être visible.

---

### 3.5 `isAvailable` par type de stockage {#35-isavailable-per-storage-type}

Appelez `isAvailable()` sur chaque adaptateur avant de dérouler toute la grille, pour confirmer que le pont du plugin est branché. Si l’un d’eux renvoie `false` de façon inattendue, voir le §5 Dépannage.

```typescript
async function testIsAvailable() {
  const prefs = new PreferencesAdapter();
  const secure = new SecureAdapter();
  const sqlite = new SqliteAdapter();
  const fs = new FilesystemAdapter();

  const results = {
    preferences: await prefs.isAvailable(),
    secure: await secure.isAvailable(),
    sqlite: await sqlite.isAvailable(),
    filesystem: await fs.isAvailable(),
  };

  console.log('isAvailable results:', results);

  // All four must be true on both platforms
  Object.entries(results).forEach(([name, val]) => {
    console.assert(val === true, `FAIL isAvailable: ${name} returned false`);
  });

  console.log('PASS isAvailable');
}
```

**Grille attendue par plateforme :**

| Type de stockage | Simulateur iOS | Appareil iOS réel | Émulateur Android | Appareil Android réel |
|---|:---:|:---:|:---:|:---:|
| `preferences` | `true` | `true` | `true` | `true` |
| `secure` | `true` | `true` | `true` | `true` |
| `sqlite` | `true` | `true` | `true` | `true` |
| `filesystem` | `true` | `true` | `true` | `true` |

`isAvailable()` renvoie `false` sur le web (hors Capacitor), et c’est voulu : `isCapacitor()` protège ce contrôle. Lancer ces tests dans un onglet de navigateur renverra toujours `false`.

---

## 4. Liste attendu / obtenu {#4-expected-vs-actual-checklist}

Imprimez ou copiez ce tableau. Cochez chaque case à mesure que vous suivez la grille sur chaque plateforme. Une case est verte quand tous les appels `console.assert` passent et que le journal affiche `PASS <section>`.

| Test | Simulateur iOS | Appareil iOS réel | Émulateur Android | Appareil Android réel |
|---|:---:|:---:|:---:|:---:|
| **isAvailable : preferences** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable : secure** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable : sqlite** | ☐ | ☐ | ☐ | ☐ |
| **isAvailable : filesystem** | ☐ | ☐ | ☐ | ☐ |
| **Preferences : set / get** | ☐ | ☐ | ☐ | ☐ |
| **Preferences : keys** | ☐ | ☐ | ☐ | ☐ |
| **Preferences : remove** | ☐ | ☐ | ☐ | ☐ |
| **Preferences : clear** | ☐ | ☐ | ☐ | ☐ |
| **Preferences : persistance après redémarrage** | ☐ | ☐ | ☐ | ☐ |
| **Secure : set / get** | ☐ | ☐ | ☐ | ☐ |
| **Secure : remove** | ☐ | ☐ | ☐ | ☐ |
| **Secure : persistance après redémarrage** | ☐ | ☐ | ☐ | ☐ |
| **Secure : une valeur écrite par 4.x se lit après la mise à niveau** | — | — | ☐ | ☐ |
| **Secure : après une restauration, `get` lève une erreur et ne renvoie pas null** | — | — | ☐ | ☐ |
| **SQLite : aller-retour d’une valeur (forme de l’enveloppe)** | ☐ | ☐ | ☐ | ☐ |
| **SQLite : l’expiration TTL renvoie null** | ☐ | ☐ | ☐ | ☐ |
| **SQLite : isolation entre stockages** | ☐ | ☐ | ☐ | ☐ |
| **SQLite : forme de size(true)** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem : isAvailable** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem : set / get** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem : keys / remove** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem : size** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem : clear** | ☐ | ☐ | ☐ | ☐ |
| **Filesystem : fichier visible dans le dossier Documents** | ☐ | ☐ | ☐ | ☐ |

---

## 5. Dépannage {#5-troubleshooting}

### Plugin non enregistré : chaque appel renvoie `undefined` {#plugin-not-registered--every-call-returns-undefined}

La couche JavaScript reçoit `undefined` de tous les appels natifs quand il manque une méthode dans la macro `CAP_PLUGIN` de `StrataStoragePlugin.m`, ou quand le fichier n’a pas été compilé dans la cible native. Vérifiez :

1. Ouvrez `ios/Plugin/StrataStoragePlugin.m` et confirmez que la méthode appelée figure dans le bloc `CAP_PLUGIN(StrataStoragePlugin, "StrataStorage", ...)`. La liste complète doit être :
   ```
   isAvailable, get, set, remove, clear, keys, size, query, cleanupExpired,
   getUserDefaults, setUserDefaults, getKeychain, setKeychain
   ```
   Les opérations sur fichiers passent par les méthodes génériques `get/set/remove/clear/keys/size` avec `storage: 'filesystem'` ; elles n’ont pas besoin d’entrées CAP_PLUGIN à part.
2. Relancez `npx cap sync ios` pour recopier le fichier `.m` à jour dans le projet Xcode, puis nettoyez la compilation (**Product > Clean Build Folder**, ⇧⌘K) et recompilez.

### iOS : `pod install` échoue ou le plugin est introuvable {#ios-pod-install-fails-or-plugin-not-found}

- Confirmez que `strata-storage` figure dans `ios/App/Podfile` (projets avec CocoaPods) après `cap sync`. Sinon, vérifiez que `node_modules/strata-storage/StrataStorage.podspec` existe et est valide.
- Lancez `pod repo update` puis de nouveau `pod install` si le cache du dépôt est ancien.
- Avec SPM : vérifiez que la référence locale dans la liste des paquets de Xcode pointe vers le bon dossier `strata-storage`. Après un nouveau `yarn build`, il peut falloir réinitialiser le cache SPM avec **File > Packages > Reset Package Caches**.

### Android : `isAvailable()` renvoie `false` pour `secure` {#android-isavailable-returns-false-for-secure}

Strata Storage 5.x demande l’API 26 ou plus récente. Confirmez le SDK minimum fusionné de l’application hôte et utilisez une image d’émulateur en API 26+.

Si l’application hôte se compile encore avec une API inférieure à 37, mettez à jour sa configuration Android et synchronisez de nouveau :

```groovy
// android/app/build.gradle
android {
    compileSdkVersion 37
    defaultConfig {
        minSdkVersion 26
    }
}
```

### Android : `StorageReadError` pour une clé qui n’est « pas sur cet appareil » {#android-storagereaderror-for-a-key-that-is-not-on-this-device}

Les données de l’application sont revenues d’une sauvegarde, et Android ne sauvegarde jamais la clé qui les a chiffrées. Ces valeurs ne peuvent plus être lues. Videz le stockage sécurisé et demandez à la personne de se reconnecter :

```typescript
await storage.clear({ storage: 'secure' });
```

### SQLite à plusieurs stockages : les deux renvoient la même valeur {#sqlite-multi-store-both-stores-return-the-same-value}

Le code natif de `get`/`set`/`clear`/`keys` reçoit `database` et `table` de l’objet d’options JS. Si les deux stockages se confondent encore, journalisez les options brutes de l’appel Capacitor dans le code natif pour confirmer que les paramètres arrivent. Sur Android, c’est `call.getString("database")` dans le code Java ; sur iOS, c’est `call.getString("database")` dans le code Swift. Un retour `nil` signifie que l’adaptateur JS ne passe pas le paramètre.

### Filesystem : `isAvailable()` renvoie `false` {#filesystem-isavailable-returns-false}

`FilesystemAdapter.isAvailable()` appelle `StrataStorage.isAvailable({ storage: 'filesystem' })` à travers le plugin. Le code natif doit traiter explicitement le cas `'filesystem'` et renvoyer `{ available: true }`. S’il n’a pas de branche `filesystem`, il finira en erreur ou renverra `false`. Confirmez que la table de répartition native couvre les quatre types de stockage.

### Xcode : classe `StrataStoragePlugin` introuvable à l’exécution {#xcode-stratastorageplugin-class-not-found-at-runtime}

Nettoyez les données dérivées : dans Xcode, allez dans **Product > Clean Build Folder** (⇧⌘K), supprimez `~/Library/Developer/Xcode/DerivedData`, puis recompilez. Si la classe reste introuvable, confirmez que `StrataStoragePlugin.swift` est inclus dans la phase **Compile Sources** de la cible.

