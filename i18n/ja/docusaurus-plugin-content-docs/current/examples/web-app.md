---
description: "ウェブアプリでの Strata Storage：シングルページアプリ、PWA、オフライン前提のアプリ、複数ページのサイト、ショップ、ダッシュボード。認証と支払いはサーバーに残します。"
---

# ウェブアプリのサンプル

これらのサンプルは、クライアント側のキーと値の状態に Strata Storage を使います。認証、支払い、共有の記録は、これまでどおりサーバーが受け持ちます。

## シングルページアプリ（SPA） {#single-page-application-spa}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-web-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft:123', { title: 'First pass' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

アクセスの可否はサーバーで判断してください。ローカルに値があっても、ユーザーがログインしている証明にはなりません。

## プログレッシブウェブアプリ（PWA） {#progressive-web-app-pwa}

今の Strata の Cache アダプターはブラウザーの `window` が必要なので、Service Worker の中では使えません。リクエストとレスポンスのキャッシュには Service Worker でブラウザーの Cache API を直接使い、アプリのデータにはページ側で Strata を使ってください。

```typescript
// In the page, not the service worker:
const storage = defineStorage({ namespace: 'pwa-drafts' });
await storage.set('draft', draft, { storage: 'indexedDB' });
```

## オフライン前提のアプリ {#offline-first-app}

```typescript
async function loadDraft(id: string) {
  const cached = await storage.get(`draft:${id}`, {
    storage: 'indexedDB',
  });
  if (!navigator.onLine) return cached;

  const response = await fetch(`/api/drafts/${encodeURIComponent(id)}`);
  if (!response.ok) return cached;
  const current = await response.json();
  await storage.set(`draft:${id}`, current, { storage: 'indexedDB' });
  return current;
}
```

これはキャッシュからの読み取りです。オフラインでの書き込みには、アプリ側の送信待ち、変わらない操作 ID、サーバーの冪等性が必要です。下書きをキャッシュしただけでは、後で同期されません。

## 複数ページのアプリ {#multi-page-application}

```typescript
const storage = defineStorage({ namespace: 'site-preferences' });
await storage.set('theme', 'dark', { storage: 'localStorage' });
```

同じオリジンのページは、同じ namespace で設定を読み取れます。共有のウェブストレージ領域では、物理的な接頭辞 `strata:` が既定で付きます。

## EC サイトのサンプル {#e-commerce-example}

買い物客がログインするか購入手続きに進むまで、カートの下書きはローカルに置けます。

```typescript
const storage = defineStorage({ namespace: 'cart-draft' });
await storage.set('items', cartItems, { storage: 'localStorage' });
```

価格、在庫、割引、支払いの状態は、サーバーで計算し直す必要があります。ローカルのカートの合計を、請求額として使わないでください。

## ダッシュボードアプリ {#dashboard-application}

```typescript
const storage = defineStorage({
  namespace: 'dashboard-ui',
  sync: { enabled: true, storages: ['localStorage'] },
});

await storage.set('layout', layout, { storage: 'localStorage' });
```

`sync` はインスタンスの設定で、個々の `set()` のオプションではありません。ユーザーの間で共有するダッシュボードのデータは、サーバー側のデータを正とします。

## 性能の最適化 {#performance-optimization}

Strata にはデータを置き、実行する JavaScript は置かないでください。モジュールはブラウザーの通常の import で読み込み、役に立つときだけ、シリアライズできる結果をキャッシュします。

```typescript
const module = await import('./report-view.js');
const result = module.calculate(reportInput);
await storage.set('report-summary', result, {
  storage: 'indexedDB',
  ttl: 300_000,
});
```

## 関連項目 {#see-also}

- [Capacitor のサンプル](./capacitor-app.md)
- [ウェブプラットフォームのガイド](../guides/platforms/web.md)
- [セッションの状態のパターン](../guides/patterns/sessions.md)
