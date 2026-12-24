---
sidebar_position: 3
title: "快速入门：写入并读取一个值"
sidebar_label: "快速入门"
description: "安装 Strata Storage，用自带的网页适配器写入、读取并删除第一个值，为你的应用配置一个实例，然后选择接下来要看的指南。"
---

# 快速入门

第一次 `set()` 需要一个可用的适配器。`strata-storage/default` 中的 `storage` 实例会注册标准的网页适配器，并在首次使用时初始化。你不需要创建或初始化它。

<a id="install"></a>
## 📦 安装 {#install}

```bash
yarn add strata-storage
```

这个包只提供 ESM，工具链需要 [Node 24.13 或更高版本](https://github.com/aoneahsan/strata-storage/blob/main/package.json)。它没有运行时依赖。React、Vue、Angular、Firebase 和 Capacitor 集成是可选的子路径导入，各有自己的 peer 要求。

<a id="write-and-read-a-value"></a>
## 🛠️ 写入并读取一个值 {#write-and-read-a-value}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');

console.log(draft?.title); // First pass

await storage.remove('draft');
console.log(await storage.has('draft')); // false
```

默认的偏好顺序是 `localStorage`、`indexedDB`、`sessionStorage`，然后是 `memory`。这个实例还会注册 `cookies` 和 `cache`；不带 storage 选项的 `keys()`、`clear()` 和 `size()` 会覆盖所有已注册的适配器。`subscribe()` 会监听支持变更事件的已注册适配器。URL 适配器已导出，但必须明确注册。调用大范围的 `clear()` 之前，请先看[存储选择](/configuration#storage-selection)。

提供 `T` 时，`get<T>()` 返回 `T | null`；不提供时，结果是 `unknown | null`。类型参数只是向 TypeScript 描述你的数据，不会在运行时校验已存的数据。

<a id="configure-one-instance-for-your-app"></a>
## ⚙️ 为你的应用配置一个实例 {#configure-one-instance-for-your-app}

需要不同的适配器偏好或功能组合时，使用 `defineStorage()`。它会注册标准的网页适配器，并和 `storage` 一样在用到时才初始化。

```typescript
import { defineStorage } from 'strata-storage';

export const appStorage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await appStorage.set('theme', 'dark');
const theme = await appStorage.get<string>('theme');
```

`defaultStorages` 设置偏好顺序；它**不**限制注册哪些适配器。要排除某个适配器，请在配置中使用 `adapters: { <name>: false }`。[配置](/configuration)说明了适配器选项，以及从 3.0 起 `localStorage` 和 `sessionStorage` 使用的 `strata:` 键前缀。

<a id="choose-a-framework-or-native-guide"></a>
## 📱 选择框架或原生指南 {#choose-a-framework-or-native-guide}

核心 API 不需要 provider 就能工作。要配合框架，先用 `defineStorage()` 创建实例，再绑定它：

- [React](/examples/frameworks/react)：用 `createStrataHooks()` 绑定 hooks。
- [Vue](/examples/frameworks/vue)：用 `createStrataComposables()` 绑定组合式函数。
- [Angular](/examples/frameworks/angular)：通过 `provideStrata()` 提供实例。

在 iOS 和 Android 上，注册 Capacitor 适配器，运行 `yarn cap sync`，并在设备上验证读写。浏览器测试不会检验 Keychain、Android Keystore 加密、SQLite 或原生文件系统。请按[真机验证指南](/guides/platforms/device-verification)操作。

<a id="explore-feature-guides-and-limits"></a>
## 🎛️ 了解各项功能和限制 {#explore-feature-guides-and-limits}

- [加密](/guides/features/encryption)和[压缩](/guides/features/compression)需要主动开启，并使用异步 API。
- [过期时间](/api/features/ttl)支持绝对或滑动 TTL。
- [查询](/guides/features/queries)会过滤已存的值；Strata Storage 仍然是客户端键值存储，不是多用户数据库。
- [键前缀迁移](/configuration#key-prefix)在读取时移动符合条件的 2.x `localStorage` 和 `sessionStorage` 键，而不是一次性全部移动。
- 如果一个浏览器应用只需要 `localStorage`，直接使用它就好。

<a id="api-reference"></a>
## ➡️ API 参考 {#api-reference}

打开 [API 参考](/api/core/strata)查看方法和选项的约定，或试试[基本用法示例](/examples/basic-usage)再做一次写入和读回。
