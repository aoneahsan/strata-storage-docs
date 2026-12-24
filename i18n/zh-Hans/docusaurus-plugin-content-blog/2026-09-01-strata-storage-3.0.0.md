---
slug: strata-storage-3-0-0
title: "Strata Storage 3.0.0"
date: 2026-09-01
description: "Strata Storage 3.0.0 给 localStorage 和 sessionStorage 的键加上 strata: 前缀，并在读取时移动现有的 2.x 键，附迁移步骤。"
---

网页适配器现在给键加上 strata: 前缀，并自动迁移现有数据。

<!-- truncate -->

**不兼容变更：网页适配器现在给键加上 `strata:` 前缀。** 一行配置就能恢复旧行为，现有数据会在读取时自行迁移；但升级之前请先读迁移说明，因为在这个库之外读取物理键的程序必须关闭前缀。

## 不兼容变更 {#breaking}

- **`localStorage` 和 `sessionStorage` 的键现在写在 `strata:` 之下。** 导出了 `DEFAULT_WEB_KEY_PREFIX`。在这个版本之前，默认前缀是空字符串，所以这个库的键没有前缀，混在同源其他脚本的键之中。2.9.0 让这种做法变得*安全*：只有值是 `StorageValue` 包装时，键才算我们的。这个版本让它变得*整洁*，从名称也能认出我们的键。
  - `cookies` 不变：它默认就用 `strata_`，移动它们只会破坏现有的 cookies，没有任何好处。
  - `indexedDB` 和 `cache` 有自己命名的存储，`memory` 有自己的 Map，URL 适配器已经给参数加了前缀。它们都不会与其他脚本的键冲突，所以都不变。
  - `namespace` 是另一套机制，不受影响。物理键是 `<keyPrefix><namespace>:<key>`。

## 新增 {#added}

- **`keyPrefix`**：设为 `false`（或 `''`）恢复 3.0 之前的行为，或设为字符串使用你自己的前缀。逐个适配器设置的 `adapters.localStorage.prefix` 仍然优先。
- **`migrateLegacyKeys`**（默认 `true`）：读取时接管 3.0 之前没有前缀的条目。

## 迁移 {#migration}

**大多数用户什么都不用做。** 在 `strata:<key>` 找不到时，适配器会查找不带前缀的 `<key>`，如果值是我们的，就把它移到前缀之下并返回。你的数据一直可以访问。

这次迁移有三个特性，每个都在浏览器中验证过：

- **逐个键、在读取时进行，绝不一次性全部移动。** 全部移动会接管同源所有没有前缀的包装记录，包括关闭了前缀的实例，或仍在使用 2.x 的相邻应用的键。
- **绝不接管不属于我们的值。** 正是 2.9.0 的包装检查让迁移变得安全。特意放进去的 `_cltk` 会原封不动地留在原处。
- **绝不覆盖。** 带前缀的键已有值时以它为准，旧条目保持不变。

🔴 **如果这个库之外有程序直接读取物理键，请设置 `keyPrefix: false`**，例如在任何模块加载之前运行的首屏主题脚本，或读取自身级别的日志程序。它们知道确切的键名，而前缀会在它们不知情时改掉键名。迁移能让*数据*通过这个库继续可用，但修不了写死键名的读取程序。

```typescript
// Frozen physical key names, or an external reader — keep 2.x behaviour:
export const storage = defineStorage({ keyPrefix: false });
```

🔴 **两个应用共用一个源，其中一个仍在使用 2.x：** 在已升级的那个上设置 `migrateLegacyKeys: false`，免得它移走另一个仍在读取的键。更好的做法是给每个应用一个 `namespace`，它们在这个版本之前就已经在冲突了。

## 修复 {#fixed}

- **活动的计时器不再让 Node 进程一直运行。** `setInterval` 会让事件循环保持开启，所以创建了实例的短脚本（构建步骤、命令行工具、SSR 预热）除非也调用 `close()`，否则永远不会退出。实测：一个只做一次 `set`/`get` 的脚本会一直挂起，直到 120s 时被终止，现在会立即退出。三个计时器（适配器 TTL、跨适配器清理、自动备份）都做了 `unref`；在浏览器中没有任何影响。

完整历史：[更新日志](/reference/changelog)。安装：`yarn add strata-storage@3.0.0`。

更新之前，请阅读[键前缀和 3.0.0 迁移](/configuration#key-prefix)：它说明旧键什么时候移动，以及怎样用 `keyPrefix: false` 保留原始键。
