---
title: "处理存储错误"
topics: [examples, errors]
description: "处理 Strata Storage 的失败情况：捕获失败的写入，按顺序尝试持久适配器，并用公开的错误类从加密错误中恢复。"
---

# 处理存储错误

键不存在时，`get()` 返回 `null`。如果适配器不可用、值无效、配额用完或无法读取加密的值，存储操作仍可能被拒绝。请在界面能够显示重试或恢复途径的地方捕获错误。

- [处理失败的写入](#write)
- [按顺序尝试持久适配器](#fallback)
- [加密失败](#encryption)

<a id="write"></a>
## ⚠️ 处理失败的写入 {#write}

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

读到 `null` 不是写入错误，失败的写入也不应该显示为已保存。只有在重新加载后丢失也可以接受时，才把草稿存进内存。

<a id="fallback"></a>
## 🗂️ 按顺序尝试持久适配器 {#fallback}

`storage` 选项可以按可用性列出适配器，但选定之后写入失败，并不保证会改用下一个后端重试。要处理写入失败，请自己逐个尝试适配器：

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

如果以后必须从同一个地方读取，请记下返回的适配器。浏览器可能两种途径都拒绝。

<a id="encryption"></a>
## 🔐 加密失败 {#encryption}

读取加密的值，需要写入时使用的同一个用户密码。使用 `encrypt: true` 之前，请在实例上配置加密；见[加密指南](../guides/features/encryption.md)。`EncryptionError` 让你可以请用户重新输入密码，而不会把值当作不存在。

没有 `StrataConfig.onError` 回调，键不存在时也没有 `NotFoundError`。请在自己的 catch 块中加入错误报告，并避免把值或密码写进日志。
