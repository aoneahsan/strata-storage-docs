---
title: "Регистрация собственного адаптера"
topics: [adapters, advanced]
description: "Напишите свой адаптер Strata Storage: зарегистрируйте его на экземпляре до первого вызова, реализуйте контракт StorageAdapter и проверьте перед выпуском."
---

# Руководство по собственным адаптерам

`Strata.registerAdapter()` принимает объект, который реализует контракт `StorageAdapter`. Конструктор класса **не** регистрирует адаптеры, поэтому сделать это вручную нужно до первой операции.

## Ручная регистрация {#manual-registration}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();

await storage.set('draft', { title: 'First draft' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

Если вы регистрируете ещё один адаптер после инициализации, вызовите `await storage.refreshAdapters()`, чтобы подключить его и обновить выбор по умолчанию.

## Контракт адаптера {#adapter-contract}

В `BaseAdapter` реализовано общее поведение: `clear`, `has`, запросы, наблюдение, TTL и жизненный цикл. Подкласс добавляет `name`, `capabilities`, `isAvailable`, `initialize`, `get`, `set`, `remove` и `keys`. `get()` и `set()` обмениваются полной обёрткой `StorageValue<T>` с отметками времени и необязательными сроком действия, тегами и метаданными; голое значение контракту не соответствует.

Опубликованный `StorageType` — фиксированное объединение имён встроенных адаптеров. Новое произвольное имя, например `'redis'`, с текущими публичными определениями `StorageType` и `StorageOptions.storage` **не проходит проверку типов**. Не приводите его к этому типу и не выдавайте за поддерживаемое. Если нужен адаптер с новым именем, сначала расширьте типы и контракт выполнения самого пакета; это руководство описывает регистрацию для имён, которые пакет принимает сейчас.

## Проверка конфигурации {#validation}

Зарегистрируйте адаптер в новом экземпляре `Strata`, выполните `set` → `get` → `remove` → `get`, затем проверьте `keys`, `clear`, TTL и `close`. Доступность и сохранность проверьте на целевой платформе. Встроенные имена перечислены в [справочнике адаптеров](../../api/adapters/README.md).
