---
title: "タブ間の同期"
topics: [sync, web]
description: "Strata Storage の値が変わったら、ブラウザーのほかのタブに知らせる：まず BroadcastChannel、localStorage ではストレージイベントへのフォールバック、設定と制限。"
---

# タブ間の同期のガイド

Strata Storage は、値が変わったことをブラウザーの別のタブに知らせることができます。主な経路は `BroadcastChannel` です。ブラウザーの `storage` イベントは `localStorage` のためのフォールバックで、`sessionStorage` の変更はこのイベントではタブを越えません。

## クイックスタート {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['localStorage', 'memory'],
  sync: { enabled: true, storages: ['localStorage'] },
});

const unsubscribe = storage.subscribe((change) => {
  if (change.source === 'remote' && change.key === 'draft') {
    // Reload this key into your own UI state.
  }
});

await storage.set('draft', { title: 'First draft' }, {
  storage: 'localStorage',
});

// When the screen or app shell is removed:
unsubscribe();
```

別のタブからの通知を受け取ったタブは、キーを読み直してください。通知は、同時に起きた 2 つの書き込みをアトミックに統合するものではありません。

## 設定 {#configuration}

```typescript
const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'],
    conflictResolution: 'latest',
  },
});
```

`sync` が受け付けるのは `enabled`、`storages`、`conflictResolution`（`'latest'`、`'merge'`、またはコールバック）です。呼び出しごとの `syncEnabled` オプションや、最上位の `onLog` フックはありません。キーをタブの中にとどめたいなら、同期の対象に設定していない保存先に置くか、別のインスタンスを使ってください。

## 制限 {#limits}

- `sessionStorage` はタブの中に限られます。タブ間のフォールバックとして使わないでください。
- `localStorage` のストレージイベントは、今のタブではなく、別のタブの書き込みで発生します。
- iOS と Android のネイティブの保存先の動作は、実機での検証が必要です。このブラウザー向けのガイドは、端末間の同期を証明するものではありません。

## 関連項目 {#see-also}

- [同期 API のリファレンス](../../api/features/sync.md)
- [ウェブプラットフォームのガイド](../platforms/web.md)
- [ローカルのショッピングカート](../../examples/shopping-cart.md)
- [React フックのサンプル](../../examples/react-hooks.md)
