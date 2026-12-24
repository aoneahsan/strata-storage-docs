---
title: "ストレージのエラーを処理する"
topics: [examples, errors]
description: "Strata Storage の失敗に対処する：書き込みの失敗を捕まえ、長く残るアダプターを順に試し、公開のエラークラスで暗号化のエラーから復旧する。"
---

# ストレージのエラーを処理する

キーがないとき、`get()` は `null` を返します。それでも、アダプターが使えない、値が不正、容量の枠を使い切った、暗号化した値を読めない、といった理由でストレージの操作がリジェクトされることはあります。再試行や復旧の手段を画面に出せる場所で、操作のエラーを捕まえてください。

- [書き込みの失敗を処理する](#write)
- [長く残るアダプターを順に試す](#fallback)
- [暗号化の失敗](#encryption)

<a id="write"></a>
## ⚠️ 書き込みの失敗を処理する {#write}

```typescript
import {
  defineStorage,
  QuotaExceededError,
  ValidationError,
} from 'strata-storage';

const storage = defineStorage();

async function saveDraft(title: string): Promise<'saved' | 'retry'> {
  try {
    await storage.set('draft', { title }, { storage: 'indexedDB' });
    return 'saved';
  } catch (error) {
    if (error instanceof QuotaExceededError) {
      // Offer a way to free space or export the draft.
      return 'retry';
    }
    if (error instanceof ValidationError) {
      // Fix the invalid key or value at the call site.
      throw error;
    }
    throw error;
  }
}
```

読み取りの結果が `null` でも、書き込みのエラーではありません。また、失敗した書き込みを保存済みとして見せてはいけません。下書きをメモリだけに置くのは、再読み込みで失われてもかまわない場合に限ってください。

<a id="fallback"></a>
## 🗂️ 長く残るアダプターを順に試す {#fallback}

`storage` オプションには、使えるかどうかで選ぶアダプターを並べられます。ただし、選んだ後に書き込みが失敗しても、次の保存先での再試行は約束されません。書き込みの失敗に備えるには、アダプターを自分で 1 つずつ試してください。

```typescript
import type { StorageType } from 'strata-storage';

async function saveWithFallback(value: string): Promise<StorageType> {
  const choices: StorageType[] = ['indexedDB', 'localStorage'];
  for (const adapter of choices) {
    try {
      await storage.set('draft', value, { storage: adapter });
      return adapter;
    } catch {
      // Try the next persistent adapter.
    }
  }
  throw new Error('The draft could not be saved in this browser.');
}
```

後で同じ場所から読む必要があるなら、返されたアダプターを記録しておきます。ブラウザーがどちらの経路も拒むことはあります。

<a id="encryption"></a>
## 🔐 暗号化の失敗 {#encryption}

暗号化した値の読み取りには、書き込みのときにユーザーが入力したものと同じパスワードが必要です。`encrypt: true` を使う前に、インスタンスで暗号化を設定してください（[暗号化ガイド](../guides/features/encryption.md)を参照）。`EncryptionError` を使えば、値がないものとして扱わずに、パスワードの再入力を促せます。

`StrataConfig.onError` コールバックはなく、存在しないキーに対する `NotFoundError` もありません。エラーの報告は自分の catch ブロックに付け、値やパスワードはログに出さないでください。
