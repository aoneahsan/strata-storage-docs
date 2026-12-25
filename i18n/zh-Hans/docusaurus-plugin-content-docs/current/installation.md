---
title: "安装 Strata Storage"
sidebar_position: 2
topics: [installation, capacitor]
description: "用 Node 24.13 或更高版本安装 Strata Storage 5.0.1，验证一次浏览器写入，需要时再加上框架绑定、Capacitor 适配器或 Firebase。"
---

# 安装

Strata Storage 5.0.1 的工具链需要 Node 24.13 或更高版本，并以 ESM 形式发布。核心包没有运行时依赖。框架、Firebase 和 Capacitor 集成是可选的子路径导入，各有自己的 peer 要求。它的原生插件面向 Capacitor 9。5.x 是正在维护的系列：4.x 及更早的版本不再发布新版本。如果你从 4.x 升级，请先阅读[迁移指南](./migration.md#from-4x-to-50)。

## 添加这个包 {#add-the-package}

```bash
yarn add strata-storage
```

使用其他包管理器时，请用它平常的添加命令。核心的浏览器入口是 `strata-storage`。

## 验证一次浏览器写入 {#verify-a-browser-write}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('installation-check', 'ready', { storage: 'memory' });
const result = await storage.get<string>('installation-check', {
  storage: 'memory',
});
console.log(result); // ready
```

`defineStorage()` 会注册标准的网页适配器，并在用到时才初始化。这个 memory 检查可以在浏览器页面中运行，不需要持久存储。接着用你的应用将要使用的适配器完成[快速入门](./quick-start.md)。

## 只在需要时添加框架绑定 {#add-a-framework-binding-only-when-needed}

这个包导出 `strata-storage/react`、`strata-storage/vue` 和 `strata-storage/angular`。请在应用中安装相应框架的 peer 依赖，并按它的[集成示例](./examples/README.md)操作。基本的 `defineStorage()` 调用不需要框架的 Provider 或插件。

## 只在 Capacitor 应用中添加 Capacitor 适配器 {#add-capacitor-adapters-only-in-a-capacitor-app}

用应用的包管理器安装可选的 peer 依赖 `@capacitor/core`，并在安装这个包之后同步原生项目。选择原生后端之前，请先注册适配器：

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('device-setting', 'ready', { storage: 'preferences' });
const result = await storage.get<string>('device-setting', {
  storage: 'preferences',
});
```

这段代码需要正在运行的 Capacitor iOS 或 Android 应用。在浏览器标签页中，注册函数会直接返回，不添加原生适配器。请运行[真机验证步骤](./guides/platforms/device-verification.md)，包括重启应用后再读一次。Secure 适配器使用平台自身的存储，但不提供生物识别提示选项；不要只为这个包添加 Face ID 用途说明。

## 可选的 Firebase 集成 {#optional-firebase-integration}

只有应用使用 [Firebase 集成](./guides/platforms/firebase.md)时，才安装 `firebase` 这个 peer 依赖。它的设置和认证仍由你的应用负责。核心包不提供托管账户，也不提供自动的跨设备同步。

## 加密密码 {#encryption-passwords}

不要把加密密码放进浏览器的 `.env` 文件或编译后的配置：构建工具可能会把它嵌入公开的 JavaScript。加密写入需要开启加密的实例，**并且**由用户或其他合适的运行时流程提供密码。具体选项和对恢复的影响，请看[加密指南](./guides/features/encryption.md)。服务器机密只属于服务器。

## 故障排查 {#troubleshooting}

- “No available storage adapters” 通常表示手动创建的 `new Strata()` 实例没有注册适配器。请用 `defineStorage()` 取得标准的浏览器适配器，或明确注册适配器。
- 在普通浏览器页面中无法选择原生适配器。请检查 Capacitor 注册和设备运行环境。
- 如果加密写入因缺少密码而抛出错误，请通过应用流程提供密码；不要屏蔽这个失败，也不要把固定密码打包进去。

更多错误情况见[故障排查](./reference/troubleshooting.md)。
