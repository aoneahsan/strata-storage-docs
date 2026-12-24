---
title: "Композабл хранилища для Vue"
topics: [examples, vue]
description: "Композабл Vue над одним экземпляром Strata Storage: значение в localStorage, синхронизация вкладок, чтение при монтировании и отписка при размонтировании."
---

# Композабл хранилища для Vue

Композабл Vue может обернуть один экземпляр Strata для небольшого состояния в браузере. Этот пример выбирает `localStorage`, включает синхронизацию между вкладками, восстанавливает значение при монтировании и отписывается при размонтировании. Это не серверная сессия и не база для нескольких пользователей.

- [Композабл](#composable)
- [Использование и ограничения](#usage)

<a id="composable"></a>
## 🧩 Композабл {#composable}

```typescript
import { onMounted, onUnmounted, ref, shallowRef } from 'vue';
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'vue-example',
  defaultStorages: ['localStorage'],
  sync: { enabled: true },
});
const options = { storage: 'localStorage' as const };

export function useStoredValue<T>(key: string, initial: T) {
  const value = shallowRef<T>(initial);
  const ready = ref(false);
  const error = shallowRef<unknown>(null);
  let active = true;
  let unsubscribe: (() => void) | undefined;

  onMounted(async () => {
    unsubscribe = storage.subscribe(change => {
      if (change.key !== key || change.source !== 'remote') return;
      void storage.get<T>(key, options).then(current => {
        if (active) value.value = current ?? initial;
      }).catch(cause => { if (active) error.value = cause; });
    }, options);

    try {
      const stored = await storage.get<T>(key, options);
      if (active && stored !== null) value.value = stored;
    } catch (cause) {
      if (active) error.value = cause;
    } finally {
      if (active) ready.value = true;
    }
  });

  onUnmounted(() => {
    active = false;
    unsubscribe?.();
  });

  async function save(next: T): Promise<void> {
    try {
      await storage.set(key, next, options);
      if (active) value.value = next;
    } catch (cause) {
      error.value = cause;
      throw cause;
    }
  }

  return { value, ready, error, save };
}
```

<a id="usage"></a>
## 🔄 Использование и ограничения {#usage}

Вызовите `useStoredValue('draft-title', '')` в `setup()` компонента и заменяйте возвращённое `value` через `save()`. `shallowRef` отслеживает замену, а не изменения в глубине объекта. Показывайте ожидание, пока `ready` не станет true, и повтор, если задан `error`.

Одна подписка синхронизацию между вкладками не включает: в экземпляре выше настроено `sync.enabled`. Адаптер `localStorage` посылает локальные и удалённые изменения. Если выберете другой адаптер, возьмите его имя из публичного типа `StorageType` и проверьте, наблюдает ли он за изменениями. Адаптер `indexedDB` сейчас сообщает `observable: false`, поэтому переносить на него эту подписку без изменений нельзя.
