---
title: "store2 から Strata Storage への移行"
sidebar_label: "store2 から"
description: "store2 の store.get と store.set を Strata Storage の同期呼び出しに置き換え、namespace を対応づけ、Strata のキーに触れずに localStorage の値をコピーする方法。"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# store2 からの移行

store2 は同期で、Strata の `localStorage` と `sessionStorage` の呼び出しも同期なので、作業のほとんどは名前の置き換えです。その 2 つの領域しか使わないサイトなら、store2 のほうが小さく、移っても得るものはありません。移る意味があるのは、値を IndexedDB、Cookie、URL、ネイティブの保存先にも置く必要があるときだけです。

## 呼び出しごとの置き換え {#the-rename-call-by-call}

| store2 | Strata Storage |
|---|---|
| `store.set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage' })` |
| `store.get(key)` | `storage.getSync(key, { storage: 'localStorage' })` |
| `store.remove(key)` | `storage.removeSync(key, { storage: 'localStorage' })` |
| `store.has(key)` | `storage.hasSync(key, { storage: 'localStorage' })` |
| `store.keys()` | `storage.keysSync(undefined, { storage: 'localStorage' })` |
| `store.session.set(key, value)` | `storage.setSync(key, value, { storage: 'sessionStorage' })` |
| `store.namespace('cart').set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage', namespace: 'cart' })` |

同期の呼び出しでは、暗号化も圧縮もできません。それには非同期の `set()` と `get()` が必要です。

## 今あるものをコピーする {#copy-whats-there}

store2 は、あなたのキーに普通の JSON 文字列を保存します。Strata は `strata:` の接頭辞の下に独自のラッパーで書くので、コピーの間も 2 つは `localStorage` を共有できます。`store.getAll()` には Strata のものも含めて領域のすべてのキーが見えるので、それらは飛ばしてください。

```ts
import store from 'store2';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export function moveFromStore2(): void {
  if (storage.getSync<boolean>('moved:store2')) return;
  for (const [key, value] of Object.entries(store.getAll())) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) storage.setSync(key, value);
  }
  storage.setSync('moved:store2', true);
}
```

古いキーは、消すまでそのまま残ります。ほかのコードのキーが混ざっているかもしれないので、消すものは名前で挙げてください。Strata が何に触れ、何に触れないかは[キーの持ち主](../configuration.md#key-ownership)で説明しています。

生の値を 1 つだけ移して、同じ手順で元を消したいなら、`storage.importRawSync('theme', 'theme', { storage: 'localStorage' })` でできます。ただし元の文字列のまま保存されるので、返ってきた値に `JSON.parse` を呼ぶことになります。

## store2 自身の説明 {#store2s-own-description}

2026 年 12 月 24 日に読んだ store2 の README と npm の記載によると、localStorage、sessionStorage、そして実行時の依存なしです。メインブランチの README には、3.0.0 のリリース候補向けの Cookie 領域と非同期の IndexedDB 領域の説明も加わっていますが、`npm install store2` で入る 2.14.4 にはありません。URL、ネイティブの保存先、ウェブとネイティブ共通の API には触れていないため、その行はここでは省いています。書かれていないことは、ないことと同じではありません。[store2 をご自身で確認](https://github.com/nbubna/store)するか、[並べて比較したページ](https://stratastorage.aoneahsan.com/compare/store2)をご覧ください。

| 保存先または機能 | store2 | Strata Storage |
|---|---|---|
| localStorage | はい（[出典](https://github.com/nbubna/store/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| IndexedDB | 一部。メインブランチの README は、npm の `next` タグにある 3.0.0 のリリース候補とともに、非同期の IndexedDB 領域 `store2/indexeddb` を説明。`latest` の 2.14.4 には記載なし（[出典](https://github.com/nbubna/store/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| sessionStorage | はい（[出典](https://github.com/nbubna/store/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| Cookie | 一部。メインブランチの README は、npm の `next` タグにある 3.0.0 のリリース候補とともに、2 つの Cookie 領域 `store2/cookie` と `store2/cookies` を説明。`latest` の 2.14.4 には記載なし（[出典](https://github.com/nbubna/store/blob/main/README.md)、2026 年 12 月 24 日） | はい |
| 実行時の依存なし | はい（[出典](https://registry.npmjs.org/store2/latest)、2026 年 12 月 24 日） | はい |

| パッケージの情報 | store2 | Strata Storage |
|---|---|---|
| ライセンス | MIT（[出典](https://registry.npmjs.org/store2/latest)） | MIT（[出典](https://registry.npmjs.org/strata-storage/latest)） |
| npm のバージョン | 2.14.4 | 5.0.0 |
| バンドルサイズ | gzip 後 1,984 バイト、圧縮（minify）後 5,096 バイト、バージョン 2.14.4、2026 年 12 月 24 日 | gzip 後 23,101 バイト、圧縮（minify）後 83,615 バイト、バージョン 5.0.0、2026 年 12 月 24 日 |
| 週間ダウンロード数 | 2,905,942、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/store2)） | 220、2026 年 12 月 16 日～2026 年 12 月 22 日（[出典](https://api.npmjs.org/downloads/point/last-week/strata-storage)） |

どちらのサイズも、2026 年 12 月 24 日に私たちが測りました。esbuild 0.28.2 で、メインの入り口全体を minify し、ピア依存を除いて gzip した結果です。
