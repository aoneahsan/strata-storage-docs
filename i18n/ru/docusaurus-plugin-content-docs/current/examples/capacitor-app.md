---
description: "Экземпляр Strata Storage для приложения Capacitor: регистрация нативных адаптеров, выбор хранилища для платформы, состояние приложения и тест на телефоне."
---

# Примеры для приложения Capacitor

Когда приложение Capacitor зарегистрирует нативные адаптеры, вызовы `set()` и `get()` будут одинаковыми в вебе, на iOS и Android. Сборка в браузере проверяет веб-адаптеры; нативное хранение нужно проверять на устройстве.

## Простое подключение Capacitor {#basic-capacitor-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

Создайте этот экземпляр один раз при запуске приложения и передавайте его экранам. Вызовите `registerCapacitorAdapters()` до первой нативной операции.

## Хранилище для каждой платформы {#platform-specific-storage}

```typescript
if (native) {
  await storage.set('theme', 'dark', { storage: 'preferences' });
  await storage.set('offline-draft', draft, { storage: 'sqlite' });
  await storage.set('device-credential', credential, { storage: 'secure' });
} else {
  await storage.set('theme', 'dark', { storage: 'localStorage' });
  await storage.set('offline-draft', draft, { storage: 'indexedDB' });
}
```

Явно указанный нативный тип хранилища в обычном браузере недоступен. Для общего кода выберите запасной вариант для браузера; доступность нативного хранилища и возврат записанного значения проверьте на обоих устройствах.

## Биометрическая аутентификация {#biometric-authentication}

Адаптер `secure` в Strata не показывает запрос биометрии, и опции `biometricOnly` у него нет. Если приложению нужна биометрия, оно должно само выбрать и проверить отдельный механизм аутентификации. Такая проверка не гарантирует, что значение, записанное через Strata, и при последующих чтениях будет закрыто биометрией.

## Сохранение состояния приложения {#app-state-persistence}

```typescript
import { App } from '@capacitor/app';

const listener = await App.addListener('appStateChange', async ({ isActive }) => {
  if (!isActive) {
    await storage.set('lastPauseAt', Date.now(), {
      storage: native ? 'preferences' : 'localStorage',
    });
  }
});

// Remove the listener when the app shell is disposed.
await listener.remove();
```

По [руководству по проверке на устройстве](../guides/platforms/device-verification.md) проверьте сохранение после перезапуска и каждый адаптер. Если данные должны сохраниться надёжно, дождитесь записи через await: событие состояния приложения этого не заменит.

## См. также {#see-also}

- [Руководство по платформе Capacitor](../guides/platforms/capacitor.md)
- [Справочник нативных адаптеров](../api/adapters/README.md)
