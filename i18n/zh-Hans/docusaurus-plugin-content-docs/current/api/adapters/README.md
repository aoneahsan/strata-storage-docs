---
description: "对比 Strata Storage 的各个适配器：每个把值存在哪里、哪个平台能读取它们，以及选择之前需要确认的能力限制。"
---

# 存储适配器

Strata Storage 用同样的键值操作访问不同的存储后端。所选的适配器决定值放在哪里、哪个平台能读取它们。

## 适配器一览 {#adapter-map}

| 适配器 | 在哪里运行 | 存储什么 | 设置 |
|---|---|---|---|
| [Memory](./web/memory.md) | JavaScript 运行环境 | 临时的值，重新加载即清空 | 包含在默认的网页适配器中 |
| [LocalStorage](./web/localstorage.md) | 浏览器页面 | 单个源的持久值 | 包含在默认的网页适配器中 |
| [SessionStorage](./web/sessionstorage.md) | 浏览器页面 | 单个标签页会话的值 | 包含在默认的网页适配器中 |
| [IndexedDB](./web/indexeddb.md) | 浏览器页面 | 持久的键值数据 | 包含在默认的网页适配器中 |
| [Cookies](./web/cookies.md) | 浏览器页面 | 浏览器 cookie 中的小型值 | 包含在默认的网页适配器中 |
| [Cache](./web/cache.md) | 浏览器页面 | 由 Cache API 保存、可用 JSON 序列化的键值数据 | 包含在默认的网页适配器中 |
| [URL](./web/url.md) | 浏览器页面 | 查询字符串或 hash 中可分享的少量界面状态 | 明确注册 `URLAdapter` |
| [Preferences](./capacitor/preferences.md) | Capacitor iOS/Android | 原生应用的偏好设置 | 注册 Capacitor 适配器 |
| [Secure](./capacitor/secure.md) | Capacitor iOS/Android | 经 Keychain 或 Android Keystore 加密的值 | 注册 Capacitor 适配器 |
| [SQLite](./capacitor/sqlite.md) | Capacitor iOS/Android | 由原生 SQLite 保存的键值数据 | 注册 Capacitor 适配器 |
| [Filesystem](./capacitor/filesystem.md) | Capacitor iOS/Android | 每个键一个 JSON 文件 | 注册 Capacitor 适配器 |

浏览器配额、原生存储上限和延迟，会随浏览器、设备、数据大小和操作而不同。这张表不承诺容量，也不是性能测试结果。请在你发布的每个平台上测试读取路径；原生适配器仍然必须经过[真机验证](../../guides/platforms/device-verification.md)。

## 选择适配器 {#choose-an-adapter}

`defineStorage()` 会注册标准的浏览器适配器，并在第一次操作时初始化。没有明确的 `storage` 选项时，Strata 会按顺序尝试配置的 `defaultStorages`，使用第一个已注册且可用的适配器。它不会按速度、可靠性或容量给适配器排名。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'Working copy' });
const draft = await storage.get<{ title: string }>('draft');
```

要使用某个特定的适配器，请写出它的名称。回退列表会按你选择的顺序尝试：

```typescript
await storage.set('draft', { title: 'Working copy' }, { storage: 'indexedDB' });
await storage.set('session-note', 'editing', {
  storage: ['sessionStorage', 'memory'],
});
```

选择 `preferences`、`secure`、`sqlite` 或 `filesystem` 之前，先注册原生适配器：

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const nativeStorage = defineStorage();
await registerCapacitorAdapters(nativeStorage);
await nativeStorage.set('device-setting', 'on', { storage: 'preferences' });
```

原生示例需要 Capacitor 运行环境和真机验证。Secure 适配器使用平台自身的机制，但 Strata 的公开选项不会请求生物识别，也不承诺密钥由硬件保护。不要把浏览器测试当作原生行为的证明。

## 能力边界 {#capability-boundary}

Strata API 提供的是键值操作。它的 IndexedDB 和 SQLite 适配器使用各自底层的存储系统，但 Strata 不会通过 `storage` 提供原生数据库事务、索引或原始 SQL。需要这些功能时，请直接使用平台 API。Cache 适配器存储可序列化的值，而不是 `Request`/`Response` 对象或 service worker 的请求缓存；这类任务请直接使用浏览器的 Cache API。

适配器注册之后，`storage.getCapabilities(name)` 会报告它声明的能力。能力标志描述的是适配器接口，不能代替运行时的可用性检查，也不能代替一次读取/写入/再读取的测试。

要自己实现并注册适配器，请看[自定义适配器指南](../../guides/advanced/custom-adapters.md)。可选的 Firebase 适配器请按 [Firebase 指南](../../guides/platforms/firebase.md)设置，之后再明确选择它们。
