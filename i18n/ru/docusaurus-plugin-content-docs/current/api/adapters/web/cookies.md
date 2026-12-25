---
description: "Небольшие нечувствительные значения в cookie браузера с адаптером cookies из Strata Storage и почему данных в них должно быть мало: они идут с каждым запросом."
---

# Адаптер cookie

Храните небольшие нечувствительные значения в cookie браузера.

:::info Общая область хранилища
По умолчанию адаптер использует для имён cookie префикс `strata_`. Он перечисляет и очищает только значения, записанные в обёртке Strata. См. [принадлежность ключей](../../../configuration.md#key-ownership).
:::

## Подключение {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cookies: { secure: true, sameSite: 'lax' } },
});

await storage.set('language', 'en', {
  storage: 'cookies',
  ttl: 86_400_000,
});
const language = await storage.get<string>('language', { storage: 'cookies' });
```

`StrataConfig.adapters.cookies` принимает `secure` и `sameSite` (`'strict'`, `'lax'` или `'none'`). Это настройки экземпляра, а не опции для `set()` или `get()`. Размер cookie ограничивает браузер; этот адаптер сообщает предел в 4 KB на одну cookie.

Чтобы задать домен или путь, создайте и зарегистрируйте `CookieAdapter` напрямую:

```typescript
import { Strata, CookieAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['cookies'] });
storage.registerAdapter(new CookieAdapter('strata_', {
  domain: '.example.com',
  path: '/',
  secure: true,
  sameSite: 'lax',
}));
await storage.initialize();
```

Cookie, записанные из JavaScript, не могут быть `HttpOnly`, поэтому не храните секреты сессии через этот адаптер. Если серверу нужна сессионная cookie с `HttpOnly`, он должен сам отправить заголовок `Set-Cookie`.

## Смотрите также {#see-also}

- [Адаптеры хранилищ](../README.md)
- [Конфигурация](../../../configuration.md)
- [Пример аутентификации пользователя](../../../examples/user-auth.md)
