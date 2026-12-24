---
title: "Vue のストレージ用コンポーザブル"
topics: [examples, vue]
description: "1 つの Strata Storage インスタンスを使う Vue のコンポーザブル：小さな値を localStorage に置き、タブ間で同期し、マウント時に復元し、アンマウント時に購読を解除する。"
---

# Vue のストレージ用コンポーザブル

ブラウザーの小さな状態のために、Vue のコンポーザブルで 1 つの Strata インスタンスを包めます。このサンプルは `localStorage` を選び、タブ間の同期をオンにし、マウント時に値を復元し、アンマウント時に購読を解除します。サーバーのセッションや、複数ユーザーのデータベースではありません。

- [コンポーザブル](#composable)
- [使い方と制限](#usage)

<a id="composable"></a>
## 🧩 コンポーザブル {#composable}

```typescript
import { onMounted, onUnmounted, ref, shallowRef } from 'vue';
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'vue-example',
  defaultStorages: ['localStorage'],
  sync: { enabled: true },
});
const options = { storage: 'localStorage' as const };

export function useStoredValue<T>(key: string, initial: T) {
  const value = shallowRef<T>(initial);
  const ready = ref(false);
  const error = shallowRef<unknown>(null);
  let active = true;
  let unsubscribe: (() => void) | undefined;

  onMounted(async () => {
    unsubscribe = storage.subscribe(change => {
      if (change.key !== key || change.source !== 'remote') return;
      void storage.get<T>(key, options).then(current => {
        if (active) value.value = current ?? initial;
      }).catch(cause => { if (active) error.value = cause; });
    }, options);

    try {
      const stored = await storage.get<T>(key, options);
      if (active && stored !== null) value.value = stored;
    } catch (cause) {
      if (active) error.value = cause;
    } finally {
      if (active) ready.value = true;
    }
  });

  onUnmounted(() => {
    active = false;
    unsubscribe?.();
  });

  async function save(next: T): Promise<void> {
    try {
      await storage.set(key, next, options);
      if (active) value.value = next;
    } catch (cause) {
      error.value = cause;
      throw cause;
    }
  }

  return { value, ready, error, save };
}
```

<a id="usage"></a>
## 🔄 使い方と制限 {#usage}

コンポーネントの `setup()` で `useStoredValue('draft-title', '')` を呼び、返ってきた `value` は `save()` で置き換えます。`shallowRef` が追跡するのは置き換えで、オブジェクトの深い部分の変更ではありません。`ready` が true になるまでは処理中の状態を、`error` があるときは再試行を表示してください。

購読するだけでは、タブ間の同期はオンになりません。上のインスタンスは `sync.enabled` を設定しています。`localStorage` アダプターは、ローカルと別のタブの変更を知らせます。別のアダプターを選ぶなら、名前には公開の `StorageType` 型を使い、そのアダプターが変更を監視するか確かめてください。`indexedDB` アダプターは今のところ `observable: false` を報告するので、この購読の形をそのまま移してはいけません。
