---
description: "按需要分组的 Strata Storage 示例：基本调用、加密和 TTL 等功能、网页和原生平台、框架绑定，以及真实场景中的用法。"
---

# Strata Storage 示例

这个目录包含实用的示例，展示怎样在各种场景中使用 Strata Storage。

## 基础示例 {#basic-examples}

- [基本用法](./basic-usage.md) - 简单的 get/set 操作
- [配置](./configuration.md) - 各种配置选项
- [错误处理](./error-handling.md) - 处理存储错误

## 功能示例 {#feature-examples}

- [加密](./encryption.md) - 安全地存储数据
- [压缩](./compression.md) - 数据压缩示例
- [TTL/过期](./ttl-expiration.md) - 自动过期的数据
- [跨标签页同步](./cross-tab-sync.md) - 多个标签页同步
- [查询](./queries.md) - 高级数据查询
- [迁移](./migrations.md) - 数据迁移示例

## 平台示例 {#platform-examples}

- [网页应用](./web-app.md) - 在浏览器中使用
- [React Native](./react-native.md) - 包的支持范围和替代方案
- [Capacitor 应用](./capacitor-app.md) - 使用 Capacitor 插件
- [Ionic 应用](./ionic-app.md) - 与 Ionic 框架集成

## 框架示例 {#framework-examples}

- [React Hooks](./react-hooks.md) - 使用 React 集成
- [Vue 组合式函数](./vue-composables.md) - 与 Vue 3 集成
- [Angular 服务](./angular-services.md) - 与 Angular 集成

## 进阶示例 {#advanced-examples}

- [多个存储](./multi-storage.md) - 使用多种存储类型
- [性能优化](./performance.md) - 优化速度
- [离线支持](./offline-support.md) - 构建离线优先的应用
- [数据同步](./data-sync.md) - 与后端同步

## 真实场景示例 {#real-world-examples}

- [用户认证](./user-auth.md) - 由服务器掌管的会话和本地界面状态
- [购物车](./shopping-cart.md) - 电商购物车管理
- [保存表单数据](./form-persistence.md) - 保存表单进度
- [缓存管理](./cache-management.md) - 缓存 API 响应
- [分析跟踪](./analytics.md) - 存储分析数据

## 运行示例 {#running-examples}

有些页面给出完整的代码；另一些只展示应用流程的一部分，需要你自己的数据、服务器或框架设置。请从经过验证的浏览器写入并读回开始：

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
const draft = await storage.get<string>('draft');
```

完整的应用请看仓库中的[演示应用](https://github.com/aoneahsan/strata-storage/tree/main/example-apps/demo-app)。
