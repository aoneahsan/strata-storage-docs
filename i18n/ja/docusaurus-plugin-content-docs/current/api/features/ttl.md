---
description: "Strata Storage の TTL API：保存した値に相対、絶対、またはスライド式の期限を付け、インスタンスの既定値を設定し、片付けの巡回を実行またはオフにする方法。"
---

# TTL（有効期限）の管理

## 概要 {#overview}

Strata Storage の TTL 機能は、保存した項目を自動で期限切れにします。期限切れの項目を自動で削除することで、ストレージの空きを保ち、データを新しく保ちます。

## 機能 {#features}

- **自動の期限切れ**：指定した時間が過ぎると、項目は自動で期限切れになります
- **スライド式の期限**：アクセス時に TTL を戻す設定（任意）
- **まとめて片付け**：期限切れの複数の項目を効率よく削除します
- **柔軟な設定**：項目ごと、または全体の TTL の設定
- **プラットフォームを問わない対応**：すべてのプラットフォーム（ウェブ、iOS、Android）で動きます

## 基本の使い方 {#basic-usage}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  ttl: {
    defaultTTL: 3600000, // 1 hour default TTL
    cleanupInterval: 60000, // Check every minute
    autoCleanup: true // Enable automatic cleanup
  }
});

// Set with TTL
await storage.set('temporary-data', data, {
  ttl: 300000 // Expires in 5 minutes
});

// Set with sliding expiration
await storage.set('session-data', sessionInfo, {
  ttl: 1800000, // 30 minutes
  sliding: true // Reset TTL on each access
});

// Set to expire at specific time
await storage.set('daily-cache', cache, {
  expireAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
});
```

## 設定オプション {#configuration-options}

### 全体の TTL の設定 {#global-ttl-configuration}

```typescript
interface TTLConfig {
  // Default TTL for all items (milliseconds)
  defaultTTL?: number;
  
  // How often to check for expired items (milliseconds)
  cleanupInterval?: number;
  
  // Automatically remove expired items
  autoCleanup?: boolean;
  
  // Maximum items to check per cleanup cycle
  batchSize?: number;
  
  // Callback invoked with the keys that expired during a cleanup cycle
  onExpire?: (keys: string[]) => void;
}
```

### 項目ごとの TTL オプション {#per-item-ttl-options}

```typescript
interface StorageOptions {
  // Time to live in milliseconds
  ttl?: number;
  
  // Reset TTL on access
  sliding?: boolean;
  
  // Expire at specific time
  expireAt?: Date | number;
  
  // Expire after a certain date
  expireAfter?: Date | number;
}
```

## 高度な使い方 {#advanced-usage}

### 条件付きの TTL {#conditional-ttl}

```typescript
// Set different TTL based on content type
const ttl = data.type === 'cache' ? 300000 : 3600000;
await storage.set(key, data, { ttl });
```

### 手動の片付け {#manual-cleanup}

```typescript
// Manually trigger a sweep of expired items; resolves with the number removed
const removed = await storage.cleanupExpired();
console.log(`Removed ${removed} expired items`);
```

### TTL と暗号化 {#ttl-with-encryption}

```typescript
// Combine TTL with encryption
await storage.set('secure-temp', sensitiveData, {
  ttl: 600000, // 10 minutes
  encrypt: true,
  encryptionPassword: 'secret'
});
```

## プラットフォーム別の動作 {#platform-specific-behavior}

### ウェブ {#web}
- インスタンスが動いている間、JavaScript のタイマーで定期的に片付けます
- 背景のタブに対するブラウザーの制限で、片付けの巡回が遅れることがあります
- 期限切れの値は、ページの再読み込みの後も含め、読み取り時にも削除されます

### iOS/Android {#iosandroid}
- アプリが動いている間、Capacitor の webview で同じ JavaScript のタイマーを使います
- バックグラウンドでの停止により、片付けの巡回が遅れることがあります
- 期限切れの値は、アプリが戻った後の次の読み取りで削除されます

## 性能についての考慮 {#performance-considerations}

1. **まとめる数**：データの量に合わせて `batchSize` を調整する
2. **確認の間隔**：早めの片付けと性能の釣り合いを取る
3. **ストアの大きさ**：巡回はすべてのレコードを読むため、大きなストアほど時間がかかる
4. **メモリの使用**：期限切れの項目は、片付けるまでメモリを使う

## ベストプラクティス {#best-practices}

1. **適切な TTL の値を使う**：
   - キャッシュ：5～30 分
   - セッション：30 分～2 時間
   - 一時的なもの：1～24 時間
   - 長期：数日または数週間

2. **よく使うデータにはスライド式の期限をオンにする**：
   ```typescript
   await storage.set('active-session', data, {
     ttl: 1800000,
     sliding: true
   });
   ```

3. **タグと組み合わせてまとめて操作する**：
   ```typescript
   await storage.set('cache-item', data, {
     ttl: 300000,
     tags: ['cache', 'api']
   });
   
   // Clear all expired cache items
   await storage.clear({
     tags: ['cache'],
     olderThan: Date.now()
   });
   ```

4. **`onExpire` コールバックで片付けを見守る**：
   ```typescript
   const storage = defineStorage({
     ttl: {
       autoCleanup: true,
       onExpire: (keys) => {
         console.log(`Cleaned ${keys.length} expired items`);
       }
     }
   });
   ```

## API リファレンス {#api-reference}

### TTLManager クラス {#ttlmanager-class}

```typescript
class TTLManager {
  constructor(config?: TTLConfig);
  
  // Calculate expiration timestamp
  calculateExpiration(options?: StorageOptions): number | undefined;
  
  // Check if value is expired
  isExpired(value: StorageValue): boolean;
  
  // Start automatic cleanup
  startAutoCleanup(
    getKeys: () => Promise<string[]>,
    getItem: (key: string) => Promise<StorageValue | null>,
    removeItem: (key: string) => Promise<void>
  ): void;
  
  // Stop automatic cleanup
  stopAutoCleanup(): void;
  
  // Perform a cleanup sweep of expired items; resolves with the removed items
  cleanup(
    getKeys: () => Promise<string[]>,
    getItem: (key: string) => Promise<StorageValue | null>,
    removeItem: (key: string) => Promise<void>
  ): Promise<ExpiredItem[]>;
}
```

## サンプル {#examples}

### TTL 付きのショッピングカート {#shopping-cart-with-ttl}

```typescript
// Cart expires after 1 hour of inactivity
await storage.set('shopping-cart', cartItems, {
  ttl: 3600000,
  sliding: true,
  tags: ['cart', 'user-123']
});
```

### API レスポンスのキャッシュ {#api-response-caching}

```typescript
// Cache API responses with different TTLs
await storage.set(`api-${endpoint}`, response, {
  ttl: endpoint.includes('/static') ? 86400000 : 300000
});
```

### セッションの管理 {#session-management}

```typescript
// Session with absolute expiration
const sessionEnd = Date.now() + (8 * 3600000); // 8 hours
await storage.set('user-session', session, {
  expireAt: sessionEnd,
  encrypt: true
});
```

## トラブルシューティング {#troubleshooting}

### 項目が期限切れにならない {#items-not-expiring}

1. 自動の片付けがオンか確かめる
2. TTL の値がミリ秒か確かめる
3. 片付けの間隔が適切か確かめる
4. キーを読んでみる：巡回がまだでも、期限切れの値は `null` を返します

### 性能の問題 {#performance-issues}

1. 片付けの間隔を延ばす
2. まとめる数を減らす
3. 大きくて短命なデータは、専用のインスタンスに置く

### メモリの使用 {#memory-usage}

1. 片付けの間隔を短くする
2. TTL の値を小さくする
3. 手動で片付けを実行する
4. ストレージの大きさを見守る

## 関連する機能 {#related-features}

- [暗号化](./encryption.md) - 暗号化による安全な保存
- [圧縮](./compression.md) - 保存する大きさを減らす
- [同期](./sync.md) - タブ間の同期
- [クエリ](./query.md) - 保存したデータの検索
