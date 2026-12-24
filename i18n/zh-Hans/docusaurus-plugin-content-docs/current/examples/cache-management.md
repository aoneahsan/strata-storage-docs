---
description: "用 Strata Storage 缓存 JSON 数据，并让 TTL 丢弃陈旧条目：读穿透缓存、让一类键失效，以及测量缓存是否有帮助。"
---

# 缓存管理示例

只有当缓存未命中时能重新取得数据，缓存才有用。这些示例把 JSON 数据缓存在浏览器适配器中，并让 TTL 删除陈旧条目。Strata 的 Cache 适配器存储可用 JSON 序列化的键值数据，它不是浏览器的 `Request`/`Response` 缓存。

## 读穿透缓存 {#read-through-cache}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'api-cache' });

type Profile = { id: string; name: string };

async function getProfile(id: string): Promise<Profile> {
  const key = `profile:${id}`;
  const cached = await storage.get<Profile>(key, { storage: 'indexedDB' });
  if (cached !== null) return cached;

  const response = await fetch(`/api/profiles/${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error('Profile request failed');
  const profile = await response.json() as Profile;

  await storage.set(key, profile, {
    storage: 'indexedDB',
    ttl: 5 * 60 * 1000,
  });
  return profile;
}
```

端点和响应的形状由你的应用决定。信任服务器响应之前请先校验，如果网络读取或本地写入失败，请显示错误。缓存的资料在 TTL 到期之前可能是陈旧的；请选择适合你的数据的 TTL。

## 让一类键失效 {#invalidate-a-key-family}

```typescript
await storage.clear({ storage: 'indexedDB', prefix: 'profile:' });
```

`clear()` 接受 `prefix`、`pattern` 和 `olderThan` 等过滤条件。它不接受回调形式的 `filter`。想先查看键，请用 `storage.keys(/^profile:/, { storage: 'indexedDB' })`。

## 测量你的缓存 {#measure-your-cache}

`query()` 的结果包含 `{ key, value }`，不包含 TTL 元数据。它无法报告有多少已存的条目过期了。如果这个指标很重要，请在应用中记录命中和未命中。想估算字节数，`storage.size(true)` 会报告适配器的总计；请在你发布的适配器和运行环境中测试它的输出，不要假定固定的容量或延迟。

如果需要在 service worker 中缓存 HTTP `Response` 对象，请直接使用浏览器的 Cache API。Strata 的 Cache 适配器目前需要 `window`，不能在 service worker 作用域中运行。
