---
title: "测量存储操作"
topics: [examples, performance]
description: "在你自己的应用中测量 Strata Storage 的读取、写入和本地查询成本，每个适配器和设备使用有限的样本，而不是照搬别人的性能测试。"
---

# 测量存储操作

存储速度取决于适配器、浏览器或设备、值的大小，以及应用的其他部分。请测量你实际使用的读写过程。Strata API 没有 `setMany()` 方法，也没有 `indexedDB.indexes` 配置。

- [测量有限的样本](#measure)
- [选择存储路径](#path)
- [查询成本](#query)

<a id="measure"></a>
## ⏱️ 测量有限的样本 {#measure}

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

请在每个目标浏览器中用有代表性的值运行。`writeMilliseconds` 和 `readMilliseconds` 是那一次运行的测量值，不代表整个包的速度。测量结束后，请清理样本键。

<a id="path"></a>
## 🗂️ 选择存储路径 {#path}

`memory` 在重新加载后会丢失值。`localStorage` 在浏览器中同步写入。`indexedDB` 是异步的浏览器后端。当数据的持久性很重要时，请明确指定适配器：

```typescript
await storage.set('preview', { open: true }, { storage: 'memory' });
await storage.set('draft', { title: 'Working copy' }, {
  storage: 'indexedDB',
});
```

压缩是可选的。它只在实例配置了压缩时运行，而且如果输出不会更小，可能会保持值不压缩：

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

请把示例中的 `articleText` 换成你的应用的值。为某种工作负载开启压缩之前，请先比较开启和关闭时有代表性的写入和读取。

<a id="query"></a>
## 🔎 查询成本 {#query}

`storage.query()` 会扫描所选适配器的键，并在匹配之前解码每个值。Strata 的键值 API 不提供 IndexedDB 索引或 SQL 索引。大型或共享的数据集请使用服务器端查询；本地查询请限制范围，并在目标设备上测量。
