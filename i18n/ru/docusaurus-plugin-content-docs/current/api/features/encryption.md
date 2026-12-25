---
description: "API шифрования Strata Storage: EncryptionManager, EncryptionConfig и EncryptedData, а также encrypt(), decrypt() и generatePassword() с их опциями."
---

# Справочник API шифрования

Документация API для шифрования в Strata Storage.

> **Среды выполнения:** шифрование использует Web Crypto API (`crypto.subtle`). Для работы в Node и SSR пакету нужен Node 24.13 или новее. Прежде чем полагаться на шифрование, проверьте `globalThis.crypto.subtle` в целевой среде.

## Классы {#classes}

### EncryptionManager {#encryptionmanager}

Выполняет шифрование и расшифровку через Web Crypto API.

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

> `encrypt` принимает любое значение, которое сериализуется в JSON (к входным данным применяется `JSON.stringify`), а `decrypt` возвращает исходное десериализованное значение (`Promise<T>`), а не строку. Вывод ключа, соли и IV внутренний: публичных `generateKey`/`generateSalt`/`generateIV` нет.

## Интерфейсы {#interfaces}

### EncryptionConfig {#encryptionconfig}

Опции, которые принимает `EncryptionManager` (параметры алгоритма и KDF):

```typescript
interface EncryptionConfig {
  algorithm?: 'AES-GCM' | 'AES-CBC'; // default: 'AES-GCM'
  keyLength?: 128 | 192 | 256;       // AES key length in bits (default: 256)
  iterations?: number;               // PBKDF2 iterations (default: 600000)
  saltLength?: number;               // Salt length in bytes (default: 16)
  keyDerivation?: 'PBKDF2';          // Only PBKDF2 is supported
}
```

> `enabled` и `password` — опции **уровня хранилища**: они задаются в блоке `encryption` конструктора `Strata` (см. [«Использование со Strata»](#usage-with-strata)), а не в `EncryptionConfig` для `EncryptionManager`.

**Алгоритмы:**
- **`AES-GCM`** (по умолчанию) — шифрование с аутентификацией (AEAD); тег аутентификации GCM добавляется к шифротексту.
- **`AES-CBC`** — режим CBC **аутентифицируется по схеме Encrypt-then-MAC**: из того же пароля выводится отдельный ключ HMAC-SHA256 (с разделением доменов), а тег HMAC над `iv ‖ ciphertext` хранится в `mac` и **проверяется до расшифровки**. Это закрывает слабое место CBC: возможность подмены и атаки с оракулом дополнения.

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

> **Несовместимо со старыми данными AES-CBC:** у шифротекстов AES-CBC, записанных до появления аутентификации, нет `mac`, и теперь их чтение завершается понятной ошибкой с требованием зашифровать заново («re-encrypt»). Перешифруйте такие значения (прочитайте старой сборкой, запишите этой) или переведите их на `AES-GCM`. **Данных `AES-GCM`, то есть варианта по умолчанию, это не касается.**

## Методы {#methods}

### encrypt {#encrypt}

Шифрует любое значение, сериализуемое в JSON, настроенным алгоритмом (по умолчанию AES-GCM или AES-CBC с аутентификацией) с выводом ключа через PBKDF2. Внутри к значению применяется `JSON.stringify`; соль и IV создаются для каждого вызова.

```typescript
async encrypt(data: unknown, password: string): Promise<EncryptedData>
```

**Параметры:**
- `data`: значение для шифрования (любое, сериализуемое в JSON)
- `password`: пароль для шифрования

**Возвращает:** Promise со структурой зашифрованных данных

**Пример:**
```typescript
const encrypted = await encryptionManager.encrypt(
  { token: 'sensitive data' },
  'strong-password'
);
```

### decrypt {#decrypt}

Расшифровывает данные, созданные `encrypt`, и возвращает исходное десериализованное значение.

```typescript
async decrypt<T = unknown>(encrypted: EncryptedData, password: string): Promise<T>
```

**Параметры:**
- `encrypted`: структура зашифрованных данных
- `password`: пароль для расшифровки

**Возвращает:** Promise с исходным значением (десериализованным из JSON)

**Выбрасывает:** `EncryptionError`, если не прошла проверка MAC или аутентификации либо пароль неверен

**Пример:**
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

Создаёт криптографически случайный пароль (выборка с отклонением, без смещения).

```typescript
generatePassword(length?: number): string
```

### hash {#hash}

Возвращает хеш SHA-256 входной строки в шестнадцатеричном виде.

```typescript
async hash(data: string): Promise<string>
```

## Использование со Strata {#usage-with-strata}

### Общее шифрование {#global-encryption}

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

### Шифрование отдельной операции {#per-operation-encryption}

```typescript
await storage.set('key', 'value', {
  encrypt: true,
  encryptionPassword: 'specific-password'
});
```

## О безопасности {#security-considerations}

1. **Надёжность пароля**: берите стойкие и уникальные пароли
2. **Вывод ключа**: больше итераций — надёжнее, но медленнее
3. **Соль**: всегда случайная (библиотека делает это сама)
4. **IV**: всегда случайный (библиотека делает это сама)
5. **HTTPS**: в браузере обязателен для Web Crypto API

## Поддержка платформ {#platform-support}

Шифрование использует **Web Crypto API** (`globalThis.crypto.subtle`) на всех платформах; нативного пути через CryptoKit или Keystore здесь нет. (Нативные Keychain и Keystore — это отдельный [адаптер Secure](../adapters/capacitor/secure.md); он про то, *где* лежат ключи, а не про это шифрование содержимого.)

| Платформа | Поддержка | Реализация |
|----------|---------|----------------|
| Веб (браузер / Web Worker) | ✅ | `crypto.subtle` |
| Capacitor (webview на iOS/Android) | ✅ | `crypto.subtle` |
| Node.js / SSR (Node 24.13+) | ✅ если доступен `crypto.subtle` | `globalThis.crypto.subtle` |

## Обработка ошибок {#error-handling}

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

## См. также {#see-also}

- [Руководство по шифрованию](../../guides/features/encryption.md)
- [Типы ошибок](../core/errors.md)
- [Сложные примеры шифрования](../../examples/advanced/encryption.md)
