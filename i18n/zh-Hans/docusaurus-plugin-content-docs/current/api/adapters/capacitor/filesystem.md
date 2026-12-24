---
description: "Strata Storage 的 filesystem 适配器通过 Capacitor 把值保存为 iOS 和 Android 上的原生文件：设置、能力和适配器的方法参考。"
---

# Filesystem 适配器

通过 Capacitor 在 iOS 和 Android 上使用原生文件系统存储。

> **v2.6.0：** `FilesystemAdapter` 现在在 iOS 和 Android 上有了真正的原生后端。`isAvailable()` 在两个平台上都返回 `true`。以前的版本没有原生实现，这个适配器在设备上实际不可用。
>
> **等待真机验证：** 原生代码已经完成并经过代码审查。模拟器和真机的验收记录在 [`docs/guides/platforms/device-verification.md`](../../../guides/platforms/device-verification.md) 中。

## 概览 {#overview}

每个键保存为一个 JSON 文件，放在应用沙盒存储区的专用子目录中：

- **iOS：** `<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- **Android：** `<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

文件内容是序列化为 JSON 的完整 `StorageValue` 包装，所以 TTL、标签和元数据在写入并读回之后都会保留。写入要经过一个原子的暂存步骤：先把值写到保留子目录 `strata_storage/.strata-staging/` 中的临时文件，再改名移到正式位置。这样做是为了避免用写了一半的内容替换已存的值；崩溃时的情况仍需要上面链接的真机验证。

在网页（非 Capacitor）平台上，`isAvailable()` 返回 `false`，所有调用都会转到内存后备。

### 能力 {#capabilities}

| 功能 | 支持情况 |
|---------|---------|
| 持久性 | ✅ 是（应用沙盒内的文件系统） |
| 同步 | ❌ 否（异步 I/O） |
| 可观察 | ✅ 是 |
| 可搜索 | ✅ 有限（按键前缀扫描） |
| 可遍历（`keys()`） | ✅ 是 |
| 容量 | 受设备上应用可用存储空间限制 |
| 性能 | 文件 I/O 速度（不固定；大量小键时比 SQLite 慢） |
| TTL 支持 | ✅ 是（保存在值的包装中） |
| 批量操作 | ✅ 是 |
| 事务支持 | ❌ 否 |
| `size(true)` | ✅ 是（v2.6.0+） |

## 用法 {#usage}

```typescript
import { defineStorage } from 'strata-storage';
import { FilesystemAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['filesystem'],
});
storage.registerAdapter(new FilesystemAdapter());
await storage.refreshAdapters();

// Write a value
await storage.set('report_q1', { lines: 42, status: 'final' }, {
  storage: 'filesystem',
});

// Read it back
const report = await storage.get<{ lines: number; status: string }>('report_q1', {
  storage: 'filesystem',
});
console.log(report?.lines);  // 42
```

## API 参考 {#api-reference}

所有方法都遵循标准的 `BaseAdapter` 约定。下面说明这个适配器特有的主要行为。

### `isAvailable(): Promise<boolean>` {#isavailable-promiseboolean}

在 iOS 或 Android 的 Capacitor 应用中运行时返回 `true`。在浏览器环境中返回 `false`。

```typescript
const fsAdapter = new FilesystemAdapter();
const available = await fsAdapter.isAvailable();
// true on device, false in browser
```

### `get<T>(key: string): Promise<StorageValue<T> | null>` {#gettkey-string-promisestoragevaluet--null}

读取 `strata_storage/<sanitised-key>.json`，并反序列化其中的 `StorageValue<T>` 包装。文件不存在时返回 `null`。文件内容不是有效的 JSON 时也返回 `null`（当作不存在），损坏的旧文件不会抛出错误。

### `set<T>(key: string, value: StorageValue<T>): Promise<void>` {#settkey-string-value-storagevaluet-promisevoid}

把 `value` 序列化为 JSON，并通过原子改名写入：

1. 写入 `strata_storage/.strata-staging/<sanitised-key>.tmp`
2. 改名为 `strata_storage/<sanitised-key>.json`

这样即使进程被中断，也不会出现写了一半的文件。

### `remove(key: string): Promise<void>` {#removekey-string-promisevoid}

删除 `strata_storage/<sanitised-key>.json`。文件不存在时什么都不做。

### `clear(): Promise<void>` {#clear-promisevoid}

删除 `strata_storage/` 中的每个 `.json` 文件。暂存子目录中的文件也会删除。不会删除目录本身。

### `keys(pattern?: string): Promise<string[]>` {#keyspattern-string-promisestring}

列出 `strata_storage/`，把每个 `.json` 文件的名称还原，返回原来的键字符串。`.strata-staging/` 中的临时文件绝不会出现在列表中；名称像临时文件的键（例如 `"backup.tmp"`）可以安全保存，`keys()` 也会返回它。

如果提供 `pattern`，返回的数组会按前缀或通配模式过滤。

### `size(detailed?: boolean): Promise<StorageSize>` {#sizedetailed-boolean-promisestoragesize}

计算 `strata_storage/` 中所有 `.json` 文件的字节数总和。

```typescript
// Basic size
const basic = await fsAdapter.size();
// { total: 4096, count: 12 }

// Detailed breakdown (v2.6.0+)
const detail = await fsAdapter.size(true);
// {
//   total: 4096,
//   count: 12,
//   detailed: { keys: 240, values: 3600, metadata: 256 }
// }
```

`detailed.keys` 是所有键字符串的字节总和，`detailed.values` 是序列化后的值的字节总和，`detailed.metadata` 包括时间戳、标签和元数据字段。

## 配置 {#configuration}

`FilesystemAdapter` 目前没有构造函数选项。存储子目录名（`strata_storage`）和暂存目录（`strata_storage/.strata-staging`）是固定的。

```typescript
// No options — just instantiate
const fsAdapter = new FilesystemAdapter();
```

## 平台说明 {#platform-notes}

### iOS {#ios}

文件放在应用的 `NSDocumentsDirectory` 中，因此默认会包含在 iCloud 备份里。如果你存放的是大型数据或可以重新生成的数据（缓存、派生数据），请在目录上设置资源值 `NSURLIsExcludedFromBackupKey`，把这些文件排除在备份之外；适配器不会自动这样做。

### Android {#android}

文件放在 `Context.getFilesDir()` 中，这是应用内部的私有存储区。不需要文件系统权限（不需要 `READ_EXTERNAL_STORAGE` 或 `WRITE_EXTERNAL_STORAGE`）。

Filesystem 适配器以普通 JSON 保存值，自身不加密。敏感数据请使用 [Secure 适配器](./secure.md)，它会用保存在 Android Keystore 中的密钥加密每个条目。

## 使用场景 {#use-cases}

### 持久保存大型文档 {#persisting-large-documents}

Filesystem 适配器最适合那些对 Preferences 来说太大（它只适合小型值），或者天然对应一个文件的值，例如缓存的 API 响应、用户的草稿或导出的报告。

```typescript
async function cacheApiResponse(endpoint: string, data: unknown) {
  // Use a hash of the endpoint as the key to avoid filesystem-illegal chars
  const key = `cache_${btoa(endpoint).replace(/[^A-Za-z0-9]/g, '_')}`;

  await storage.set(key, data, {
    storage: 'filesystem',
    ttl: 3_600_000, // 1 hour
  });
}
```

### 离线文档存储 {#offline-document-store}

```typescript
class DocumentStore {
  async save(id: string, content: string) {
    await storage.set(`doc_${id}`, { content, savedAt: Date.now() }, {
      storage: 'filesystem',
    });
  }

  async list(): Promise<string[]> {
    const keys = await storage.keys(undefined, { storage: 'filesystem' });
    return keys.filter(k => k.startsWith('doc_')).map(k => k.slice(4));
  }
}
```

## 限制 {#limitations}

- **没有子目录层级**：所有文件都平铺在 `strata_storage/` 目录中。键名里的斜杠会替换为下划线；键不会形成嵌套的文件夹结构。
- **没有事务**：与 SQLite 不同，对同一个键的并发写入可能互相竞争。请每次只在一个执行上下文中使用这个适配器，或者自己加锁。
- **大量小键时比 SQLite 慢**：每个键都需要单独一次文件 I/O。频繁读写小型值时，请优先使用 [SQLite 适配器](./sqlite.md)。
- **浏览器中不可用**：在 Capacitor 运行环境之外，`isAvailable()` 返回 `false`。

## 另请参阅 {#see-also}

- [存储适配器概览](../README.md)
- [SQLite 适配器](./sqlite.md)：更适合大量的小型键值对
- [平台指南：iOS](../../../guides/platforms/ios.md)
- [平台指南：Android](../../../guides/platforms/android.md)
- [真机验证指南](../../../guides/platforms/device-verification.md)
