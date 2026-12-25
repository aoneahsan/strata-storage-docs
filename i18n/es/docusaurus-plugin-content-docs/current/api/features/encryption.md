---
description: "La API de cifrado de Strata Storage: EncryptionManager, EncryptionConfig y EncryptedData, y encrypt(), decrypt() y generatePassword() con sus opciones."
---

# Referencia de la API de cifrado

Documentación de la API para la función de cifrado de Strata Storage.

> **Entornos admitidos:** el cifrado usa la API Web Crypto (`crypto.subtle`). El paquete necesita Node 24.13 o posterior para usarse en Node o SSR. Comprueba `globalThis.crypto.subtle` en el entorno de destino antes de depender del cifrado.

## Clases {#classes}

### EncryptionManager {#encryptionmanager}

Gestiona las operaciones de cifrado y descifrado con la API Web Crypto.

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

> `encrypt` acepta cualquier valor que se pueda serializar en JSON (le aplica `JSON.stringify`), y `decrypt` devuelve el valor original ya deserializado (`Promise<T>`), no una cadena. La derivación de la clave, la sal y el IV es interna: no hay `generateKey`/`generateSalt`/`generateIV` públicos.

## Interfaces {#interfaces}

### EncryptionConfig {#encryptionconfig}

Las opciones que acepta `EncryptionManager` (los parámetros del algoritmo y de la derivación de clave):

```typescript
interface EncryptionConfig {
  algorithm?: 'AES-GCM' | 'AES-CBC'; // default: 'AES-GCM'
  keyLength?: 128 | 192 | 256;       // AES key length in bits (default: 256)
  iterations?: number;               // PBKDF2 iterations (default: 600000)
  saltLength?: number;               // Salt length in bytes (default: 16)
  keyDerivation?: 'PBKDF2';          // Only PBKDF2 is supported
}
```

> `enabled` y `password` son opciones de la **instancia de almacenamiento**: se definen en el bloque `encryption` del constructor de `Strata` (consulta [Uso con Strata](#usage-with-strata)), no dentro del `EncryptionConfig` de `EncryptionManager`.

**Algoritmos:**
- **`AES-GCM`** (predeterminado): cifrado autenticado (AEAD); la etiqueta de autenticación de GCM se agrega al final del texto cifrado.
- **`AES-CBC`**: el modo CBC está **autenticado con Encrypt-then-MAC**: se deriva de la misma contraseña una clave HMAC-SHA256 aparte (con separación de dominio), y una etiqueta HMAC sobre `iv ‖ ciphertext` se guarda en `mac` y se **verifica antes de descifrar**. Esto cierra la debilidad de CBC frente a la manipulación y a los ataques de oráculo de relleno.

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

> **Incompatible con datos AES-CBC antiguos:** los textos cifrados con AES-CBC antes de agregar la autenticación no tienen `mac`, y ahora se rechazan al leerlos con un error claro de "re-encrypt". Vuelve a cifrar esos valores (léelos con una versión anterior y escríbelos con esta) o pásalos a `AES-GCM`. **Los datos `AES-GCM`, el algoritmo predeterminado, no se ven afectados.**

## Métodos {#methods}

### encrypt {#encrypt}

Cifra cualquier valor que se pueda serializar en JSON con el algoritmo configurado (AES-GCM de forma predeterminada, o AES-CBC autenticado) y derivación de clave PBKDF2. El valor pasa internamente por `JSON.stringify`; la sal y el IV se generan en cada llamada.

```typescript
async encrypt(data: unknown, password: string): Promise<EncryptedData>
```

**Parámetros:**
- `data`: el valor que se va a cifrar (cualquiera que se pueda serializar en JSON)
- `password`: la contraseña de cifrado

**Devuelve:** una Promise que se resuelve con la estructura de datos cifrada

**Ejemplo:**
```typescript
const encrypted = await encryptionManager.encrypt(
  { token: 'sensitive data' },
  'strong-password'
);
```

### decrypt {#decrypt}

Descifra los datos que produjo `encrypt` y devuelve el valor original deserializado.

```typescript
async decrypt<T = unknown>(encrypted: EncryptedData, password: string): Promise<T>
```

**Parámetros:**
- `encrypted`: la estructura de datos cifrada
- `password`: la contraseña de descifrado

**Devuelve:** una Promise que se resuelve con el valor original (deserializado desde JSON)

**Lanza:** `EncryptionError` si falla la comprobación del MAC o de la autenticación, o si la contraseña es incorrecta

**Ejemplo:**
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

Genera una contraseña criptográficamente aleatoria (con muestreo por rechazo, sin sesgo).

```typescript
generatePassword(length?: number): string
```

### hash {#hash}

Devuelve el hash SHA-256 en hexadecimal de la cadena recibida.

```typescript
async hash(data: string): Promise<string>
```

## Uso con Strata {#usage-with-strata}

### Cifrado global {#global-encryption}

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

### Cifrado por operación {#per-operation-encryption}

```typescript
await storage.set('key', 'value', {
  encrypt: true,
  encryptionPassword: 'specific-password'
});
```

## Consideraciones de seguridad {#security-considerations}

1. **Fuerza de la contraseña**: usa contraseñas fuertes y únicas
2. **Derivación de la clave**: más iteraciones = más seguro, pero más lento
3. **Sal**: usa siempre sales aleatorias (se hace automáticamente)
4. **IV**: usa siempre IV aleatorios (se hace automáticamente)
5. **HTTPS**: necesario para la API Web Crypto en los navegadores

## Plataformas admitidas {#platform-support}

El cifrado usa la **API Web Crypto** (`globalThis.crypto.subtle`) en todas las plataformas; aquí no hay código nativo de CryptoKit ni de Keystore. (Keychain y Keystore nativos son el [adaptador Secure](../adapters/capacitor/secure.md), una función aparte que trata de *dónde* viven las claves, no de este cifrado de contenido.)

| Plataforma | Compatibilidad | Implementación |
|----------|---------|----------------|
| Web (navegador o Web Worker) | ✅ | `crypto.subtle` |
| Capacitor (WebView de iOS y Android) | ✅ | `crypto.subtle` |
| Node.js / SSR (Node 24.13+) | ✅ cuando `crypto.subtle` está disponible | `globalThis.crypto.subtle` |

## Manejo de errores {#error-handling}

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

## Ver también {#see-also}

- [Guía de cifrado](../../guides/features/encryption.md)
- [Tipos de error](../core/errors.md)
- [Ejemplos avanzados de cifrado](../../examples/advanced/encryption.md)
