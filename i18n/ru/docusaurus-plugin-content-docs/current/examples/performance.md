---
title: "Измерение работы хранилища"
topics: [examples, performance]
description: "Измерьте чтение, запись и локальные запросы Strata Storage в своём приложении, на ограниченной выборке для каждого адаптера и устройства, а не по чужим тестам."
---

# Измерение работы хранилища

Скорость хранилища зависит от адаптера, браузера или устройства, размера значения и остального приложения. Измеряйте тот путь записи и чтения, которым действительно пользуетесь. Метода `setMany()` и настройки `indexedDB.indexes` в API Strata нет.

- [Измерение на ограниченной выборке](#measure)
- [Выбор пути хранения](#path)
- [Цена запросов](#query)

<a id="measure"></a>
## ⏱️ Измерение на ограниченной выборке {#measure}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const samples = Array.from({ length: 20 }, (_, index) => ({
  id: index,
  title: `Draft ${index}`,
}));

const started = performance.now();
for (const item of samples) {
  await storage.set(`draft:${item.id}`, item, { storage: 'indexedDB' });
}
const writeMilliseconds = performance.now() - started;

const readStarted = performance.now();
const first = await storage.get<{ id: number; title: string }>(
  'draft:0', { storage: 'indexedDB' },
);
const readMilliseconds = performance.now() - readStarted;
```

Запустите этот код в каждом целевом браузере с типичными значениями. `writeMilliseconds` и `readMilliseconds` — результаты этого запуска, а не заявление о скорости всего пакета. После измерения удалите тестовые ключи.

<a id="path"></a>
## 🗂️ Выбор пути хранения {#path}

`memory` теряет значения при перезагрузке. `localStorage` в браузере пишет синхронно. `indexedDB` — асинхронное хранилище браузера. Если сохранность данных важна, указывайте адаптер явно:

```typescript
await storage.set('preview', { open: true }, { storage: 'memory' });
await storage.set('draft', { title: 'Working copy' }, {
  storage: 'indexedDB',
});
```

Сжатие необязательно. Оно работает, только если настроено на экземпляре, и может оставить значение несжатым, если результат не стал бы меньше:

```typescript
const compressedStorage = defineStorage({
  compression: { enabled: true, threshold: 1024 },
});
const articleText = 'A representative paragraph. '.repeat(100);
await compressedStorage.set('article', articleText, {
  storage: 'indexedDB',
  compress: true,
});
```

Замените пример `articleText` значением своего приложения. Прежде чем включать сжатие под рабочую нагрузку, сравните типичную запись и чтение с ним и без него.

<a id="query"></a>
## 🔎 Цена запросов {#query}

`storage.query()` перебирает выбранные ключи адаптера и декодирует каждое значение, прежде чем сравнивать. Индексы IndexedDB и SQL через API «ключ — значение» в Strata недоступны. Большие или общие наборы данных запрашивайте на сервере; локальные запросы ограничивайте и измеряйте на целевом устройстве.
