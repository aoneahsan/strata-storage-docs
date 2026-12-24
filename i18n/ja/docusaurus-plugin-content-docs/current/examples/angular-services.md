---
title: "Angular のストレージサービス"
topics: [examples, angular]
description: "1 つの Strata Storage インスタンスを Angular のサービスで包み、小さな下書きを localStorage に保存する：購読、変更イベント、その制限。"
---

# Angular のストレージサービス

Angular のサービスは、1 つの Strata インスタンスを持ち、コンポーネントに必要な操作を提供できます。このサンプルは、小さな下書きをブラウザーの `localStorage` に保存します。このアダプターは変更イベントを送ります。認証や、サーバーの共有データベースは扱いません。

- [下書きのサービス](#service)
- [購読と制限](#subscriptions)

<a id="service"></a>
## 🧩 下書きのサービス {#service}

```typescript
import { Injectable } from '@angular/core';
import { defineStorage, type StorageChange } from 'strata-storage';

type Draft = {
  title: string;
  status: 'open' | 'closed';
};

@Injectable({ providedIn: 'root' })
export class DraftStorageService {
  private readonly storage = defineStorage({
    namespace: 'angular-drafts',
    defaultStorages: ['localStorage'],
  });

  async save(id: string, draft: Draft): Promise<void> {
    await this.storage.set(`draft:${id}`, draft, { storage: 'localStorage' });
  }

  async load(id: string): Promise<Draft | null> {
    return this.storage.get<Draft>(`draft:${id}`, { storage: 'localStorage' });
  }

  async remove(id: string): Promise<void> {
    await this.storage.remove(`draft:${id}`, { storage: 'localStorage' });
  }

  async listOpen(): Promise<Array<{ key: string; value: Draft }>> {
    return this.storage.query<Draft>({ status: 'open' }, {
      storage: 'localStorage',
    });
  }

  subscribe(onChange: (change: StorageChange) => void): () => void {
    return this.storage.subscribe(change => {
      if (change.key.startsWith('draft:')) onChange(change);
    }, { storage: 'localStorage' });
  }
}
```

`DraftStorageService` をコンポーネントに注入し、非同期のメソッドを呼び、書き込みの前後に処理中や失敗の状態を表示してください。下書きがなければ `load()` は `null` を返します。このサービスは公開メソッドだけを使い、別のクラスの非公開の `.storage` フィールドには触れません。

<a id="subscriptions"></a>
## 🔄 購読と制限 {#subscriptions}

`subscribe()` は購読を解除する関数を返します。コールバックを登録したコンポーネントは、破棄されるときにそれを呼んでください。`localStorage` アダプターは、ローカルの書き込みと、ほかのタブからのブラウザーのストレージイベントを知らせます。`indexedDB` アダプターは変更の監視に対応していないので、この購読を IndexedDB に移しても動くとは考えないでください。

`query()` は、復元したローカルの値を走査します。namespace は下書き専用にするか、レコードを見分けるフィールドを値に加えてください。大きなデータは、サーバーで検索と集計をしてください。
