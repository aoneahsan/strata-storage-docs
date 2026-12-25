---
description: "L’API de chiffrement de Strata Storage : EncryptionManager, EncryptionConfig et EncryptedData, plus encrypt(), decrypt() et generatePassword()."
---

# Référence de l’API de chiffrement

La documentation d’API du chiffrement dans Strata Storage.

> **Environnements pris en charge :** le chiffrement utilise l’API Web Crypto (`crypto.subtle`). Le paquet demande Node 24.13 ou plus récent pour un usage Node/SSR. Vérifiez `globalThis.crypto.subtle` dans l’environnement visé avant de compter sur le chiffrement.

## Classes {#classes}

### EncryptionManager {#encryptionmanager}

Gère le chiffrement et le déchiffrement avec l’API Web Crypto.

```typescript
class EncryptionManager {
  constructor(config?: EncryptionConfig)
  isAvailable(): boolean
  encrypt(data: unknown, password: string): Promise<EncryptedData>
  decrypt<T = unknown>(encrypted: EncryptedData, password: string): Promise<T>
  generatePassword(length?: number): string
  hash(data: string): Promise<string>
  clearCache(): void
}
```

> `encrypt` accepte toute valeur sérialisable en JSON (l’entrée passe par `JSON.stringify`), et `decrypt` renvoie la valeur d’origine désérialisée (`Promise<T>`), pas une chaîne brute. La dérivation de la clé, du sel et de l’IV est interne : il n’y a pas de `generateKey`/`generateSalt`/`generateIV` publics.

## Interfaces {#interfaces}

### EncryptionConfig {#encryptionconfig}

Les options acceptées par `EncryptionManager` (paramètres de l’algorithme et de la KDF) :

```typescript
interface EncryptionConfig {
  algorithm?: 'AES-GCM' | 'AES-CBC'; // default: 'AES-GCM'
  keyLength?: 128 | 192 | 256;       // AES key length in bits (default: 256)
  iterations?: number;               // PBKDF2 iterations (default: 600000)
  saltLength?: number;               // Salt length in bytes (default: 16)
  keyDerivation?: 'PBKDF2';          // Only PBKDF2 is supported
}
```

> `enabled` et `password` sont des options **du stockage** : vous les définissez dans le bloc `encryption` du constructeur `Strata` (voir [Utilisation avec Strata](#usage-with-strata)), pas dans l’`EncryptionConfig` de `EncryptionManager`.

**Algorithmes :**
- **`AES-GCM`** (par défaut) : chiffrement authentifié (AEAD) ; l’étiquette d’authentification GCM est ajoutée au texte chiffré.
- **`AES-CBC`** : le mode CBC est **authentifié par Encrypt-then-MAC** : une clé HMAC-SHA256 distincte est dérivée du même mot de passe (avec séparation des domaines), et une étiquette HMAC sur `iv ‖ ciphertext` est stockée dans `mac` et **vérifiée avant le déchiffrement**. Cela ferme la faille de malléabilité et d’oracle de remplissage de CBC.

### EncryptedData {#encrypteddata}

```typescript
interface EncryptedData {
  data: string;        // Base64 encoded ciphertext
  salt: string;        // Base64 encoded salt
  iv: string;          // Base64 encoded initialization vector
  algorithm: string;   // Algorithm used ('AES-GCM' | 'AES-CBC')
  iterations: number;  // PBKDF2 iterations actually used (used on decrypt)
  mac?: string;        // Base64 HMAC-SHA256 over (iv || ciphertext) — AES-CBC only
}
```

> **Changement incompatible pour les anciennes données AES-CBC :** les textes chiffrés en AES-CBC écrits avant l’ajout de l’authentification n’ont pas de `mac` et sont maintenant refusés à la lecture, avec une erreur claire qui demande de les chiffrer à nouveau. Chiffrez ces valeurs à nouveau (lisez avec une ancienne version, écrivez avec celle-ci) ou passez-les en `AES-GCM`. **Les données `AES-GCM`, le mode par défaut, ne sont pas concernées.**

## Méthodes {#methods}

### encrypt {#encrypt}

Chiffre toute valeur sérialisable en JSON avec l’algorithme configuré (AES-GCM par défaut, ou AES-CBC authentifié) et une dérivation de clé PBKDF2. La valeur passe en interne par `JSON.stringify` ; le sel et l’IV sont générés à chaque appel.

```typescript
async encrypt(data: unknown, password: string): Promise<EncryptedData>
```

**Paramètres :**
- `data` : la valeur à chiffrer (toute valeur sérialisable en JSON)
- `password` : le mot de passe de chiffrement

**Retour :** une Promise qui donne la structure des données chiffrées

**Exemple :**
```typescript
const encrypted = await encryptionManager.encrypt(
  { token: 'sensitive data' },
  'strong-password'
);
```

### decrypt {#decrypt}

Déchiffre des données produites par `encrypt` et renvoie la valeur d’origine désérialisée.

```typescript
async decrypt<T = unknown>(encrypted: EncryptedData, password: string): Promise<T>
```

**Paramètres :**
- `encrypted` : la structure des données chiffrées
- `password` : le mot de passe de déchiffrement

**Retour :** une Promise qui donne la valeur d’origine (désérialisée depuis JSON)

**Erreur levée :** `EncryptionError` si le contrôle MAC ou d’authentification échoue, ou si le mot de passe est faux

**Exemple :**
```typescript
try {
  const decrypted = await encryptionManager.decrypt<{ token: string }>(
    encrypted,
    'strong-password'
  );
} catch (error) {
  console.error('Wrong password or corrupted/tampered data');
}
```

### generatePassword {#generatepassword}

Génère un mot de passe aléatoire de qualité cryptographique (échantillonnage par rejet, sans biais).

```typescript
generatePassword(length?: number): string
```

### hash {#hash}

Renvoie l’empreinte SHA-256 en hexadécimal de la chaîne d’entrée.

```typescript
async hash(data: string): Promise<string>
```

## Utilisation avec Strata {#usage-with-strata}

### Chiffrement global {#global-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  encryption: {
    enabled: true,
    password: 'global-password',
    algorithm: 'AES-GCM', // or 'AES-CBC' (authenticated via Encrypt-then-MAC)
    iterations: 600000
  }
});

// All operations are encrypted
await storage.set('key', 'value');
```

### Chiffrement par opération {#per-operation-encryption}

```typescript
await storage.set('key', 'value', {
  encrypt: true,
  encryptionPassword: 'specific-password'
});
```

## Sécurité {#security-considerations}

1. **Force du mot de passe** : utilisez des mots de passe forts et uniques
2. **Dérivation de clé** : plus d’itérations = plus sûr mais plus lent
3. **Sel** : toujours un sel aléatoire (géré automatiquement)
4. **IV** : toujours un IV aléatoire (géré automatiquement)
5. **HTTPS** : nécessaire à l’API Web Crypto dans les navigateurs

## Plateformes prises en charge {#platform-support}

Le chiffrement utilise l’**API Web Crypto** (`globalThis.crypto.subtle`) sur toutes les plateformes : il n’y a pas ici de code natif CryptoKit/Keystore. (Le Keychain/Keystore natif, c’est l’[adaptateur Secure](../adapters/capacitor/secure.md), qui concerne *l’endroit* où vivent les clés, pas ce chiffrement du contenu.)

| Plateforme | Prise en charge | Implémentation |
|----------|---------|----------------|
| Web (navigateur / Web Worker) | ✅ | `crypto.subtle` |
| Capacitor (webview iOS/Android) | ✅ | `crypto.subtle` |
| Node.js / SSR (Node 24.13+) | ✅ si `crypto.subtle` est disponible | `globalThis.crypto.subtle` |

## Traitement des erreurs {#error-handling}

```typescript
import { EncryptionError } from 'strata-storage';

try {
  await storage.get('encrypted-key');
} catch (error) {
  if (error instanceof EncryptionError) {
    // Handle encryption/decryption errors
    console.error('Encryption error:', error.message);
  }
}
```

## Voir aussi {#see-also}

- [Guide du chiffrement](../../guides/features/encryption.md)
- [Types d’erreurs](../core/errors.md)
- [Exemples de chiffrement avancés](../../examples/advanced/encryption.md)
