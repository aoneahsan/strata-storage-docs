---
description: "Чувствительные значения в iOS Keychain или под шифрованием Android Keystore с адаптером secure из Strata Storage: подключение, конфигурация и ограничения."
---

# Адаптер защищённого хранилища

Храните чувствительные значения в приложении Capacitor через нативный адаптер secure из Strata Storage.

## Подключение {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);

await storage.set('session_token', token, {
  storage: 'secure',
  ttl: 3_600_000,
});
const savedToken = await storage.get<string>('session_token', { storage: 'secure' });
await storage.remove('session_token', { storage: 'secure' });
```

Вызовите `registerCapacitorAdapters` до первой нативной операции. В браузере нативные адаптеры не регистрируются.

## Конфигурация и ограничения {#configuration-and-limits}

`StrataConfig.adapters.secure` принимает булево значение. В `StorageOptions` отдельной операции поддерживаются `storage`, `ttl`, `encrypt` и другие общие опции Strata. Настроек доступности Keychain, требования биометрии и запроса аутентификации там **нет**. Не стройте на этом адаптере подтверждение по биометрии.

Относитесь к сохранённым значениям как к учётным данным: пусть ключи относятся только к вашему приложению, задавайте короткий TTL, где это уместно, и удаляйте их при выходе из аккаунта. Нативное поведение и постоянство нужно проверить на устройствах iOS и Android; см. [руководство по проверке на устройстве](../../../guides/platforms/device-verification.md).

## Смотрите также {#see-also}

- [Руководство по платформе Capacitor](../../../guides/platforms/capacitor.md)
- [Руководство по шифрованию](../../../guides/features/encryption.md)
