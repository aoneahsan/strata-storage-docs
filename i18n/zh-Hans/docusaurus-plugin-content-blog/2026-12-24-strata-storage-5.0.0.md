---
slug: strata-storage-5-0-0
title: "Strata Storage 5.0.0"
description: "五项修复，针对的都是数据无法访问或没有加密时 Strata 却悄悄继续运行的情况。其中四项会改变你的代码看到的结果，所以这是一个主版本。"
date: 2026-12-24
authors:
  - name: Strata Storage team
    title: Contributors to the package
---

## Strata Storage 5.0.0 改了什么？ {#what-changed-in-strata-storage-500}

五项修复，针对的都是数据无法访问或没有加密时 Strata 却悄悄继续运行的情况。其中四项会改变你的代码看到的结果，所以这是一个主版本。

<!-- truncate -->

### 不兼容变更 {#breaking}

- **读取失败会抛出错误。** 四个原生存储、`localStorage`、`sessionStorage` 和 Cache API 上的 `get()`，过去在什么都没存和读取失败时都返回 `null`。现在，失败会以新的 `StorageReadError`（`code: 'STORAGE_READ_FAILED'`）拒绝；`null` 表示什么都没存。如果你把 `null` 当作“已退出登录”，以后就不会再因为密钥存储被锁住而让用户退出登录了。
- **`secure` 绝不回退到未加密的存储。** 在设置了 `defaultStorages: ['secure', 'localStorage']` 而没有注册原生适配器时，4.x 会把值写入 `localStorage`。5.0 会抛出错误。设置 `allowInsecureFallback: 'web'` 可以只在浏览器中允许这样做，设为 `true` 则在任何地方都允许。列表中其他没有注册的存储仍会被跳过，并在控制台给出一次警告。
- **现成的 `storage` 移到了 `strata-storage/default`，** `ensureInitialized` 和默认导出也一起移过去。导入 `strata-storage` 不再创建实例。从中取一个小导出，现在 gzip 后只有 0.3 kB，以前是 20.4 kB。调用 `defineStorage()` 的应用仍然带着网页适配器，体积增加 0.9 kB。
- **`strata-storage/capacitor` 会自己导入 `@capacitor/core`。** 它以前在 `window.Capacitor` 上查找插件，而这只有在应用加载了 `@capacitor/core` 之后才有效。在那之前，每个原生存储都会报告自己不可用，而且再也不会恢复。
- **插件的浏览器版本不再提供 `secure`。** 它以前把这些值以明文存在 IndexedDB 中。

### 变更 {#changed}

- **Android 加密使用保存在 Android Keystore 中的密钥**（条目用 AES-256-GCM，名称用 HMAC-SHA256），取代 Jetpack 中已弃用的 `EncryptedSharedPreferences`。4.x 写入的值会在第一次被读取时移到新文件；只有新副本写到磁盘之后，旧副本才会删除。Gradle 的弃用提示也没有了。如果你自己的原生代码直接打开旧文件，请改为通过 Strata 读取这些值。
- 原生错误的消息中会写明原因。
- 开发依赖和演示应用都使用当前版本。

### 修复 {#fixed}

- 如果一个标签页的 IndexedDB 连接或 Cache 被另一个标签页关闭，它会在下一次调用时重新打开。以前要重新加载页面才能恢复。
- iOS：存储类不再把 Objective-C 无法表示的方法标记为 `@objc`，Swift 编译器会拒绝这种写法。这个版本的 iOS 源代码没有编译过；如果你的构建报错，请提交 issue。
- Android 和 iOS 会报告损坏的 SQLite 行或文件，不再把它当作不存在。

### 弃用 {#deprecated}

- **4.x 已经关闭，不再发布新版本。** 请使用 5.x。请按[迁移步骤](https://stratastorage-docs.aoneahsan.com/migration/#from-4x-to-50)操作。

```bash
yarn add strata-storage@5.0.0
```

版本记录请看[完整的更新日志](https://stratastorage-docs.aoneahsan.com/reference/changelog/)。
