---
description: "Strata Storage 的 memory 适配器把值保存在 JavaScript Map 中，重新加载即清空。适合预览、测试和服务器代码；需要时可以设置上限。"
---

# Memory 适配器

memory 适配器把值保存在 JavaScript `Map` 中。页面或进程重新加载后，这些值就会消失。它适合可以重新生成的数据、短暂的预览和测试。

## 使用它 {#use-it}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', { title: 'First pass' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

`defineStorage()` 会把 memory 和标准的浏览器适配器一起注册。手动创建的 `new Strata()` 实例，使用前需要注册 `MemoryAdapter`。

## 配置上限 {#configure-a-limit}

```typescript
const limitedStorage = defineStorage({
  adapters: { memory: { maxSize: 50 * 1024 * 1024 } },
});
```

`maxSize` 是你配置的字节上限，不是默认分配的大小，也不是测得的容量。超出上限的写入会抛出错误；适配器不会淘汰旧条目。没有配置上限时，实际的边界就是 JavaScript 可用的堆内存。

## 过期时间和查询 {#expiry-and-queries}

```typescript
await storage.set('report:1', {
  tags: ['important'],
  score: 85,
}, {
  storage: 'memory',
  ttl: 300_000,
});

const matches = await storage.query<{ tags: string[]; score: number }>({
  tags: { $in: ['important'] },
  score: { $gte: 80 },
}, { storage: 'memory' });
```

`query()` 匹配的是解码后的值，不是 Strata 的内部元数据。条件中的字段名就是你所存的值的字段。运算符见[查询 API](../../features/query.md)。

只想删除某一类键时，请使用受支持的 `clear` 过滤条件：

```typescript
await storage.clear({ storage: 'memory', prefix: 'report:' });
```

在适配器层面，内存读写是同步的，Strata 也提供异步方法。性能取决于值的大小和所在的应用；请测量实际的工作负载，不要假定固定的延迟。

## 限制 {#limits}

- 重新加载或重启会清空这个适配器。
- 另一个标签页或进程有自己的内存 Map。
- 这个适配器没有原子事务 API，也没有自动淘汰策略。
- 值必须在重新加载后保留时，请使用持久的适配器。
