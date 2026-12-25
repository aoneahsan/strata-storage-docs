---
description: "Una guía del cifrado en Strata Storage: inicio rápido, configuración, contraseñas propias, fallos al descifrar y cómo gestionar la contraseña con seguridad."
---

# Guía de cifrado

Guía completa para usar el cifrado de Strata Storage.

## Resumen {#overview}

Strata Storage ofrece cifrado autenticado con la API Web Crypto (`globalThis.crypto.subtle`), con el mismo código en la web, en los WebView de Capacitor y en Node.js o SSR (el paquete necesita Node 24.13 o posterior). Hay dos algoritmos disponibles:

- **`AES-GCM`** (predeterminado): cifrado autenticado (AEAD).
- **`AES-CBC`**: autenticado con **Encrypt-then-MAC** (HMAC-SHA256 sobre `iv ‖ ciphertext`, con una clave aparte separada por dominio, verificado antes de descifrar).

## Inicio rápido {#quick-start}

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

## Configuración del cifrado {#encryption-configuration}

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

> **PBKDF2 usa 600,000 iteraciones de forma predeterminada** (la recomendación de OWASP para PBKDF2-HMAC-SHA256). El número de iteraciones de cada registro se guarda con su texto cifrado y se usa al descifrar, así que subir el valor predeterminado nunca rompe los datos antiguos.

## Ejemplos de uso {#usage-examples}

### Cifrado básico {#basic-encryption}

```typescript
// Encrypt specific data
await storage.set('api_key', secretKey, {
  encrypt: true
});

// Retrieve and auto-decrypt
const key = await storage.get('api_key');
```

### Contraseña propia {#custom-password}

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

### Tratar el descifrado {#handling-decryption}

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

## Buenas prácticas de seguridad {#security-best-practices}

### 1. Gestión de contraseñas {#1-password-management}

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

### 2. Rotación de claves {#2-key-rotation}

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

### 3. Combinación con el almacenamiento seguro {#3-secure-storage-combination}

```typescript
// Combine encryption with secure storage on mobile
await storage.set('highly_sensitive', data, {
  storage: 'secure',  // Use Keychain/Keystore
  encrypt: true       // Additional encryption layer
});
```

## Consideraciones de cada plataforma {#platform-considerations}

### Plataforma web {#web-platform}

- Usa la API Web Crypto
- Necesita HTTPS en producción
- SubtleCrypto no está disponible en contextos no seguros

### iOS y Android {#ios-and-android}

- El cifrado se ejecuta en el WebView de la app con el mismo código de Web Crypto que en un navegador.
- Para guardar un valor en Keychain de iOS o bajo una clave de Android Keystore, usa el adaptador `secure`. Es una función aparte, y Strata no agrega un aviso biométrico a ninguna de las dos.

## Manejo de errores {#error-handling}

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

## Efecto en el rendimiento {#performance-impact}

- El cifrado agrega la derivación de clave PBKDF2 y el trabajo de AES a cada escritura y lectura cifrada; mide el costo con tus datos y tu dispositivo.
- Si activas la compresión y el cifrado, Strata Storage comprime antes de cifrar.
- Cifra solo los valores que lo necesitan.

## Uso avanzado {#advanced-usage}

### Cifrado propio {#custom-encryption}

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

### Consultas cifradas {#encrypted-queries}

```typescript
// Query encrypted data (requires decryption)
const results = await storage.query({
  type: 'user'
}, {
  encryptionPassword: password
});
```

## Ver también {#see-also}

- [Referencia de la API: cifrado](../../api/features/encryption.md)
- [Adaptador de almacenamiento seguro](../../api/adapters/capacitor/secure.md)
- [Ejemplos avanzados de cifrado](../../examples/advanced/encryption.md)
