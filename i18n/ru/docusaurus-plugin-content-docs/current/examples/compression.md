---
description: "Примеры сжатия в Strata Storage: включите встроенный кодек LZ на экземпляре, сжимайте всё выше порога или отдельный вызов и посмотрите, сколько экономите."
---

# Примеры сжатия

Встроенный в Strata кодек LZ работает, когда у экземпляра задано `compression.enabled: true`. На экземпляре без этой настройки опция `compress: true` компрессор не создаёт.

## Простое сжатие {#basic-compression}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ compression: { enabled: true } });
await storage.set('large-dataset', largeData, { compress: true });
const restored = await storage.get('large-dataset');
```

Сжатие и распаковка работают через асинхронный API.

## Автоматическое сжатие {#automatic-compression}

```typescript
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024,
    algorithm: 'lz',
  },
});

await storage.set('user-list', largeUserArray);
await storage.set('small-config', { theme: 'dark' });
```

Настроенный порог решает, достаточно ли велики данные, чтобы их сжимать. Уменьшится от сжатия не каждое значение.

## Выборочное сжатие {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

await storage.set('api-response', jsonData, { compress: true });
await storage.set('small-config', { theme: 'dark' }, { compress: false });
```

Чтобы совместить сжатие и шифрование, включите обе возможности на экземпляре и передайте пароль. Strata сначала сжимает, потом шифрует:

```typescript
const storage = defineStorage({
  compression: { enabled: true },
  encryption: { enabled: true },
});

await storage.set('private-draft', draft, {
  compress: true,
  encrypt: true,
  encryptionPassword: password,
});
```

## Статистика сжатия {#compression-stats}

`CompressionManager.compress()` возвращает результат сжатия для переданного значения, а не общее число сэкономленных байтов по всей базе. Если приложению нужно сравнить размеры, измерьте типичные данные и то, что действительно сохранено.

## Сжатие по условию {#conditional-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });
const shouldCompress = JSON.stringify(value).length >= 1024;
await storage.set('result', value, { compress: shouldCompress });
```

## Массовое сжатие {#bulk-compression}

Если перезаписать все существующие ключи, изменятся их сохранённый вид и метаданные срока действия. Переносите ограниченный, известный набор ключей и только после того, как проверите цепочку «прочитать, записать, прочитать снова» и требования к TTL.

## См. также {#see-also}

- [Руководство по сжатию](../guides/features/compression.md)
- [Конфигурация](./configuration.md)
