---
description: "A API de criptografia do Strata Storage: EncryptionManager, EncryptionConfig e EncryptedData, e encrypt(), decrypt() e generatePassword() com suas opções."
---

# Referência da API de criptografia

A documentação da API do recurso de criptografia do Strata Storage.

> **Ambientes compatíveis:** a criptografia usa a Web Crypto API (`crypto.subtle`). Para uso em Node/SSR, o pacote exige Node 24.13 ou mais recente. Verifique `globalThis.crypto.subtle` no ambiente de destino antes de contar com a criptografia.

## Classes {#classes}

### EncryptionManager {#encryptionmanager}

Cuida das operações de criptografar e descriptografar com a Web Crypto API.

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

> `encrypt` aceita qualquer valor serializável em JSON (aplica `JSON.stringify` à entrada), e `decrypt` retorna o valor original desserializado (`Promise<T>`), não uma string bruta. A derivação de chave, sal e IV é interna; não existem `generateKey`/`generateSalt`/`generateIV` públicos.

## Interfaces {#interfaces}

### EncryptionConfig {#encryptionconfig}

As opções aceitas por `EncryptionManager` (os parâmetros do algoritmo e da KDF):

```typescript
interface EncryptionConfig {
  algorithm?: 'AES-GCM' | 'AES-CBC'; // default: 'AES-GCM'
  keyLength?: 128 | 192 | 256;       // AES key length in bits (default: 256)
  iterations?: number;               // PBKDF2 iterations (default: 600000)
  saltLength?: number;               // Salt length in bytes (default: 16)
  keyDerivation?: 'PBKDF2';          // Only PBKDF2 is supported
}
```

> `enabled` e `password` são opções **do armazenamento**: você as define no bloco `encryption` do construtor de `Strata` (veja [Uso com Strata](#usage-with-strata)), não dentro da `EncryptionConfig` de `EncryptionManager`.

**Algoritmos:**
- **`AES-GCM`** (padrão): criptografia autenticada (AEAD); a etiqueta de autenticação GCM é acrescentada ao texto cifrado.
- **`AES-CBC`**: o modo CBC é **autenticado por Encrypt-then-MAC**: uma chave HMAC-SHA256 separada é derivada da mesma senha (com separação de domínio), e uma etiqueta HMAC sobre `iv ‖ ciphertext` é guardada em `mac` e **verificada antes de descriptografar**. Isso fecha a brecha de maleabilidade e de padding oracle do CBC.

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

> **Incompatível com dados AES-CBC antigos:** textos cifrados em AES-CBC gravados antes da autenticação não têm `mac` e agora são recusados na leitura, com um erro claro que pede para criptografar de novo. Criptografe esses valores outra vez (leia com uma versão antiga, grave com esta) ou passe-os para `AES-GCM`. **Os dados em `AES-GCM`, que é o padrão, não são afetados.**

## Métodos {#methods}

### encrypt {#encrypt}

Criptografa qualquer valor serializável em JSON com o algoritmo configurado (AES-GCM por padrão, ou AES-CBC autenticado) e derivação de chave PBKDF2. O valor passa por `JSON.stringify` internamente; o sal e o IV são gerados a cada chamada.

```typescript
async encrypt(data: unknown, password: string): Promise<EncryptedData>
```

**Parâmetros:**
- `data`: o valor a criptografar (qualquer valor serializável em JSON)
- `password`: a senha para criptografar

**Retorno:** uma Promise com a estrutura de dados criptografada

**Exemplo:**
```typescript
const encrypted = await encryptionManager.encrypt(
  { token: 'sensitive data' },
  'strong-password'
);
```

### decrypt {#decrypt}

Descriptografa dados gerados por `encrypt` e retorna o valor original desserializado.

```typescript
async decrypt<T = unknown>(encrypted: EncryptedData, password: string): Promise<T>
```

**Parâmetros:**
- `encrypted`: a estrutura de dados criptografada
- `password`: a senha para descriptografar

**Retorno:** uma Promise com o valor original (desserializado de JSON)

**Lança:** `EncryptionError` se a verificação do MAC ou da autenticação falhar, ou se a senha estiver errada

**Exemplo:**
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

Gera uma senha criptograficamente aleatória (amostragem por rejeição, sem viés).

```typescript
generatePassword(length?: number): string
```

### hash {#hash}

Retorna o hash SHA-256 em hexadecimal da string de entrada.

```typescript
async hash(data: string): Promise<string>
```

## Uso com Strata {#usage-with-strata}

### Criptografia global {#global-encryption}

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

### Criptografia por operação {#per-operation-encryption}

```typescript
await storage.set('key', 'value', {
  encrypt: true,
  encryptionPassword: 'specific-password'
});
```

## Considerações de segurança {#security-considerations}

1. **Força da senha**: use senhas fortes e únicas
2. **Derivação de chave**: mais iterações = mais seguro, porém mais lento
3. **Sal**: use sempre sais aleatórios (feito automaticamente)
4. **IV**: use sempre IVs aleatórios (feito automaticamente)
5. **HTTPS**: exigido pela Web Crypto API nos navegadores

## Plataformas compatíveis {#platform-support}

O recurso de criptografia usa a **Web Crypto API** (`globalThis.crypto.subtle`) em todas as plataformas; não há aqui um caminho nativo por CryptoKit/Keystore. (O Keychain/Keystore nativo é o [adaptador Secure](../adapters/capacitor/secure.md), outro recurso, que trata de *onde* as chaves ficam, não desta criptografia de conteúdo.)

| Plataforma | Suporte | Implementação |
|----------|---------|----------------|
| Web (navegador / Web Worker) | ✅ | `crypto.subtle` |
| Capacitor (webview no iOS/Android) | ✅ | `crypto.subtle` |
| Node.js / SSR (Node 24.13+) | ✅ quando `crypto.subtle` está disponível | `globalThis.crypto.subtle` |

## Tratamento de erros {#error-handling}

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

## Veja também {#see-also}

- [Guia de criptografia](../../guides/features/encryption.md)
- [Tipos de erro](../core/errors.md)
- [Exemplos avançados de criptografia](../../examples/advanced/encryption.md)
