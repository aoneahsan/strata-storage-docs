---
title: "从 @capacitor-community/sqlite 迁移"
sidebar_label: "从 @capacitor-community/sqlite 迁移"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "如果 @capacitor-community/sqlite 数据库其实只是一张键值表：SQL 调用对应的 Strata Storage 写法、怎样复制数据表，以及什么时候该留下。"
---

# 从 @capacitor-community/sqlite 迁移

大多数使用这个插件的应用应该继续用它。它提供 SQL、连接查询、SQLCipher 和 Electron 支持，而 Strata 的 `sqlite` 适配器一样都没有：你不能对它写 SQL。这篇指南针对的是数据库最后只变成一张键值表的情况。

## SQL 语句和对应的键值写法 {#sql-statements-and-their-key-value-stand-ins}

| @capacitor-community/sqlite | Strata Storage |
|---|---|
| `db.run('INSERT OR REPLACE ...', [key, value])` | `storage.set(key, value, { storage: 'sqlite' })` |
| `db.query('SELECT value ... WHERE key = ?', [key])` | `storage.get(key, { storage: 'sqlite' })` |
| `db.run('DELETE ... WHERE key = ?', [key])` | `storage.remove(key, { storage: 'sqlite' })` |
| `db.query('SELECT key ...')` | `storage.keys(undefined, { storage: 'sqlite' })` |
| `db.query('SELECT ... WHERE field = ?')` | `storage.query({ field }, { storage: 'sqlite' })`，会扫描每个值 |

## 复制数据表 {#copy-the-table}

这里假定有一张名为 `kv` 的表，`key` 和 `value` 两个文本列中存放 JSON。请按你的表修改 SQL。

```ts
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveKeyValueTable(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:sqlite', { storage: 'sqlite' })) return;
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  const db = await sqlite.createConnection('app', false, 'no-encryption', 1, false);
  await db.open();
  const { values = [] } = await db.query('SELECT key, value FROM kv');
  for (const row of values as { key: string; value: string }[]) {
    await storage.set(row.key, JSON.parse(row.value), { storage: 'sqlite' });
  }
  await sqlite.closeConnection('app', false);
  await storage.set('moved:sqlite', true, { storage: 'sqlite' });
}
```

Strata 写入自己的数据库，除非另行配置，否则名为 `strata_storage`，所以在你删除之前，旧文件不会被动过。如果旧数据库用 SQLCipher 加密，请用匹配的模式和密码短语打开它，并先决定在新的一边怎样保护这些值：Strata 的[加密](../guides/features/encryption.md)不是 SQLCipher。它存储什么，见 [sqlite 适配器](../api/adapters/capacitor/sqlite.md)。

移除插件之前，请在[每台设备](../guides/platforms/device-verification.md)上读取一个迁移后的键。

## 这个插件的页面，简单说 {#the-plugins-pages-briefly}

我们在 2026 年 12 月 24 日查看了该插件的页面和 npm 条目。在我们对比的能力中，它们只说明了一点：它依赖 jeep-sqlite。网页存储、URL、Keychain、Android 安全存储、原生偏好设置，以及网页和原生共用的 API 都没有提到，所以表中只有这一行。请把它们理解为“没有答案”，而不是“没有”。[自己查看 @capacitor-community/sqlite](https://github.com/capacitor-community/sqlite)，或打开[并排对比页面](https://stratastorage.aoneahsan.com/compare/capacitor-community-sqlite)。

| 存储或能力 | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| 没有运行时依赖 | 否。依赖 jeep-sqlite（[来源](https://registry.npmjs.org/@capacitor-community/sqlite/latest)，2026 年 12 月 24 日） | 是 |

| 包的信息 | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| 许可证 | MIT（[来源](https://registry.npmjs.org/@capacitor-community/sqlite/latest)） | MIT（[来源](https://registry.npmjs.org/strata-storage/latest)） |
| npm 版本 | 9.0.0 | 5.0.1 |
| 打包大小 | gzip 后 3,776 字节，压缩后 23,530 字节，版本 9.0.0，2026 年 12 月 24 日。只计 JavaScript 部分，不包括原生代码 | gzip 后 23,285 字节，压缩后 83,954 字节，版本 5.0.1，2026 年 12 月 25 日 |
| 每周下载量 | 344,870，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/@capacitor-community/sqlite)） | 220，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

两个大小都由我们自己在 2026 年 12 月 24 日测量：esbuild 0.28.2，整个主入口，压缩，不含 peer 依赖，然后 gzip。
