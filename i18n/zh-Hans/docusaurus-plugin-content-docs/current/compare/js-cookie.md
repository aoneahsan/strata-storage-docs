---
title: "从 js-cookie 迁移到 Strata Storage"
sidebar_label: "从 js-cookie 迁移"
description: "用 Strata Storage 的 cookie 适配器取代 js-cookie 的读写，对应各项属性，以及为什么服务器要读取的 cookie 应该继续使用 js-cookie。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# 从 js-cookie 迁移

改动之前请先读这一段：Strata 的 cookie 适配器在 `strata_` 前缀下存放一个 JSON 包装，而不是你的原始值。读取 `theme=dark` 的服务器或其他脚本找不到它。凡是有其他程序读取的 cookie，都应该继续使用 js-cookie。只迁移仅由你的客户端代码读取的那些。

## 每个 js-cookie 调用和它的 Strata 写法 {#each-js-cookie-call-and-its-strata-form}

| js-cookie | Strata Storage |
|---|---|
| `Cookies.set(name, value)` | `storage.set(name, value, { storage: 'cookies' })` |
| `Cookies.get(name)` | `storage.get(name, { storage: 'cookies' })` |
| `Cookies.remove(name)` | `storage.remove(name, { storage: 'cookies' })` |
| `Cookies.set(name, value, { expires: 7 })` | `storage.set(name, value, { storage: 'cookies', ttl: 7 * 86_400_000 })` |
| `{ secure, sameSite }` | `adapters: { cookies: { secure, sameSite } }`，在实例上设置一次 |
| `{ domain, path }` | `new CookieAdapter('strata_', { domain, path })`（[cookie 适配器](../api/adapters/web/cookies.md)） |

js-cookie 的 `expires` 以天计；`ttl` 以毫秒计。在这里，`secure` 和 `sameSite` 不是逐次调用的选项。

## 迁移指定名称的 cookie {#move-named-cookies}

`Cookies.get()` 返回页面能看到的每个 cookie，包括不属于你的，所以请按名称列出你自己的。

```ts
import Cookies from 'js-cookie';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ adapters: { cookies: { secure: true, sameSite: 'lax' } } });

const OURS = ['theme', 'language'];

export async function moveCookies(): Promise<void> {
  for (const name of OURS) {
    const value = Cookies.get(name);
    if (value === undefined) continue;
    await storage.set(name, value, { storage: 'cookies', ttl: 30 * 86_400_000 });
    Cookies.remove(name);
  }
}
```

js-cookie 不会报告 cookie 的过期时间，所以复制时必须自己选定一个。在同一轮中删除旧 cookie，可以让这个循环安全地重复运行。如果写入时设置过 `path` 或 `domain`，请把同样的值传给 `Cookies.remove`，否则旧 cookie 会留下来。

适配器报告的上限是每个 cookie 4 KB，包装会占用其中一部分，所以请用你最长的值试一下。无论用哪个库，JavaScript 都不能写入 `HttpOnly` cookie，会话机密也不应该放在这里。

## 文档中的 js-cookie {#js-cookie-on-paper}

2026 年 12 月 24 日核实。js-cookie 的 README 只讲 cookie，所以没有提到 localStorage、IndexedDB、sessionStorage、URL、原生存储，或网页和原生共用的单一 API。我们省去了这些行，而没有用“没有说明”来填满。[自己查看 js-cookie](https://github.com/js-cookie/js-cookie)，或在[并排对比页面](https://stratastorage.aoneahsan.com/compare/js-cookie)上比较两者。

| 存储或能力 | js-cookie | Strata Storage |
|---|---|---|
| Cookies | 是（[来源](https://github.com/js-cookie/js-cookie/blob/main/README.md)，2026 年 12 月 24 日） | 是 |
| 没有运行时依赖 | 是（[来源](https://registry.npmjs.org/js-cookie/latest)，2026 年 12 月 24 日） | 是 |

| 包的信息 | js-cookie | Strata Storage |
|---|---|---|
| 许可证 | MIT（[来源](https://registry.npmjs.org/js-cookie/latest)） | MIT（[来源](https://registry.npmjs.org/strata-storage/latest)） |
| npm 版本 | 3.0.8 | 5.0.0 |
| 打包大小 | gzip 后 876 字节，压缩后 1,639 字节，版本 3.0.8，2026 年 12 月 24 日 | gzip 后 23,101 字节，压缩后 83,615 字节，版本 5.0.0，2026 年 12 月 24 日 |
| 每周下载量 | 48,285,252，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/js-cookie)） | 220，2026 年 12 月 16 日至 2026 年 12 月 22 日（[来源](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

两个大小都由我们自己在 2026 年 12 月 24 日测量：esbuild 0.28.2，整个主入口，压缩，不含 peer 依赖，然后 gzip。
