---
description: "Strata Storage 的 SQLite 适配器把键值记录保存在 iOS 和 Android 的原生数据库中。它不提供原始 SQL；本页介绍设置和限制。"
---

# SQLite 适配器

可选的 Capacitor SQLite 适配器把 Strata 的键值记录保存在 iOS 和 Android 的原生 SQLite 数据库中。Strata 的公开 API 仍然以键值为基础：它不通过 `storage` 提供原始 SQL、索引或原子的 SQL 事务。

## 注册和验证 {#register-and-verify}

```typescript
import { defineStorage } from 'strata-storage';
import { SqliteAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({ defaultStorages: ['sqlite'] });
storage.registerAdapter(new SqliteAdapter());
await storage.refreshAdapters();

await storage.set('user:1', { age: 32, city: 'Lahore' }, {
  storage: 'sqlite',
});
const user = await storage.get<{ age: number; city: string }>('user:1', {
  storage: 'sqlite',
});
```

这需要一个正在运行的 Capacitor iOS 或 Android 应用，以及已同步的原生项目。在浏览器标签页中无法证明原生读取。请在重启应用后再读一次，并按[真机验证指南](../../../guides/platforms/device-verification.md)操作。

## 分开的原生存储 {#separate-native-stores}

`SqliteAdapter` 接受构造函数选项 `database` 和 `table`。不同的领域需要不同的物理存储时，请使用不同的实例：

```typescript
const settings = defineStorage({ defaultStorages: ['sqlite'] });
settings.registerAdapter(new SqliteAdapter({
  database: 'settings',
  table: 'preferences',
}));
await settings.refreshAdapters();

await settings.set('theme', 'dark', { storage: 'sqlite' });
```

数据库和数据表的标识符会经过校验。不要把任意的用户输入当作其中任何一个名称。原生实现中多存储和值包装的改动，在宣称可用于生产之前，仍需完成项目的设备测试矩阵。

## 查询解码后的值 {#query-decoded-values}

`storage.query()` 检查 `get()` 返回的值的字段。它不查询物理键、Strata 包装层的元数据，也不使用 `value.*` 路径：

```typescript
const adultsInLahore = await storage.query<{ age: number; city: string }>({
  age: { $gte: 18 },
  city: 'Lahore',
}, { storage: 'sqlite' });
```

要按名称查找键，请使用 `storage.keys(/^user:/, { storage: 'sqlite' })`。对于待处理的记录，请把 `syncStatus` 存在值里面，再查询 `{ syncStatus: 'pending' }`。通过 Strata 查询时，会读取并检查解码后的记录；它不是带索引的原生 SQL 查询。如果你的应用需要带索引的 SQL 查询，请直接使用原生数据库 API。

## 大小和过期时间 {#size-and-expiry}

在原生实现中，`SqliteAdapter.size(true)` 会返回键、值和元数据的字节明细。具体数字取决于实际的记录和平台。Strata 的 TTL 会让过期的值读起来像不存在，`cleanupExpired()` 可以回收它们。依靠这些行为之前，请先在目标设备上验证。

## 事务边界 {#transaction-boundary}

这个适配器在内部提供尽力而为的顺序批处理；`capabilities.transactional` 为 false。后面的操作失败时，不会回滚前面已经提交的写入。如果几次写入必须一起成功，请在应用层设计恢复途径。

原生后端、隔离、过期和大小等路径记录在[真机验证](../../../guides/platforms/device-verification.md)中。本页不宣称任何模拟器或真机的结果。
