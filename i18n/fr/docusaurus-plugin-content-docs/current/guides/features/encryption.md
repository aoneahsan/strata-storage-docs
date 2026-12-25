---
description: "Un guide du chiffrement Strata Storage : démarrage, configuration, mots de passe personnalisés, échecs de déchiffrement et gestion sûre du mot de passe."
---

# Guide du chiffrement

Le guide complet du chiffrement dans Strata Storage.

## Vue d’ensemble {#overview}

Strata Storage fournit un chiffrement authentifié intégré avec l’API Web Crypto (`globalThis.crypto.subtle`), par le même code sur le web, dans les webviews Capacitor et dans Node.js / SSR (le paquet demande Node 24.13 ou plus récent). Deux algorithmes sont disponibles :

- **`AES-GCM`** (par défaut) : chiffrement authentifié (AEAD).
- **`AES-CBC`** : authentifié par **Encrypt-then-MAC** (HMAC-SHA256 sur `iv ‖ ciphertext`, avec une clé distincte séparée par domaine, vérifiée avant le déchiffrement).

## Démarrage rapide {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

// Enable encryption globally
const storage = defineStorage({
  encryption: {
    enabled: true,
    password: 'your-secure-password'
  }
});

// Or per operation
await storage.set('sensitive', data, {
  encrypt: true,
  encryptionPassword: 'specific-password'
});
```

## Configuration du chiffrement {#encryption-configuration}

```typescript
interface EncryptionConfig {
  enabled?: boolean;                 // Enable encryption by default (storage-level)
  password?: string;                 // Default password (storage-level)
  algorithm?: 'AES-GCM' | 'AES-CBC'; // Encryption algorithm (default: 'AES-GCM')
  keyLength?: 128 | 192 | 256;       // AES key length in bits (default: 256)
  keyDerivation?: 'PBKDF2';          // Key derivation function (only PBKDF2)
  iterations?: number;               // PBKDF2 iterations (default: 600000)
  saltLength?: number;               // Salt length in bytes (default: 16)
}
```

> **PBKDF2 utilise 600 000 itérations par défaut** (recommandation de l’OWASP pour PBKDF2-HMAC-SHA256). Le nombre d’itérations est stocké avec chaque texte chiffré et repris au déchiffrement : relever la valeur par défaut ne casse donc jamais d’anciennes données.

## Exemples d’utilisation {#usage-examples}

### Chiffrement simple {#basic-encryption}

```typescript
// Encrypt specific data
await storage.set('api_key', secretKey, {
  encrypt: true
});

// Retrieve and auto-decrypt
const key = await storage.get('api_key');
```

### Mot de passe personnalisé {#custom-password}

```typescript
// Use different passwords for different data
await storage.set('user_data', userData, {
  encrypt: true,
  encryptionPassword: userPassword
});

await storage.set('admin_data', adminData, {
  encrypt: true,
  encryptionPassword: adminPassword
});
```

### Gérer le déchiffrement {#handling-decryption}

```typescript
// Skip decryption
const encrypted = await storage.get('secret', {
  skipDecryption: true
});
console.log(encrypted); // Raw encrypted data

// Ignore decryption errors
const data = await storage.get('secret', {
  ignoreDecryptionErrors: true
});
// Returns null if decryption fails
```

## Bonnes pratiques de sécurité {#security-best-practices}

### 1. Gestion du mot de passe {#1-password-management}

```typescript
class SecurePasswordManager {
  // Generate strong passwords
  generatePassword(): string {
    return storage.generatePassword(32);
  }
  
  // Derive from user input
  async derivePassword(userInput: string, salt: string) {
    const hash = await storage.hash(userInput + salt);
    return hash;
  }
}
```

### 2. Rotation des clés {#2-key-rotation}

```typescript
class KeyRotation {
  async rotateEncryptionKey(oldPassword: string, newPassword: string) {
    // Get all encrypted items
    const keys = await storage.keys();
    
    for (const key of keys) {
      // Decrypt with old password
      const value = await storage.get(key, {
        encryptionPassword: oldPassword
      });
      
      if (value !== null) {
        // Re-encrypt with new password
        await storage.set(key, value, {
          encrypt: true,
          encryptionPassword: newPassword
        });
      }
    }
  }
}
```

### 3. Combiner avec le stockage sécurisé {#3-secure-storage-combination}

```typescript
// Combine encryption with secure storage on mobile
await storage.set('highly_sensitive', data, {
  storage: 'secure',  // Use Keychain/Keystore
  encrypt: true       // Additional encryption layer
});
```

## Selon la plateforme {#platform-considerations}

### Web {#web-platform}

- Utilise l’API Web Crypto
- Demande HTTPS en production
- SubtleCrypto n’est pas disponible dans un contexte non sécurisé

### iOS et Android {#ios-and-android}

- Le chiffrement tourne dans la WebView de l’application, avec le même code Web Crypto que dans un navigateur.
- Pour garder une valeur dans le Keychain d’iOS ou sous une clé d’Android Keystore, utilisez l’adaptateur `secure`. C’est une fonctionnalité distincte, et Strata n’ajoute de demande biométrique à aucune des deux.

## Traitement des erreurs {#error-handling}

```typescript
import { EncryptionError } from 'strata-storage';

try {
  await storage.get('encrypted_data');
} catch (error) {
  if (error instanceof EncryptionError) {
    console.error('Decryption failed:', error.message);
    // Handle wrong password, corrupted data, etc.
  }
}
```

## Effet sur la performance {#performance-impact}

- Le chiffrement ajoute une dérivation de clé PBKDF2 et un travail AES à chaque écriture et lecture chiffrée ; mesurez ce coût avec vos données et votre appareil.
- Si vous activez à la fois la compression et le chiffrement, Strata Storage compresse avant de chiffrer.
- Ne chiffrez que les valeurs qui en ont besoin.

## Usage avancé {#advanced-usage}

### Chiffrement personnalisé {#custom-encryption}

```typescript
// Implement custom encryption adapter
class CustomEncryption {
  async encrypt(data: string, password: string): Promise<EncryptedData> {
    // Custom implementation
  }
  
  async decrypt(encrypted: EncryptedData, password: string): Promise<string> {
    // Custom implementation
  }
}
```

### Requêtes sur des données chiffrées {#encrypted-queries}

```typescript
// Query encrypted data (requires decryption)
const results = await storage.query({
  type: 'user'
}, {
  encryptionPassword: password
});
```

## Voir aussi {#see-also}

- [Référence de l’API : chiffrement](../../api/features/encryption.md)
- [Adaptateur de stockage sécurisé](../../api/adapters/capacitor/secure.md)
- [Exemples de chiffrement avancés](../../examples/advanced/encryption.md)
