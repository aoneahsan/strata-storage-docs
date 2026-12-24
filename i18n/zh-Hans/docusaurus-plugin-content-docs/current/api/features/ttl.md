---
description: "Strata Storage 的 TTL API：给存储的值设置相对、绝对或滑动过期时间，设置实例默认值，运行或关闭定期清理。"
---

# TTL（存活时间）管理

## 概览 {#overview}

Strata Storage 的 TTL 功能会让存储的条目自动过期。它自动删除过期的条目，有助于管理存储空间并保持数据新鲜。

## 功能 {#features}

- **自动过期**：条目在指定时间之后自动过期
- **滑动过期**：可选，访问时重新计算 TTL
- **批量清理**：高效删除多个过期条目
- **灵活配置**：逐个条目或全局设置 TTL
- **跨平台支持**：适用于所有平台（网页、iOS、Android）

## 基本用法 {#basic-usage}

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

## 配置选项 {#configuration-options}

### 全局 TTL 配置 {#global-ttl-configuration}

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

### 逐个条目的 TTL 选项 {#per-item-ttl-options}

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

## 高级用法 {#advanced-usage}

### 有条件的 TTL {#conditional-ttl}

```typescript
// Set different TTL based on content type
const ttl = data.type === 'cache' ? 300000 : 3600000;
await storage.set(key, data, { ttl });
```

### 手动清理 {#manual-cleanup}

```typescript
// Manually trigger a sweep of expired items; resolves with the number removed
const removed = await storage.cleanupExpired();
console.log(`Removed ${removed} expired items`);
```

### TTL 与加密结合 {#ttl-with-encryption}

```typescript
// Combine TTL with encryption
await storage.set('secure-temp', sensitiveData, {
  ttl: 600000, // 10 minutes
  encrypt: true,
  encryptionPassword: 'secret'
});
```

## 各平台的行为 {#platform-specific-behavior}

### 网页 {#web}
- 实例活动期间，用 JavaScript 计时器定期清理
- 浏览器限制后台标签页时，清理可能会推迟
- 读取时也会删除过期的值，包括重新加载页面之后

### iOS/Android {#iosandroid}
- 应用活动期间，在 Capacitor webview 中使用同样的 JavaScript 计时器
- 应用在后台暂停时，清理可能会推迟
- 应用恢复后，过期的值会在下一次读取时删除

## 性能考虑 {#performance-considerations}

1. **批次大小**：根据数据量调整 `batchSize`
2. **检查间隔**：在及时清理和性能之间取得平衡
3. **存储大小**：清理会读取每条记录，所以存储越大耗时越长
4. **内存占用**：过期的条目在清理之前仍会占用内存

## 最佳实践 {#best-practices}

1. **使用合适的 TTL 值**：
   - 缓存：5-30 分钟
   - 会话：30 分钟 - 2 小时
   - 临时数据：1-24 小时
   - 长期数据：几天或几周

2. **为活跃数据开启滑动过期**：
   ```typescript
   await storage.set('active-session', data, {
     ttl: 1800000,
     sliding: true
   });
   ```

3. **与标签结合进行批量操作**：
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

4. **通过 `onExpire` 回调监控清理**：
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

## API 参考 {#api-reference}

### TTLManager 类 {#ttlmanager-class}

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

## 示例 {#examples}

### 带 TTL 的购物车 {#shopping-cart-with-ttl}

```typescript
// Cart expires after 1 hour of inactivity
await storage.set('shopping-cart', cartItems, {
  ttl: 3600000,
  sliding: true,
  tags: ['cart', 'user-123']
});
```

### 缓存 API 响应 {#api-response-caching}

```typescript
// Cache API responses with different TTLs
await storage.set(`api-${endpoint}`, response, {
  ttl: endpoint.includes('/static') ? 86400000 : 300000
});
```

### 会话管理 {#session-management}

```typescript
// Session with absolute expiration
const sessionEnd = Date.now() + (8 * 3600000); // 8 hours
await storage.set('user-session', session, {
  expireAt: sessionEnd,
  encrypt: true
});
```

## 故障排查 {#troubleshooting}

### 条目没有过期 {#items-not-expiring}

1. 检查是否开启了自动清理
2. 确认 TTL 的值以毫秒为单位
3. 确认清理间隔合理
4. 读取该键：即使清理还没有运行，过期的值也会返回 `null`

### 性能问题 {#performance-issues}

1. 加大清理间隔
2. 减小批次大小
3. 把大型的短期数据放进单独的实例

### 内存占用 {#memory-usage}

1. 缩短清理间隔
2. 减小 TTL 的值
3. 手动触发清理
4. 监控存储大小

## 相关功能 {#related-features}

- [加密](./encryption.md) - 用加密安全地存储
- [压缩](./compression.md) - 减少存储占用
- [同步](./sync.md) - 跨标签页同步
- [查询](./query.md) - 查询已存的数据
