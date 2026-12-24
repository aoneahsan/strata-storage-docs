---
description: "Strata Storage 需要主动开启的恢复功能，保护不能悄悄丢失的数据：完整性校验和、持久写入、带读取修复的镜像，以及快照备份。"
---

# 恢复和完整性

## 概览 {#overview}

Strata Storage 提供一组需要主动开启的恢复功能，保护不能悄悄丢失的数据：完整性校验和、持久写入、带读取修复的镜像，以及经过完整性验证的快照。在 `2.5.0` 中加入。**这里的每项功能默认都是关闭的**，因为每项都有额外开销，请只为真正需要的数据开启。

## 功能 {#features}

- **完整性校验和**：用快速的 FNV-1a 校验和，在读取时发现意外损坏。
- **持久写入**：把每次写入读回来，重试直到确认成功。
- **镜像**：把写入复制到备份适配器，在数据损坏或主存储缺少该值时从中恢复（读取修复）。
- **快照和自动备份**：生成可携带、经校验和验证的备份，并定时执行。

## 完整性校验和 {#integrity-checksums}

在实例上用 `integrity: true` 开启，或逐次调用时用 `{ verify: true }`。Strata 会为每个存储的值计算 FNV-1a 校验和，并在每次读取时验证。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ integrity: true });

await storage.set('config', settings);     // checksum stored alongside the value
const config = await storage.get('config'); // verified on read
```

读取未通过验证时，Strata 按以下顺序处理：

1. 如果配置了 `mirror`，尝试从镜像进行读取修复（见下文）。
2. 否则，如果传入了 `{ ignoreCorruption: true }`，返回 `null`。
3. 否则，抛出类型明确的 `IntegrityError`。

```typescript
import { IntegrityError } from 'strata-storage';

try {
  const value = await storage.get('config');
} catch (error) {
  if (error instanceof IntegrityError) {
    // The stored value did not match its checksum.
  }
}

// Or degrade gracefully:
const value = await storage.get('config', { ignoreCorruption: true }); // null if corrupted
```

> **如实说明：** 这些校验和使用 **FNV-1a，它不是密码学算法**。它们能以很低的成本发现*意外*损坏：写入被截断、比特翻转、只存了一部分。它们**不能**抵御蓄意篡改：能修改值的攻击者也能重新计算校验和。要防篡改，请使用[加密功能](../../guides/features/encryption.md)。

### 独立的校验和辅助函数 {#standalone-checksum-helpers}

校验和函数已导出，可以直接使用：

```typescript
import { computeChecksum, verifyChecksum } from 'strata-storage';

const sum = computeChecksum({ a: 1 });          // 8-char hex string
const ok = verifyChecksum({ a: 1 }, sum);        // true
verifyChecksum({ a: 1 }, undefined);             // true — nothing to verify
```

没有提供校验和时，`verifyChecksum` 返回 `true`，所以可以放心地无条件调用。

## 持久写入 {#durable-writes}

在实例上用 `durableWrites: true` 开启，或逐次调用时用 `{ durable: true }`。写入之后，Strata 会把值读回来比对校验和，不一致就重试。如果几次尝试之后仍无法确认写入，就抛出 `StorageError`。

```typescript
const storage = defineStorage({ durableWrites: true });
await storage.set('order', order); // confirmed written, or throws StorageError
```

每次写入会因此多一次读取。请用于不能丢失的写入，不要用于高频的关键路径。

## 镜像（读取修复） {#mirroring-read-repair}

`mirror: [storageType, ...]` 会把每次写入和删除复制到列出的备份存储类型。当主存储读不到值，或完整性检查发现损坏时，Strata 会从第一个仍能通过验证的镜像恢复该值，并就地修复主存储。

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  integrity: true,        // needed for corruption detection
  mirror: ['indexedDB'],  // localStorage is primary; indexedDB is the backup
});

await storage.set('profile', profile); // written to localStorage AND indexedDB
const profile = await storage.get('profile'); // repaired from indexedDB if localStorage is corrupt
```

镜像适配器必须在实例上注册（默认的网页适配器已包括 `localStorage` 和 `indexedDB`）。镜像失败会写入日志，但绝不会阻止主操作。

## 快照和自动备份 {#snapshots--auto-backup}

### snapshot() / restore() {#snapshot--restore}

`snapshot()` 把所有数据（包括元数据）导出为一个可携带的字符串，其中带有校验和清单。`restore()` 会验证这个校验和，备份损坏时抛出 `IntegrityError`。`restore()` 也接受没有清单的原始 `export()` 字符串。

```typescript
const backup = await storage.snapshot();   // store/download this string
await storage.restore(backup);             // validates checksum, then restores
```

快照内容会连同完整的值包装一起恢复，所以 TTL、标签、加密标志和校验和在恢复之后都会保留（`import()` 则不同，它会通过 `set()` 重新包装值）。

### 定时自动备份 {#scheduled-auto-backup}

`autoBackup` 会定期把快照写到一个持久的适配器：

```typescript
const storage = defineStorage({
  autoBackup: {
    interval: 5 * 60_000,   // every 5 minutes
    storage: 'indexedDB',   // where to write the snapshot
    key: '__strata_backup__', // optional, this is the default
  },
});
```

调用 `storage.close()` 时，计时器会自动清除。

## 配置参考 {#configuration-reference}

| 配置字段 | 逐次调用选项 | 默认值 | 效果 |
|--------------|-----------------|---------|--------|
| `integrity: boolean` | `verify: boolean` | 关闭 | 为每个值计算并验证 FNV-1a 校验和。 |
| `durableWrites: boolean` | `durable: boolean` | 关闭 | 把每次写入读回来验证，不一致就重试。 |
| `mirror: StorageType[]` | — | 无 | 把写入和删除复制到备份；损坏或缺失时进行读取修复。 |
| `autoBackup: { interval, storage, key? }` | — | 无 | 定期对持久适配器执行 `snapshot()`。 |
| — | `ignoreCorruption: boolean` | 关闭 | 完整性检查失败时（镜像修复之后），返回 `null` 而不是抛出错误。 |

## 成本和取舍 {#cost--trade-offs}

- 完整性检查会在每次读写时为每个值增加一次小型哈希计算。
- 持久写入会让每次写入多一次读取。
- 镜像会让写入成本随镜像数量成倍增加。
- 自动备份每次都会序列化所有数据，请选择与数据量相称的间隔和持久适配器。

除非整个存储都必须能够恢复，否则请按数据集开启，不要全局开启。

## 另请参阅 {#see-also}

- [Strata 类 API](../core/strata.md)：`snapshot()`、`restore()` 和恢复配置
- [错误类](../core/errors.md)：`IntegrityError`、`StorageError`
- [加密](../../guides/features/encryption.md)：用于防篡改（校验和不是密码学算法）
