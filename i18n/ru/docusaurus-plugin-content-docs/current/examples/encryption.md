---
description: "Шифруйте значения Strata Storage через Web Crypto: включите шифрование на экземпляре, передайте пароль для вызова или экземпляра и шифруйте только нужное."
---

# Примеры шифрования

Для шифрования значений Strata использует Web Crypto. Создайте экземпляр с включённым шифрованием, затем передайте пароль для операции или для всего экземпляра. Обычный экземпляр `defineStorage()` менеджер шифрования не создаёт, даже если позже передать `encrypt: true` в `set()`.

## Простое шифрование {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'A draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

Чтобы расшифровать значение, пароль понадобится снова. Не прописывайте его в коде и не сохраняйте рядом с зашифрованными данными.

## Общее шифрование {#global-encryption}

```typescript
const storage = defineStorage({
  encryption: { enabled: true, password },
});

await storage.set('private-draft', { text: 'A draft' });
const draft = await storage.get('private-draft');
```

Настроенный пароль применяется к зашифрованным операциям этого экземпляра. Защищать его должно вызывающее приложение.

## Выборочное шифрование {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});

const savedTheme = await storage.get('theme');
const savedDraft = await storage.get('private-draft', {
  encryptionPassword: password,
});
```

Если шифрование включено для всего экземпляра, помечайте каждую намеренно открытую запись `encrypt: false`.

## Управление паролем {#password-management}

Сделайте в приложении собственный шаг разблокировки. Не считайте отсутствие проверочного значения успешной разблокировкой. Например, создайте метку, когда пользователь впервые задаёт пароль, и требуйте её при следующих разблокировках:

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

async function createPassword(password: string): Promise<void> {
  await storage.set('_verification', 'ready', { encryptionPassword: password });
}

async function unlock(password: string): Promise<boolean> {
  try {
    return await storage.get<string>('_verification', {
      encryptionPassword: password,
    }) === 'ready';
  } catch {
    return false;
  }
}
```

Так проверяется, расшифровывает ли переданный пароль метку. Это локальный пример, а не система аутентификации аккаунтов.

## Вывод ключа {#key-derivation}

Strata выводит ключ шифрования из переданного пароля через PBKDF2. Блок `encryption` принимает `iterations`, `saltLength`, `keyLength` и `algorithm`. Для каждой зашифрованной записи создаётся новая соль, поэтому хешировать пароль самому приложению не нужно.

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    iterations: 600_000,
    saltLength: 16,
    keyLength: 256,
    algorithm: 'AES-GCM',
  },
});
```

## Хранение файлов с шифрованием {#encrypted-file-storage}

`File` не сохраняется как живой объект браузера. Перед записью переведите его байты в сериализуемое значение и учтите квоту выбранного адаптера:

```typescript
const bytes = new Uint8Array(await file.arrayBuffer());
await storage.set(`file:${file.name}`, Array.from(bytes), {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
});
```

## Защищённые данные формы {#secure-form-data}

```typescript
async function saveDraft(formId: string, value: unknown, password: string) {
  await storage.set(`form:${formId}`, value, {
    encrypt: true,
    encryptionPassword: password,
    ttl: 3_600_000,
  });
}
```

Сохраните возможность ввести пароль для последующего чтения и удалите черновик, когда пользователь от него откажется.

## См. также {#see-also}

- [Руководство по шифрованию](../guides/features/encryption.md)
- [API шифрования](../api/features/encryption.md)
