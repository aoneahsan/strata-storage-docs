---
title: "Приёмы для состояния сессии"
topics: [session, ttl, web]
description: "Храните клиентское состояние сессии в Strata Storage, в одной вкладке или между перезагрузками, очищайте его при выходе, а аутентификацию оставьте серверу."
---

# Приёмы для состояния сессии

Strata Storage может хранить **клиентское состояние** одной вкладки или между перезагрузками. Он не создаёт, не проверяет, не отзывает и не синхронизирует серверную сессию аутентификации. Аутентификацию и проверку прав держите на сервере; если браузеру нужны учётные данные сессии, выдайте там cookie `HttpOnly`.

## Состояние одной вкладки {#tab-scoped-state}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'checkout-draft',
  defaultStorages: ['sessionStorage', 'memory'],
});

await storage.set('step', 2, {
  storage: 'sessionStorage',
  ttl: 1_800_000,
});
const step = await storage.get<number>('step', {
  storage: 'sessionStorage',
});
```

`sessionStorage` переживает перезагрузку в той же вкладке, но дальше неё не выходит. Если состояние должно сохраниться и после закрытия вкладки, явно выберите `localStorage` или `indexedDB` и учтите, что данные будут храниться дольше.

## Очистка при выходе {#sign-out-cleanup}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'sessionStorage' });
for (const key of keys) {
  await storage.remove(key, { storage: 'sessionStorage' });
}
```

Очищайте состояние приложения при выходе после того, как сервер завершит сессию аутентификации. Если весь подходящий набор принадлежит этому экземпляру, можно вызвать и `clear({ storage: 'sessionStorage', prefix: 'draft:' })`.

## Нативное состояние {#native-state}

Приложение Capacitor может выбрать `secure` для чувствительного локального значения после вызова `registerCapacitorAdapters(storage)`. Опции запроса биометрии и доступности Keychain в публичном `StorageOptions` нет; что поддерживается, описано в руководствах по [iOS](../platforms/ios.md) и [Android](../platforms/android.md). Сохранность в нативном хранилище проверьте на устройстве.

## См. также {#see-also}

- [Руководство по TTL](../features/ttl.md)
- [Руководство по синхронизации](../features/sync.md)
- [Пример аутентификации пользователя](../../examples/user-auth.md)
- [Локальная корзина](../../examples/shopping-cart.md)
