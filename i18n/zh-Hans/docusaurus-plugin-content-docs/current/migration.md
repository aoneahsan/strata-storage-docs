---
title: "Strata Storage 迁移指南"
sidebar_position: 9
topics: [migration, capacitor, web]
description: "升级到当前的 Strata Storage 设置：网页端用 defineStorage()，按需注册 Capacitor 适配器，现有的键会怎样，以及如何检查。"
---

# Strata Storage 迁移指南

主包导出 `Strata` 类，但 `new Strata()` 一开始**没有注册任何适配器**。标准的网页适配器组合请用 `defineStorage()`，或者在调用存储方法之前明确注册适配器。原生适配器在 `strata-storage/capacitor` 入口中。

## 从 4.x 到 5.0 {#from-4x-to-50}

**4.x 已经关闭，不再发布新版本。** 请使用 5.x。

**读取失败会抛出错误。** 四个原生存储、`localStorage`、`sessionStorage` 和 Cache API 上的 `get()`，过去在什么都没存和读取失败时都返回 `null`。现在，失败会以新的 `StorageReadError`（`code: 'STORAGE_READ_FAILED'`）拒绝；`null` 表示什么都没存。如果你把 `null` 当作“已退出登录”，以后就不会再因为密钥存储被锁住而让用户退出登录了。

```typescript
import { StorageReadError } from 'strata-storage';

try {
  const session = await storage.get('session', { storage: 'secure' });
  if (session === null) showSignIn();
} catch (error) {
  if (error instanceof StorageReadError) retryLater();
  else throw error;
}
```

**`secure` 绝不回退到未加密的存储。** 在设置了 `defaultStorages: ['secure', 'localStorage']` 而没有注册原生适配器时，4.x 会把值写入 `localStorage`。5.0 会抛出错误。设置 `allowInsecureFallback: 'web'` 可以只在浏览器中允许这样做，设为 `true` 则在任何地方都允许。列表中其他没有注册的存储仍会被跳过，并在控制台给出一次警告。

```typescript
const storage = defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
await registerCapacitorAdapters(storage);
```

**现成的 `storage` 移到了 `strata-storage/default`，** `ensureInitialized` 和默认导出也一起移过去。导入 `strata-storage` 不再创建实例。从中取一个小导出，现在 gzip 后只有 0.3 kB，以前是 20.4 kB。调用 `defineStorage()` 的应用仍然带着网页适配器，体积增加 0.9 kB。

```diff
- import { storage } from 'strata-storage';
+ import { storage } from 'strata-storage/default';
```

**`strata-storage/capacitor` 会自己导入 `@capacitor/core`。** 它以前在 `window.Capacitor` 上查找插件，而这只有在应用加载了 `@capacitor/core` 之后才有效。在那之前，每个原生存储都会报告自己不可用，而且再也不会恢复。

**插件的浏览器版本不再提供 `secure`。** 它以前把这些值以明文存在 IndexedDB 中。

**Android 加密使用保存在 Android Keystore 中的密钥**（条目用 AES-256-GCM，名称用 HMAC-SHA256），取代 Jetpack 中已弃用的 `EncryptedSharedPreferences`。4.x 写入的值会在第一次被读取时移到新文件；只有新副本写到磁盘之后，旧副本才会删除。Gradle 的弃用提示也没有了。如果你自己的原生代码直接打开旧文件，请改为通过 Strata 读取这些值。

## 网页端设置 {#web-setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

这个工厂函数会注册网页适配器，并在第一次操作时才初始化。自己调用 `initialize()` 是可选的。手动使用 `new Strata()` 时，必须在使用之前调用 `registerWebAdapters(storage)` 或 `storage.registerAdapter(...)`。

## Capacitor 设置 {#capacitor-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: Capacitor.isNativePlatform()
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First draft' });
```

`registerCapacitorAdapters()` 会在原生 Capacitor 平台上注册 Preferences、SQLite、Secure 和 Filesystem，然后刷新实例。在浏览器中，它不做任何原生注册。请从 Capacitor 子路径导入它，而不是从包的根入口。

## 现有的键 {#existing-keys}

网页端的 `localStorage` 和 `sessionStorage` 适配器现在写入时使用 `strata:` 物理键前缀。读取时，库可以接管自己以前写入的、没有前缀的包装记录。如果有外部脚本在 Strata 加载之前直接读取物理键，请配置 `keyPrefix: false`，并在升级前测试那个脚本；[配置](./configuration.md#key-ownership)说明了归属检查。

## 验证迁移 {#verify-the-migration}

1. 用包当前的导出构建，并检查每个自定义的 `new Strata()` 实例是否注册了适配器。
2. 读取一个升级前就有的键，写入一个新值，重新加载后再读回来。
3. 在 iOS 和 Android 上，同步原生项目，并按[真机验证指南](./guides/platforms/device-verification.md)操作。浏览器测试无法证明原生持久化。
