---
description: "Strata Storage の localStorage アダプター：strata: キー接頭辞の下の永続的なブラウザーストレージ、共有のストレージ領域、タブ間の変更イベント、オプション。"
---

# LocalStorage アダプター

localStorage API を使う、永続的なブラウザーストレージです。

## 概要 {#overview}

LocalStorage アダプターは、ウェブブラウザーで使えるシンプルな同期型の永続ストレージです。データは、ブラウザーのセッションやページの再読み込みをまたいで残ります。

### できること {#capabilities}

| 機能 | 対応 |
|---------|----------|
| 永続性 | ✅ あり |
| 同期 | ✅ あり |
| 変更の監視 | ✅ あり（同一オリジン） |
| 検索 | ✅ あり |
| 列挙 | ✅ あり |
| 容量 | ブラウザーと端末の空き容量による |
| 性能 | 🚀 速い |
| TTL への対応 | ✅ あり（手動） |
| 一括処理への対応 | ✅ あり |
| トランザクションへの対応 | ❌ なし |

## 共有のストレージ領域 {#shared-storage-areas}

`localStorage` は、同じオリジンのほかのすべてのスクリプトと共有されています。3.0.0 以降、このアダプターは初期状態でキーに `strata:` の接頭辞を付けます。`keyPrefix: false` は、別のスクリプトが物理キーをそのまま読む必要があるときだけ設定してください。接頭辞のない古いキーは、読み取り時に移行できます。

**2.9.0 以降、アダプターは自分のデータを形で見分けます**：保存された値が `StorageValue` のラッパーとして復元できるキーだけを、自分のものと数えます。それ以外はすべて読み飛ばします。

実際には、次のようになります。

- `keys()` は、このライブラリが書いたキーだけを返します。ほかの何かが `localStorage` に入れたキーは、**設計として**見えません。
- TTL の巡回と `clear()` が、別のアプリのデータを読んだり、削除したり、ログに出したりすることはありません。
- 自分のものでない値は**エラーではなく**、そのキーが別の誰かのものだという証拠です。読み飛ばして `debug` で報告します。`logger.error` は、自分のラッパーを持つのに失敗したキーと、ブロックされたオリジンのような本当のストレージアクセスの障害だけに使います。

```typescript
import { setLogLevel } from 'strata-storage';
setLogLevel('debug');   // names every skipped key and why
```

:::note 2.9.0 より前
空の接頭辞により、アダプターはオリジンのすべてのキーを自分のものとして扱っていました。TTL の巡回のたびに `Failed to get key <foreign-key> from localStorage: SyntaxError…` をログに出し、`keys()` で他者のキーを返し、JSON にたまたま期限切れの `expires` を含む他者のキーを削除することもありました。接頭辞や namespace の設定は、キーを整理しておくために今もよい習慣ですが、他者のキーに触れないために必要なものではなくなりました。
:::

## 使い方 {#usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

// Explicitly use localStorage
await storage.set('preference', value, { storage: 'localStorage' });
```

## 設定 {#configuration}

```typescript
const storage = defineStorage({
  adapters: {
    localStorage: {
      prefix: 'myapp_'
    }
  }
});
```

### 設定オプション {#configuration-options}

- `prefix`（文字列）：このアダプターの物理キーの接頭辞です。インスタンス全体の `keyPrefix` の既定値は `strata:` で、外部の読み手がわかっている場合は `false` にできます。アダプターの接頭辞は、それより優先されます。アダプターは、引き続きラッパーの形で自分の保存した値を見分けます。

## 機能 {#features}

### タブ間の同期 {#cross-tab-synchronization}

```typescript
// Changes are synchronized across tabs
storage.subscribe((change) => {
  if (change.source === 'remote') {
    console.log(`Tab updated ${change.key}`);
  }
}, { storage: 'localStorage' });
```

### ドメイン単位の永続性 {#domain-persistence}

```typescript
// Data persists for the domain
await storage.set('userData', user, { storage: 'localStorage' });
// Available after browser restart
```

### 同期型の操作 {#synchronous-operations}

```typescript
// LocalStorage operations are synchronous under the hood
// But Strata wraps them in promises for consistency
const value = await storage.get('key', { storage: 'localStorage' });
```

## 使う場面 {#use-cases}

### 1. ユーザーの設定 {#1-user-preferences}

```typescript
class PreferenceManager {
  async saveTheme(theme: 'light' | 'dark') {
    await storage.set('theme', theme, { 
      storage: 'localStorage' 
    });
  }
  
  async getTheme() {
    return await storage.get<'light' | 'dark'>('theme', { 
      storage: 'localStorage' 
    }) || 'light';
  }
  
  async saveLanguage(lang: string) {
    await storage.set('language', lang, { 
      storage: 'localStorage' 
    });
  }
}
```

### 2. フォームの下書き保存 {#2-form-draft-saving}

```typescript
// Auto-save form drafts
function setupFormAutosave(formId: string) {
  const form = document.getElementById(formId);
  
  form?.addEventListener('input', async (e) => {
    const formData = new FormData(form as HTMLFormElement);
    const data = Object.fromEntries(formData);
    
    await storage.set(`draft:${formId}`, data, {
      storage: 'localStorage',
      ttl: 604800000 // 7 days
    });
  });
  
  // Restore draft on load
  const draft = await storage.get(`draft:${formId}`, {
    storage: 'localStorage'
  });
  
  if (draft) {
    // Restore form fields
  }
}
```

### 3. ショッピングカート {#3-shopping-cart}

```typescript
class CartManager {
  private cartKey = 'shopping_cart';
  
  async addItem(item: CartItem) {
    const cart = await this.getCart();
    cart.items.push(item);
    cart.updatedAt = Date.now();
    
    await storage.set(this.cartKey, cart, {
      storage: 'localStorage'
    });
  }
  
  async getCart(): Promise<Cart> {
    const cart = await storage.get<Cart>(this.cartKey, {
      storage: 'localStorage'
    });
    
    return cart || { items: [], updatedAt: Date.now() };
  }
  
  async clearCart() {
    await storage.remove(this.cartKey, {
      storage: 'localStorage'
    });
  }
}
```

### 4. オフラインキュー {#4-offline-queue}

```typescript
// Queue actions for offline processing
class OfflineQueue {
  async addAction(action: Action) {
    const queue = await this.getQueue();
    queue.push({
      ...action,
      timestamp: Date.now()
    });
    
    await storage.set('offline_queue', queue, {
      storage: 'localStorage'
    });
  }
  
  async processQueue() {
    const queue = await this.getQueue();
    
    for (const action of queue) {
      try {
        await this.processAction(action);
        // Remove processed action
      } catch (error) {
        // Keep in queue for retry
      }
    }
  }
  
  private async getQueue() {
    return await storage.get('offline_queue', {
      storage: 'localStorage'
    }) || [];
  }
}
```

## ストレージの上限 {#storage-limits}

ブラウザーのストレージの上限は、ブラウザー、端末、オリジン、プライベートブラウズ、その時点の空き容量によって変わります。容量超過のエラーは書き込みで起こりうる結果として扱い、ブラウザーごとの固定の容量を前提に設計しないでください。

### 容量超過エラーの処理 {#handling-quota-errors}

```typescript
import { QuotaExceededError } from 'strata-storage';

try {
  await storage.set('data', largeData, { storage: 'localStorage' });
} catch (error) {
  if (error instanceof QuotaExceededError) {
    // Only remove data that your application can recreate.
    await storage.clear({
      storage: 'localStorage',
      prefix: 'cache:',
    });
    await storage.set('data', largeData, { storage: 'localStorage' });
  } else {
    throw error;
  }
}
```

## 別オリジンの制限 {#cross-origin-limitations}

```typescript
// LocalStorage is bound to origin (protocol + domain + port)
// https://example.com cannot access http://example.com localStorage
// example.com:3000 cannot access example.com:3001 localStorage

// Use a consistent origin or implement cross-origin communication
if (window.location.origin === 'https://app.example.com') {
  await storage.set('data', value, { storage: 'localStorage' });
}
```

## ベストプラクティス {#best-practices}

### 1. 接頭辞を使う {#1-use-prefixes}

```typescript
// Namespace your keys to avoid conflicts
const storage = defineStorage({
  adapters: {
    localStorage: {
      prefix: 'myapp_v1_'
    }
  }
});
```

### 2. バージョンを付ける {#2-implement-versioning}

```typescript
// Version your storage schema
const STORAGE_VERSION = 2;

async function migrateStorage() {
  const version = await storage.get('_version', { 
    storage: 'localStorage' 
  });
  
  if (!version || version < STORAGE_VERSION) {
    // Run migrations
    if (version === 1) {
      await migrateV1ToV2();
    }
    
    await storage.set('_version', STORAGE_VERSION, { 
      storage: 'localStorage' 
    });
  }
}
```

### 3. ストレージイベントを処理する {#3-handle-storage-events}

```typescript
// Listen for changes from other tabs
window.addEventListener('storage', (e) => {
  if (e.key?.startsWith('myapp_')) {
    console.log('Storage changed:', e.key, e.newValue);
  }
});

// Or use Strata's subscription
const unsubscribe = storage.subscribe((change) => {
  console.log('Change detected:', change);
}, { storage: 'localStorage' });
```

### 4. 大きなデータを圧縮する {#4-compress-large-data}

```typescript
import { defineStorage } from 'strata-storage';

const compressedStorage = defineStorage({ compression: { enabled: true } });
await compressedStorage.set('largeData', data, {
  storage: 'localStorage',
  compress: true,
});
```

圧縮が動くのは、インスタンスに `compression.enabled: true` があるときだけです。書き込みごとのフラグだけでは、圧縮処理は用意されません。値が小さくならない場合は、圧縮せずに残すことがあります。

## 性能についての考慮 {#performance-considerations}

### 1. ブロックする操作 {#1-blocking-operations}

```typescript
// localStorage is synchronous and can block the main thread
// For large operations, consider batching

const batch = [];
for (let i = 0; i < 1000; i++) {
  batch.push({ key: `item_${i}`, value: data[i] });
}

// Batch write
for (const { key, value } of batch) {
  await storage.set(key, value, { storage: 'localStorage' });
}
```

### 2. JSON へのシリアライズ {#2-json-serialization}

```typescript
// Avoid storing non-serializable values
const good = {
  name: 'John',
  age: 30,
  tags: ['user', 'active']
};

const bad = {
  date: new Date(), // Loses type
  func: () => {}, // Cannot serialize
  regex: /pattern/ // Loses type
};

// Adapter-level serialize/deserialize callbacks are not part of StrataConfig.
// Convert a custom value to a supported data shape before calling set().
```

## セキュリティについての考慮 {#security-considerations}

### 1. 機密データを入れない {#1-no-sensitive-data}

アカウントのパスワードを、クライアント側のどのアダプターにも保存しないでください。ブラウザーの `localStorage` は、同じオリジンのスクリプトから読めます。Capacitor アプリなら、端末に置く認証情報のためにネイティブの `secure` アダプターを登録できますが、それはサーバーの認証セッションでも、ブラウザーのフォールバックでもありません。

### 2. XSS の脆弱性 {#2-xss-vulnerabilities}

```typescript
// Validate data before storing
function sanitizeUserInput(input: string): string {
  // Remove potential XSS vectors
  return input.replace(/<script[^>]*>.*?<\/script>/gi, '');
}

await storage.set('userContent', sanitizeUserInput(content), {
  storage: 'localStorage'
});
```

## 移行とフォールバック {#migration-and-fallbacks}

```typescript
// Fallback chain when localStorage is not available
await storage.set('data', value, {
  storage: ['localStorage', 'sessionStorage', 'memory']
});

// Check availability
if (storage.getAvailableStorageTypes().includes('localStorage')) {
  // Use localStorage
} else {
  // Use alternative
}
```

## デバッグ {#debugging}

```typescript
// Debug localStorage contents
const allKeys = await storage.keys(undefined, { storage: 'localStorage' });
for (const key of allKeys) {
  const value = await storage.get(key, { storage: 'localStorage' });
  console.log(key, value);
}

// Get size information
const size = await storage.size(true);
console.log('LocalStorage usage:', size.byStorage?.localStorage);
```

## 関連項目 {#see-also}

- [ストレージアダプターの概要](../README.md)
- [SessionStorage アダプター](./sessionstorage.md) - セッション単位のストレージ
- [IndexedDB アダプター](./indexeddb.md) - 大きなデータ向けのストレージ
- [タブ間の同期ガイド](../../../guides/features/sync.md)
