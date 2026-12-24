---
description: "Strata Storage の memory アダプターは、再読み込みで空になる JavaScript の Map に値を保存します。プレビュー、テスト、サーバーのコードに使い、必要なら上限を設定します。"
---

# Memory アダプター

memory アダプターは、JavaScript の `Map` に値を保存します。ページまたはプロセスが再読み込みされると、値は消えます。作り直せるデータ、短時間のプレビュー、テストに使ってください。

## 使い方 {#use-it}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', { title: 'First pass' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

`defineStorage()` は、標準のブラウザー用アダプターと一緒に memory を登録します。`new Strata()` で自分で作ったインスタンスでは、使う前に `MemoryAdapter` の登録が必要です。

## 上限を設定する {#configure-a-limit}

```typescript
const limitedStorage = defineStorage({
  adapters: { memory: { maxSize: 50 * 1024 * 1024 } },
});
```

`maxSize` は設定したバイト数の上限で、既定の割り当てでも、測定された容量でもありません。上限を超える書き込みはエラーを投げます。アダプターが古い項目を追い出すことはありません。上限を設定しない場合は、使える JavaScript のヒープメモリが実質的な限度です。

## 有効期限とクエリ {#expiry-and-queries}

```typescript
await storage.set('report:1', {
  tags: ['important'],
  score: 85,
}, {
  storage: 'memory',
  ttl: 300_000,
});

const matches = await storage.query<{ tags: string[]; score: number }>({
  tags: { $in: ['important'] },
  score: { $gte: 80 },
}, { storage: 'memory' });
```

`query()` が照合するのは復元した値で、Strata の内部メタデータではありません。条件のフィールド名は、保存した値のフィールドです。演算子は[クエリ API](../../features/query.md) をご覧ください。

ひとまとまりのキーだけを削除するには、対応している `clear` のフィルターを使います。

```typescript
await storage.clear({ storage: 'memory', prefix: 'report:' });
```

メモリの読み書きは、アダプターの階層では同期型です。Strata は非同期のメソッドも用意しています。性能は値の大きさと周囲のアプリによります。決まった遅延を前提にせず、実際の処理を測ってください。

## 制限 {#limits}

- 再読み込みや再起動で、アダプターは空になります。
- 別のタブや別のプロセスは、それぞれ別のメモリ内の Map を持ちます。
- 原子的なトランザクションの API も、自動で追い出す仕組みもありません。
- 再読み込みの後も値を残す必要があるときは、永続的なアダプターを使ってください。
