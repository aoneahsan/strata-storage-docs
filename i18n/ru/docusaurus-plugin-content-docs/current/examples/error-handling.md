---
title: "Обработка ошибок хранилища"
topics: [examples, errors]
description: "Обработка сбоев Strata Storage: поймайте неудачную запись, переберите постоянные адаптеры по порядку и восстановитесь после ошибок шифрования."
---

# Обработка ошибок хранилища

Если ключа нет, `get()` возвращает `null`. Но операция может и завершиться ошибкой: адаптер недоступен, значение недопустимо, квота исчерпана или зашифрованное значение не читается. Ловите ошибку там, где интерфейс может предложить повтор или восстановление.

- [Обработка неудачной записи](#write)
- [Перебор постоянных адаптеров по порядку](#fallback)
- [Ошибки шифрования](#encryption)

<a id="write"></a>
## ⚠️ Обработка неудачной записи {#write}

```typescript
import {
  defineStorage,
  QuotaExceededError,
  ValidationError,
} from 'strata-storage';

const storage = defineStorage();

async function saveDraft(title: string): Promise<'saved' | 'retry'> {
  try {
    await storage.set('draft', { title }, { storage: 'indexedDB' });
    return 'saved';
  } catch (error) {
    if (error instanceof QuotaExceededError) {
      // Offer a way to free space or export the draft.
      return 'retry';
    }
    if (error instanceof ValidationError) {
      // Fix the invalid key or value at the call site.
      throw error;
    }
    throw error;
  }
}
```

`null` при чтении — не ошибка записи, а неудачную запись нельзя показывать как сохранённую. Держите черновик в памяти, только если его можно потерять при перезагрузке.

<a id="fallback"></a>
## 🗂️ Перебор постоянных адаптеров по порядку {#fallback}

В опции `storage` можно перечислить адаптеры, и выбран будет доступный, но если запись не удалась после выбора, следующий адаптер сам не пробуется. Чтобы пережить сбой записи, перебирайте адаптеры самостоятельно:

```typescript
import type { StorageType } from 'strata-storage';

async function saveWithFallback(value: string): Promise<StorageType> {
  const choices: StorageType[] = ['indexedDB', 'localStorage'];
  for (const adapter of choices) {
    try {
      await storage.set('draft', value, { storage: adapter });
      return adapter;
    } catch {
      // Try the next persistent adapter.
    }
  }
  throw new Error('The draft could not be saved in this browser.');
}
```

Запомните возвращённый адаптер, если позже читать нужно оттуда же. Браузер может отказать в обоих.

<a id="encryption"></a>
## 🔐 Ошибки шифрования {#encryption}

Для чтения зашифрованного значения нужен тот же пароль пользователя, что и при записи. Настройте шифрование на экземпляре, прежде чем использовать `encrypt: true`; см. [руководство по шифрованию](../guides/features/encryption.md). По `EncryptionError` можно предложить ввести пароль ещё раз, а не считать, что значения нет.

Колбэка `StrataConfig.onError` нет, и для отсутствующего ключа `NotFoundError` не выбрасывается. Подключайте отчёты об ошибках в собственном блоке catch и не выводите в журнал значение и пароль.
