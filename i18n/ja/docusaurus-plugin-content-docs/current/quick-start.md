---
sidebar_position: 3
title: "クイックスタート：値を書いて読む"
sidebar_label: "クイックスタート"
description: "Strata Storage をインストールし、組み込みのウェブアダプターで最初の値を書き、読み、削除し、アプリ用のインスタンスを 1 つ設定して、次のガイドを選ぶ。"
---

# クイックスタート

最初の `set()` には、使えるアダプターが必要です。`strata-storage/default` の `storage` インスタンスは、標準のウェブアダプターを登録し、最初に使うときに初期化します。自分で作ったり、初期化したりする必要はありません。

<a id="install"></a>
## 📦 インストール {#install}

```bash
yarn add strata-storage
```

パッケージは ESM 専用で、ツールチェーンに [Node 24.13 以降](https://github.com/aoneahsan/strata-storage/blob/main/package.json)が必要です。実行時の依存はありません。React、Vue、Angular、Firebase、Capacitor との連携は任意のサブパスのインポートで、それぞれに必要なピア依存があります。

<a id="write-and-read-a-value"></a>
## 🛠️ 値を書いて読む {#write-and-read-a-value}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');

console.log(draft?.title); // First pass

await storage.remove('draft');
console.log(await storage.has('draft')); // false
```

既定の優先順は `localStorage`、`indexedDB`、`sessionStorage`、`memory` です。このインスタンスは `cookies` と `cache` も登録し、保存先を指定しない `keys()`、`clear()`、`size()` は、登録済みのすべてのアダプターを対象にします。`subscribe()` は、変更イベントに対応した登録済みのアダプターを監視します。URL アダプターはエクスポートされていますが、明示して登録する必要があります。広い範囲の `clear()` を呼ぶ前に、[保存先の選択](/configuration#storage-selection)をご覧ください。

`T` を渡すと `get<T>()` は `T | null` を返し、渡さなければ結果は `unknown | null` です。型引数は、データの形を TypeScript に伝えるものです。実行時に、保存されたデータを検証することはありません。

<a id="configure-one-instance-for-your-app"></a>
## ⚙️ アプリ用のインスタンスを 1 つ設定する {#configure-one-instance-for-your-app}

別のアダプターの優先順や機能が必要なら、`defineStorage()` を使います。`storage` と同じように、標準のウェブアダプターを登録し、最初に使うときに初期化します。

```typescript
import { defineStorage } from 'strata-storage';

export const appStorage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await appStorage.set('theme', 'dark');
const theme = await appStorage.get<string>('theme');
```

`defaultStorages` が決めるのは優先順で、登録されるアダプターは**制限しません**。アダプターを外すには、設定で `adapters: { <name>: false }` を使います。アダプターのオプションと、3.0 から `localStorage` と `sessionStorage` で使う `strata:` の接頭辞については、[設定](/configuration)で説明しています。

<a id="choose-a-framework-or-native-guide"></a>
## 📱 フレームワークかネイティブのガイドを選ぶ {#choose-a-framework-or-native-guide}

コアの API は、プロバイダーなしで動きます。フレームワークでは、`defineStorage()` でインスタンスを作って結び付けます。

- [React](/examples/frameworks/react)：`createStrataHooks()` でフックを結び付ける。
- [Vue](/examples/frameworks/vue)：`createStrataComposables()` でコンポーザブルを結び付ける。
- [Angular](/examples/frameworks/angular)：`provideStrata()` でインスタンスを提供する。

iOS と Android では、Capacitor アダプターを登録し、`yarn cap sync` を実行し、端末で書き込みと読み取りを確かめます。ブラウザーのテストでは、Keychain、Android Keystore の暗号化、SQLite、ネイティブのファイルシステムは試されません。[実機での検証のガイド](/guides/platforms/device-verification)に沿って進めてください。

<a id="explore-feature-guides-and-limits"></a>
## 🎛️ 機能のガイドと制限を見る {#explore-feature-guides-and-limits}

- [暗号化](/guides/features/encryption)と[圧縮](/guides/features/compression)は自分でオンにする機能で、非同期の API を使います。
- [期限](/api/features/ttl)は、絶対またはスライド式の TTL に対応しています。
- [クエリ](/guides/features/queries)は保存した値を絞り込みます。Strata Storage はクライアント側のキーと値のストレージで、複数ユーザーのデータベースではありません。
- [キーの接頭辞の移行](/configuration#key-prefix)は、条件に合う 2.x の `localStorage` と `sessionStorage` のキーを、一括ではなく読み取り時に移します。
- ブラウザーアプリ 1 つで `localStorage` だけが必要なら、それを直接使ってください。

<a id="api-reference"></a>
## ➡️ API リファレンス {#api-reference}

メソッドとオプションの契約は [API リファレンス](/api/core/strata)で、もう 1 つの保存と読み取りの例は[基本の使い方のサンプル](/examples/basic-usage)でご覧ください。
