---
title: "ストレージの処理を測る"
topics: [examples, performance]
description: "Strata Storage の読み取り、書き込み、ローカルのクエリにかかる時間を、自分のアプリで測る。ほかの誰かのベンチマークではなく、アダプターと端末ごとに量を決めたサンプルを使います。"
---

# ストレージの処理を測る

ストレージの速さは、アダプター、ブラウザーや端末、値の大きさ、アプリのほかの部分によって変わります。実際に使う書き込みと読み戻しを測ってください。Strata の API に `setMany()` メソッドはなく、`indexedDB.indexes` の設定もありません。

- [量を決めたサンプルを測る](#measure)
- [保存の経路を選ぶ](#path)
- [クエリの負荷](#query)

<a id="measure"></a>
## ⏱️ 量を決めたサンプルを測る {#measure}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const samples = Array.from({ length: 20 }, (_, index) => ({
  id: index,
  title: `Draft ${index}`,
}));

const started = performance.now();
for (const item of samples) {
  await storage.set(`draft:${item.id}`, item, { storage: 'indexedDB' });
}
const writeMilliseconds = performance.now() - started;

const readStarted = performance.now();
const first = await storage.get<{ id: number; title: string }>(
  'draft:0', { storage: 'indexedDB' },
);
const readMilliseconds = performance.now() - readStarted;
```

対象のブラウザーごとに、代表的な値で実行してください。`writeMilliseconds` と `readMilliseconds` はその実行での測定値で、パッケージ全体の速さを示すものではありません。測定が終わったら、サンプルのキーを片付けます。

<a id="path"></a>
## 🗂️ 保存の経路を選ぶ {#path}

`memory` の値は再読み込みで失われます。`localStorage` は、ブラウザーの中で同期的に書き込みます。`indexedDB` は、ブラウザーの非同期の保存先です。データを確実に残したいときは、アダプターを明示して指定してください。

```typescript
await storage.set('preview', { open: true }, { storage: 'memory' });
await storage.set('draft', { title: 'Working copy' }, {
  storage: 'indexedDB',
});
```

圧縮は任意です。インスタンスで設定したときだけ動き、小さくならない値は圧縮せずに残すことがあります。

```typescript
const compressedStorage = defineStorage({
  compression: { enabled: true, threshold: 1024 },
});
const articleText = 'A representative paragraph. '.repeat(100);
await compressedStorage.set('article', articleText, {
  storage: 'indexedDB',
  compress: true,
});
```

サンプルの `articleText` は、アプリの実際の値に置き換えてください。圧縮を有効にする前に、オンとオフの両方で代表的な書き込みと読み取りを比べます。

<a id="query"></a>
## 🔎 クエリの負荷 {#query}

`storage.query()` は、選んだアダプターのキーを走査し、照合の前にそれぞれの値を復元します。Strata のキーと値の API から、IndexedDB や SQL のインデックスは使えません。大きなデータや共有のデータにはサーバー側のクエリを使い、ローカルのクエリは範囲を限って、対象の端末で測ってください。
