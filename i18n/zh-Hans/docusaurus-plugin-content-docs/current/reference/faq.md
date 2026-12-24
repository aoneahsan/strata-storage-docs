---
description: "Strata Storage 常见问题解答：支持的运行环境，要不要调用 initialize()，能存哪些值、能存多少，加密的默认设置，多设备和迁移。"
---

# 常见问题

## Strata Storage 提供什么？ {#what-does-strata-storage-provide}

一套键值 API，覆盖浏览器和 Capacitor 适配器。所选的适配器决定持久性和各平台的可用性。核心包没有运行时依赖；React、Vue、Angular、Firebase 和 Capacitor 集成有可选的 peer 依赖。

## 支持哪些运行环境？ {#which-runtimes-are-supported}

标准的浏览器实例会注册 memory、localStorage、sessionStorage、IndexedDB、cookies 和一个基于 Cache、存放 JSON 值的适配器。Capacitor 的 iOS 和 Android 应用可以注册 Preferences、Secure、SQLite 和 Filesystem 适配器。React Native 不是原生适配器支持的运行环境。Node 或 SSR 代码不能假定浏览器或 Capacitor 的全局对象存在。

## 需要调用 `initialize()` 吗？ {#do-i-call-initialize}

`defineStorage()` 和 `strata-storage/default` 中的 `storage` 单例会注册标准的网页适配器，并在首次使用时初始化。手动创建的 `new Strata()` 实例必须先注册适配器，才能初始化或执行操作。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
```

## 可以存哪些值？ {#what-values-can-i-store}

请使用可以用 JSON 序列化的字符串、数字、布尔值、数组、普通对象和 `null`。不支持 `undefined`、函数、symbol 和循环引用。`Date` 会变成 JSON 字符串；需要 `Date` 时，请在应用中重新创建。

## 能存多少？ {#how-much-fits}

这个包没有统一的配额。浏览器策略、浏览模式、数据大小和设备的可用空间都会影响上限；原生存储有自己的限制。可以为 memory 适配器配置 `maxSize`，但它不会预留相应大小的内存。请处理写入失败，并在每个平台上用有代表性的值测试。

## 数据默认加密吗？ {#is-data-encrypted-by-default}

不加密。要加密一个值，请在实例上配置加密，并在写入流程中提供加密密码。在没有开启加密的实例上，单次写入的 `encrypt: true` 标志不会创建加密器。绝不要把固定密码打包进浏览器 JavaScript。注册 Capacitor 之后，原生 Secure 存储使用 iOS Keychain 或 Android Keystore 加密；Strata 不提供生物识别要求。见[加密指南](../guides/features/encryption.md)。

## 一次写入会出现在所有设备上吗？ {#does-one-write-appear-on-every-device}

不会。浏览器、iOS 和 Android 适配器都把值存在本地。浏览器的跨标签页同步可以把受支持的变化通知给另一个标签页，但不会创建跨设备账户，也不裁决同时发生的写入。Firebase 是可选的集成，需要单独设置和认证。

## 可以查询包装层的键或标签吗？ {#can-i-query-wrapper-keys-or-tags}

`query()` 检查的是每个解码后的值的字段。它不会把存储键或 Strata 包装层的元数据当作字段。如果一个值包含 `{ tags: ['work'], score: 80 }`，可以使用这样的条件：

```typescript
const matches = await storage.query({
  tags: { $in: ['work'] },
  score: { $gte: 80 },
});
```

需要按键名过滤时，请用 `keys('prefix')` 或 `keys(/^prefix/)`。

## 怎样迁移现有数据？ {#how-do-i-migrate-existing-data}

Strata 的键前缀和适配器变更，请按[迁移指南](../migration.md)操作。从其他库迁移时，需要自己编写读取旧数据的代码，并测试读取、写入、再读取的完整过程；这份指南不会为每个库提供一套。

## 从哪里开始？ {#where-do-i-start}

安装这个包，完成[快速入门](../quick-start.md)，然后选择一个[适配器](../api/adapters/README.md)。原生应用请按[真机验证](../guides/platforms/device-verification.md)操作。
