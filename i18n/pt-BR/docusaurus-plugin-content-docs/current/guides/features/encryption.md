---
description: "Um guia da criptografia do Strata Storage: início rápido, configuração, senhas próprias, tratar falhas ao descriptografar e cuidar da senha com segurança."
---

# Guia de criptografia

Guia completo dos recursos de criptografia do Strata Storage.

## Visão geral {#overview}

O Strata Storage oferece criptografia autenticada com a Web Crypto API (`globalThis.crypto.subtle`): o mesmo código na web, nas webviews do Capacitor e em Node.js / SSR (o pacote exige Node 24.13 ou mais recente). Há dois algoritmos disponíveis:

- **`AES-GCM`** (padrão): criptografia autenticada (AEAD).
- **`AES-CBC`**: autenticado por **Encrypt-then-MAC** (HMAC-SHA256 sobre `iv ‖ ciphertext`, com uma chave separada por domínio, verificada antes de descriptografar).

## Início rápido {#quick-start}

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

## Configuração da criptografia {#encryption-configuration}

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

> **O PBKDF2 usa 600.000 iterações por padrão** (recomendação da OWASP para PBKDF2-HMAC-SHA256). O número de iterações de cada registro é guardado com o texto cifrado e usado ao descriptografar; aumentar o padrão nunca quebra dados mais antigos.

## Exemplos de uso {#usage-examples}

### Criptografia básica {#basic-encryption}

```typescript
// Encrypt specific data
await storage.set('api_key', secretKey, {
  encrypt: true
});

// Retrieve and auto-decrypt
const key = await storage.get('api_key');
```

### Senha própria {#custom-password}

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

### Tratar a descriptografia {#handling-decryption}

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

## Boas práticas de segurança {#security-best-practices}

### 1. Gestão de senhas {#1-password-management}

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

### 2. Rotação de chaves {#2-key-rotation}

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

### 3. Combinar com o armazenamento seguro {#3-secure-storage-combination}

```typescript
// Combine encryption with secure storage on mobile
await storage.set('highly_sensitive', data, {
  storage: 'secure',  // Use Keychain/Keystore
  encrypt: true       // Additional encryption layer
});
```

## Considerações por plataforma {#platform-considerations}

### Plataforma web {#web-platform}

- Usa a Web Crypto API
- Exige HTTPS em produção
- SubtleCrypto não está disponível em contextos inseguros

### iOS e Android {#ios-and-android}

- A criptografia roda na WebView do app, com o mesmo código Web Crypto de um navegador.
- Para manter um valor no Keychain do iOS ou sob uma chave do Android Keystore, use o adaptador `secure`. É um recurso separado, e o Strata não acrescenta um pedido biométrico a nenhum dos dois.

## Tratamento de erros {#error-handling}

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

## Efeito no desempenho {#performance-impact}

- A criptografia acrescenta a derivação de chave PBKDF2 e o trabalho do AES a cada gravação e leitura criptografada; meça o custo com os seus dados e o seu dispositivo.
- Se você ativa compressão e criptografia, o Strata Storage comprime antes de criptografar.
- Criptografe só os valores que precisam.

## Uso avançado {#advanced-usage}

### Criptografia própria {#custom-encryption}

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

### Consultas criptografadas {#encrypted-queries}

```typescript
// Query encrypted data (requires decryption)
const results = await storage.query({
  type: 'user'
}, {
  encryptionPassword: password
});
```

## Veja também {#see-also}

- [Referência da API: criptografia](../../api/features/encryption.md)
- [Adaptador de armazenamento seguro](../../api/adapters/capacitor/secure.md)
- [Exemplos avançados de criptografia](../../examples/advanced/encryption.md)
