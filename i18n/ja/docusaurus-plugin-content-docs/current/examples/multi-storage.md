---
description: "1 つの Strata Storage インスタンスで複数のアダプターを使う：フォールバックの順番、呼び出しごとの指定、プラットフォームでの振り分け、失敗した書き込みがほかで再試行されない理由。"
---

# 複数の保存先のサンプル

Strata のインスタンスは、登録済みのアダプターから選んで使えます。既定の一覧からは、初期化のときに使える最初のアダプターが選ばれます。その後で書き込みエラーが起きても、ほかの保存先で自動的に再試行することはありません。

## フォールバックの順番 {#storage-fallback-chain}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'sessionStorage', 'memory'],
});
await storage.set('draft', { title: 'First pass' });
```

呼び出す側で独自の優先順が必要なら、操作に配列を明示して渡します。

```typescript
await storage.set('draft', draft, {
  storage: ['indexedDB', 'localStorage'],
});
```

## 保存先を指定した操作 {#storage-specific-operations}

```typescript
await storage.set('profile', profile, { storage: 'indexedDB' });
await storage.set('tab', 'details', { storage: 'sessionStorage' });
await storage.set('temporary-filter', filter, { storage: 'memory', ttl: 300_000 });
```

値をいつまで残すかと、容量の枠に合わせてアダプターを選びます。`memory` はページを閉じると失われ、`sessionStorage` はタブの中に限られます。

## プラットフォームに合わせた保存先 {#platform-adaptive-storage}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);
```

ネイティブの保存先には、アダプターの登録と実機での検証が必要です。`secure` はブラウザーのフォールバックにはなりません。

## 保存先の間の移行 {#storage-migration}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'localStorage' });
for (const key of keys) {
  const value = await storage.get(key, { storage: 'localStorage' });
  if (value === null) continue;
  await storage.set(key, value, { storage: 'indexedDB' });
  const copied = await storage.get(key, { storage: 'indexedDB' });
  if (copied !== null) await storage.remove(key, { storage: 'localStorage' });
}
```

古いキーを消す前に、実際のデータで移行を試してください。読み取りの結果が null でないだけでは、オブジェクトが等しい証明になりません。それが大切なら、アプリに合った確認を加えてください。

## 保存先の負荷の分散 {#storage-load-balancing}

Strata は、今の使用量に応じてアダプター間で値を移すことはしません。アプリの容量と保存期間の決まりに沿って、アダプターを明示して選んでください。

## 保存先の同期の方針 {#storage-sync-strategy}

タブ間の通知には、`sync` を設定して変更を購読します。同時の書き込みをアトミックに統合するものではありません。[タブ間の同期のガイド](../guides/features/sync.md)をご覧ください。

## 保存先の種類で振り分ける {#storage-type-routing}

```typescript
function storageForKey(key: string): 'indexedDB' | 'memory' {
  return key.startsWith('draft:') ? 'indexedDB' : 'memory';
}

await storage.set(key, value, { storage: storageForKey(key) });
```

ブラウザーの値を、登録していないネイティブのアダプターに振り分けないでください。ローカルのストレージを、サーバーの認証の拠り所として扱うのも避けてください。

## 関連項目 {#see-also}

- [ストレージアダプター](../api/adapters/README.md)
- [設定ガイド](../configuration.md)
