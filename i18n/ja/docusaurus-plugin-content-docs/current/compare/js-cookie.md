---
title: "js-cookie から Strata Storage への移行"
sidebar_label: "js-cookie から"
description: "js-cookie の読み書きを Strata Storage の Cookie アダプターに置き換える方法、属性の対応、サーバーが読む Cookie を js-cookie に残すべき理由。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# js-cookie からの移行

何かを変える前に読んでください。Strata の Cookie アダプターは、値をそのままではなく、`strata_` の接頭辞の付いた JSON のラッパーとして保存します。サーバーや、`theme=dark` を読むほかのスクリプトからは見つかりません。ほかの何かが読む Cookie は、js-cookie に残してください。移すのは、クライアントのコードだけが読むものにします。

## js-cookie の呼び出しと Strata での書き方 {#each-js-cookie-call-and-its-strata-form}

| js-cookie | Strata Storage |
|---|---|
| `Cookies.set(name, value)` | `storage.set(name, value, { storage: 'cookies' })` |
| `Cookies.get(name)` | `storage.get(name, { storage: 'cookies' })` |
| `Cookies.remove(name)` | `storage.remove(name, { storage: 'cookies' })` |
| `Cookies.set(name, value, { expires: 7 })` | `storage.set(name, value, { storage: 'cookies', ttl: 7 * 86_400_000 })` |
| `{ secure, sameSite }` | `adapters: { cookies: { secure, sameSite } }`（インスタンスで一度だけ設定） |
| `{ domain, path }` | `new CookieAdapter('strata_', { domain, path })`（[Cookie アダプター](../api/adapters/web/cookies.md)） |

js-cookie の `expires` は日数、`ttl` はミリ秒です。ここでは `secure` と `sameSite` は呼び出しごとのオプションではありません。

## 名前を挙げて Cookie を移す {#move-named-cookies}

`Cookies.get()` は、自分のものでない Cookie も含めて、ページから見えるすべてを返します。移すものを名前で挙げてください。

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

js-cookie は Cookie の期限を教えてくれないので、コピーするときに期限を決める必要があります。同じ処理の中で古い Cookie を消せば、このループは何度実行しても安全です。書き込むときに `path` や `domain` を設定していたなら、同じものを `Cookies.remove` に渡してください。渡さないと、古い Cookie が残ります。

アダプターは Cookie 1 つあたり 4 KB の上限を報告し、ラッパーがその一部を使います。いちばん長い値で試してください。どちらのライブラリでも、JavaScript から `HttpOnly` の Cookie は書けません。セッションの秘密の値も、ここに置くものではありません。

## 書かれているとおりの js-cookie {#js-cookie-on-paper}

2026 年 12 月 24 日に確認しました。js-cookie の README は Cookie だけを扱っていて、localStorage、IndexedDB、sessionStorage、URL、ネイティブの保存先、ウェブとネイティブ共通の API については何も書いていません。「記載なし」で埋める代わりに、その行を省きました。[js-cookie をご自身で確認](https://github.com/js-cookie/js-cookie)するか、[並べて比較したページ](https://stratastorage.aoneahsan.com/compare/js-cookie)で 2 つを見比べてください。

| 保存先または機能 | js-cookie | Strata Storage |
|---|---|---|
| Cookie | はい（[出典](https://github.com/js-cookie/js-cookie/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| 実行時の依存なし | はい（[出典](https://registry.npmjs.org/js-cookie/latest)、2026 年 12 月 24 日） | はい |

| パッケージの情報 | js-cookie | Strata Storage |
|---|---|---|
| ライセンス | MIT（[出典](https://registry.npmjs.org/js-cookie/latest)） | MIT（[出典](https://registry.npmjs.org/strata-storage/latest)） |
| npm のバージョン | 3.0.8 | 5.0.1 |
| バンドルサイズ | gzip 後 876 バイト、圧縮（minify）後 1,639 バイト、バージョン 3.0.8、2026 年 12 月 24 日 | gzip 後 23,285 バイト、圧縮（minify）後 83,954 バイト、バージョン 5.0.1、2026 年 12 月 25 日 |
| 週間ダウンロード数 | 48,285,252、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/js-cookie)） | 220、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

どちらのサイズも、2026 年 12 月 24 日に私たちが測りました。esbuild 0.28.2 で、メインの入り口全体を minify し、ピア依存を除いて gzip した結果です。
