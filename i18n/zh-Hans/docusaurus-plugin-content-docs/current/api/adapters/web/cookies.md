---
description: "用 Strata Storage 的 cookies 适配器把不敏感的小型值存进浏览器 cookie，以及为什么 cookie 只适合少量数据：每次请求都会带上它们。"
---

# Cookie 适配器

把不敏感的小型值存进浏览器 cookie。

:::info 共用的存储区
这个适配器默认给 cookie 名加上 `strata_` 前缀。它只列出和清除以 Strata 存储包装写入的值。见[键的归属](../../../configuration.md#key-ownership)。
:::

## 设置 {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cookies: { secure: true, sameSite: 'lax' } },
});

await storage.set('language', 'en', {
  storage: 'cookies',
  ttl: 86_400_000,
});
const language = await storage.get<string>('language', { storage: 'cookies' });
```

`StrataConfig.adapters.cookies` 接受 `secure` 和 `sameSite`（`'strict'`、`'lax'` 或 `'none'`）。这些是实例设置，不是传给 `set()` 或 `get()` 的选项。Cookie 的大小受浏览器限制；这个适配器报告的上限是每个 cookie 4 KB。

要设置域名或路径，请直接创建并注册 `CookieAdapter`：

```typescript
import { Strata, CookieAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['cookies'] });
storage.registerAdapter(new CookieAdapter('strata_', {
  domain: '.example.com',
  path: '/',
  secure: true,
  sameSite: 'lax',
}));
await storage.initialize();
```

JavaScript 写入的 cookie 不能是 `HttpOnly`，所以不要用这个适配器保存会话机密。如果服务器需要 `HttpOnly` 会话 cookie，必须由它自己发送 `Set-Cookie` 响应头。

## 另请参阅 {#see-also}

- [存储适配器](../README.md)
- [配置](../../../configuration.md)
- [用户认证示例](../../../examples/user-auth.md)
