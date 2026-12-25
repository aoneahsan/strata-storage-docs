---
description: "Структурированные значения побольше в IndexedDB браузера с адаптером indexedDB из Strata Storage: подключение, операции «ключ — значение» и ограничения."
---

# Адаптер IndexedDB

Храните структурированные данные «ключ — значение» в базе IndexedDB браузера.

## Подключение {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: {
    indexedDB: { dbName: 'MyAppDB', version: 1 },
  },
});

await storage.set('draft:123', { title: 'First draft' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

`StrataConfig.adapters.indexedDB` принимает `dbName` и `version`. Структурой хранилища управляет сам адаптер. Свою схему object store, колбэк обновления или колбэк `onBlocked` он не принимает.

## Операции «ключ — значение» {#key-value-operations}

```typescript
await storage.set('draft:124', { title: 'Second draft' }, {
  storage: 'indexedDB',
  ttl: 86_400_000,
});

const draftKeys = await storage.keys(/^draft:/, {
  storage: 'indexedDB',
});

for (const key of draftKeys) {
  const value = await storage.get(key, { storage: 'indexedDB' });
  // Use the value in your application.
}
```

Метода `transaction()` у экземпляра `Strata` нет. Несколько вызовов `set()` подряд не образуют атомарную группу. Для атомарного обновления нескольких записей, своих индексов или событий о заблокированном обновлении используйте IndexedDB API браузера напрямую.

Квотами IndexedDB и решением о постоянном хранении распоряжается браузер. Там, где это поддерживается, приложение может посмотреть `navigator.storage.estimate()` и запросить постоянное хранение через `navigator.storage.persist()`.

## Смотрите также {#see-also}

- [Адаптеры хранилищ](../README.md)
- [Руководство по запросам](../../../guides/features/queries.md)
- [Примеры с несколькими хранилищами](../../../examples/multi-storage.md)
