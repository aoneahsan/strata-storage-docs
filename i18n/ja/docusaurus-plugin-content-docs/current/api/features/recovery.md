---
description: "黙って失われては困るデータのための、自分でオンにする Strata Storage の復旧機能：整合性チェックサム、確実な書き込み、読み取り時に修復するミラー、スナップショットのバックアップ。"
---

# 復旧と整合性

## 概要 {#overview}

Strata Storage には、黙って失われては困るデータのための、自分でオンにする復旧機能がそろっています。整合性チェックサム、確実な書き込み、読み取り時に修復するミラー、整合性を確認できるスナップショットです。`2.5.0` で追加されました。**ここにある機能はすべて、初期状態でオフです。** それぞれに負荷がかかるため、データに必要なものだけをオンにしてください。

## 機能 {#features}

- **整合性チェックサム**：高速な FNV-1a チェックサムで、読み取り時に偶発的な破損を見つけます。
- **確実な書き込み**：書き込みのたびに読み戻し、確認できるまで再試行します。
- **ミラー**：書き込みをバックアップ用のアダプターにコピーし、破損や、主となる保存先に値がないときに、そこから復旧（読み取り時の修復）します。
- **スナップショットと自動バックアップ**：持ち運べる、チェックサムで検証できるバックアップを作り、定期的に実行します。

## 整合性チェックサム {#integrity-checksums}

インスタンスで `integrity: true`、または呼び出しごとに `{ verify: true }` を指定してオンにします。Strata は保存する値ごとに FNV-1a チェックサムを計算し、読み取りのたびに検証します。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ integrity: true });

await storage.set('config', settings);     // checksum stored alongside the value
const config = await storage.get('config'); // verified on read
```

読み取りの検証に失敗すると、Strata は次の順で対応します。

1. `mirror` が設定されていれば、ミラーからの修復を試みます（下を参照）。
2. そうでなく、`{ ignoreCorruption: true }` が渡されていれば、`null` を返します。
3. どちらでもなければ、型の付いた `IntegrityError` を投げます。

```typescript
import { IntegrityError } from 'strata-storage';

try {
  const value = await storage.get('config');
} catch (error) {
  if (error instanceof IntegrityError) {
    // The stored value did not match its checksum.
  }
}

// Or degrade gracefully:
const value = await storage.get('config', { ignoreCorruption: true }); // null if corrupted
```

> **正直な注意：** このチェックサムは **FNV-1a で、暗号学的なものではありません**。途中で切れた書き込み、ビットの反転、不完全な保存といった*偶発的な*破損を、少ない負荷で見つけます。意図的な改ざんには**耐えられません**。値を変えられる攻撃者は、チェックサムも計算し直せるからです。改ざんに備えるには[暗号化機能](../../guides/features/encryption.md)を使ってください。

### 単独で使えるチェックサム関数 {#standalone-checksum-helpers}

チェックサムの関数は、直接使えるようにエクスポートされています。

```typescript
import { computeChecksum, verifyChecksum } from 'strata-storage';

const sum = computeChecksum({ a: 1 });          // 8-char hex string
const ok = verifyChecksum({ a: 1 }, sum);        // true
verifyChecksum({ a: 1 }, undefined);             // true — nothing to verify
```

`verifyChecksum` は、チェックサムが渡されないときに `true` を返すので、いつでも安全に呼べます。

## 確実な書き込み {#durable-writes}

インスタンスで `durableWrites: true`、または呼び出しごとに `{ durable: true }` を指定してオンにします。書き込みの後、Strata は値を読み戻してチェックサムを比べ、一致しなければ再試行します。何度か試しても書き込みを確認できなければ、`StorageError` を投げます。

```typescript
const storage = defineStorage({ durableWrites: true });
await storage.set('order', order); // confirmed written, or throws StorageError
```

書き込みごとに読み取りが 1 回増えます。失ってはいけない書き込みに使い、頻繁に通る処理には使わないでください。

## ミラー（読み取り時の修復） {#mirroring-read-repair}

`mirror: [storageType, ...]` は、すべての書き込みと削除を、並べたバックアップ用のストレージにコピーします。主となる保存先に値がないとき、または整合性の確認で破損が見つかったとき、Strata は、検証に通る最初のミラーから値を復旧し、主となる保存先をその場で修復します。

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  integrity: true,        // needed for corruption detection
  mirror: ['indexedDB'],  // localStorage is primary; indexedDB is the backup
});

await storage.set('profile', profile); // written to localStorage AND indexedDB
const profile = await storage.get('profile'); // repaired from indexedDB if localStorage is corrupt
```

ミラーに使うアダプターは、インスタンスに登録されている必要があります（既定のウェブアダプターには `localStorage` と `indexedDB` が含まれます）。ミラーの失敗はログに残りますが、主となる操作を止めることはありません。

## スナップショットと自動バックアップ {#snapshots--auto-backup}

### snapshot() / restore() {#snapshot--restore}

`snapshot()` は、すべてのデータ（メタデータを含む）を、チェックサムの目録が入った持ち運べる文字列にエクスポートします。`restore()` はそのチェックサムを検証し、バックアップが壊れていれば `IntegrityError` を投げます。`restore()` は、`export()` の文字列そのもの（目録なし）も受け付けます。

```typescript
const backup = await storage.snapshot();   // store/download this string
await storage.restore(backup);             // validates checksum, then restores
```

スナップショットの中身は値のラッパーごと復元されるため、TTL、タグ、暗号化のフラグ、チェックサムが復元後も残ります（`import()` は `set()` を通して値を包み直すので、これとは異なります）。

### 定期的な自動バックアップ {#scheduled-auto-backup}

`autoBackup` は、長く残るアダプターへの定期的なスナップショットを予定します。

```typescript
const storage = defineStorage({
  autoBackup: {
    interval: 5 * 60_000,   // every 5 minutes
    storage: 'indexedDB',   // where to write the snapshot
    key: '__strata_backup__', // optional, this is the default
  },
});
```

`storage.close()` を呼ぶと、タイマーは自動で解除されます。

## 設定の早見表 {#configuration-reference}

| 設定のフィールド | 呼び出しごとのオプション | 既定値 | 効果 |
|--------------|-----------------|---------|--------|
| `integrity: boolean` | `verify: boolean` | オフ | 値ごとに FNV-1a チェックサムを計算し、検証する。 |
| `durableWrites: boolean` | `durable: boolean` | オフ | 書き込みのたびに読み戻して検証し、一致しなければ再試行する。 |
| `mirror: StorageType[]` | — | なし | 書き込みと削除をバックアップにコピーし、破損や欠落のときに読み取りで修復する。 |
| `autoBackup: { interval, storage, key? }` | — | なし | 長く残るアダプターへの定期的な `snapshot()`。 |
| — | `ignoreCorruption: boolean` | オフ | 整合性の確認に失敗したとき（ミラーでの修復の後）、エラーを投げずに `null` を返す。 |

## 負荷と引き換え {#cost--trade-offs}

- 整合性の確認は、読み書きのたびに値ごとの小さなハッシュ計算を加えます。
- 確実な書き込みは、書き込みごとに読み取りを 1 回増やします。
- ミラーは、書き込みの負荷をミラーの数だけ増やします。
- 自動バックアップは、間隔ごとに全データをシリアライズします。データの大きさに合った間隔と、長く残るアダプターを選んでください。

ストア全体の復旧が欠かせない場合を除き、全体ではなくデータごとにオンにしてください。

## 関連項目 {#see-also}

- [Strata クラス API](../core/strata.md)：`snapshot()`、`restore()`、復旧の設定
- [エラークラス](../core/errors.md)：`IntegrityError`、`StorageError`
- [暗号化](../../guides/features/encryption.md)：改ざんに備えるために（チェックサムは暗号学的なものではありません）
