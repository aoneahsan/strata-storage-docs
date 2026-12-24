---
description: "用 Strata Storage 变更事件让主题在多个浏览器标签页中保持最新。通知不会让写入具有原子性，也不会同步登录会话。"
---

# 跨标签页变更示例

Strata 可以把受支持的共享适配器中的变化通知给另一个浏览器标签页。通知有助于刷新视图；它不会让两个同时进行的写入具有原子性，也不会同步已登录的会话。

## 让主题视图保持最新 {#keep-a-theme-view-current}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: { enabled: true, storages: ['localStorage'] },
});

async function applySavedTheme(): Promise<void> {
  const theme = await storage.get<'light' | 'dark'>('theme', {
    storage: 'localStorage',
  });
  document.documentElement.dataset.theme = theme ?? 'light';
}

const unsubscribe = storage.subscribe(change => {
  if (change.key === 'theme' && change.source === 'remote') {
    void applySavedTheme();
  }
});

await applySavedTheme();
await storage.set('theme', 'dark', { storage: 'localStorage' });
// Call unsubscribe() when this view is removed.
```

收到远程事件的标签页会重新读取值；事件本身不是持久的记录。请在目标浏览器中用两个真实的标签页测试，并重新加载一次。

## 认证边界 {#authentication-boundary}

凭据和会话的有效性由你的服务器或身份提供方掌管。不要把认证令牌放进 `localStorage`，也不要通过 Strata 广播它。对于已有的、由服务器掌管的会话，可以发布一个不含机密的提示，让其他标签页重新向服务器确认：

```typescript
const stopSessionHints = storage.subscribe(change => {
  if (change.key === 'session-check' && change.source === 'remote') {
    void refreshSessionFromServer();
  }
});

await storage.set('session-check', Date.now(), {
  storage: 'localStorage',
});
// Call stopSessionHints() when this view is removed.
```

这个提示不会让标签页登录或退出登录。只有服务器的响应能决定会话状态。

## 限制 {#limits}

- 内存只属于一个页面或进程，所以不能用来跨标签页传递。
- 订阅的持有者被移除时，必须清理订阅。
- 多个标签页修改同一个值时，仍可能互相竞争。当顺序和唯一性重要时，请使用服务器端操作或其他协调机制。
- `StorageOptions` 没有逐次调用的 `syncEnabled` 开关。请在实例上配置同步，并有意识地选择适配器。

可用的配置见[同步参考](../api/features/sync.md)。
