---
description: "Примеры шифрования в Strata Storage: включите AES-GCM на экземпляре, шифруйте только нужные ключи, передавайте пароль во время работы и избегайте ошибок."
---

# Сложные примеры шифрования

Менеджер шифрования в Strata работает, только если у экземпляра задано `encryption.enabled: true`. Без этой настройки `encrypt: true` шифрование не включает. В примерах используется асинхронный API и пароль, который передаёт вызывающее приложение.

## Простое шифрование {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'First draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

Не пишите настоящий пароль в исходном коде и не сохраняйте его рядом с шифротекстом.

## Опции конфигурации {#configuration-options}

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    algorithm: 'AES-GCM',
    keyLength: 256,
    iterations: 600_000,
    saltLength: 16,
  },
});
```

Для каждой зашифрованной записи пакет создаёт новые соль и IV. Опций `keySize` и постоянной `salt` в конфигурации нет. Для последующих чтений нужен тот же пароль пользователя; соль и число итераций, нужные для расшифровки, хранятся в самой записи.

## Шифрование на разных платформах {#platform-specific-encryption}

Шифрование через Web Crypto работает в настроенном экземпляре Strata. Приложение Capacitor может вместо него использовать нативный адаптер `secure` после регистрации:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('session_token', token, { storage: 'secure' });
```

Нативное поведение нужно проверить на устройствах iOS и Android. Запроса биометрии и настройки доступности Keychain для отдельного вызова в этом API нет.

## Выборочное шифрование {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

Настроенный экземпляр по умолчанию шифрует каждую запись, поэтому для намеренно открытого значения нужно `encrypt: false`.

## Управление ключами {#key-management}

Чтобы прочитать зашифрованное значение, пароль нужно передать снова. Если приложение его потеряет, Strata не сможет расшифровать значение. Восстановлением пароля пусть занимается аккаунт или сценарий пользователя: хранителем паролей пакет не служит.

```typescript
try {
  const draft = await storage.get('private-draft', {
    encryptionPassword: password,
  });
  // Use draft only after the read succeeds.
} catch {
  // Show a local recovery path without logging the password or value.
}
```

## Примеры из практики {#real-world-examples}

Для личного черновика выберите хранилище с достаточным местом и разумным сроком действия:

```typescript
await storage.set('draft:123', draft, {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
  ttl: 86_400_000,
});
```

Не храните номер карты или секрет серверной аутентификации только потому, что есть локальное шифрование. Оставьте это службе, которая за них отвечает.

## Рекомендации {#best-practices}

- Включите шифрование на экземпляре до первой зашифрованной записи.
- Используйте асинхронный API: синхронные чтение и запись не умеют шифровать и расшифровывать.
- Передавайте пароль извне пакета и сами его защищайте.
- Проверьте на каждой нужной платформе, что записанное читается обратно.
- Держите в нативном адаптере `secure` учётные данные устройства только после проверки его нативного пути.

## См. также {#see-also}

- [Руководство по шифрованию](../../guides/features/encryption.md)
- [API шифрования](../../api/features/encryption.md)
- [Простые примеры шифрования](../encryption.md)
