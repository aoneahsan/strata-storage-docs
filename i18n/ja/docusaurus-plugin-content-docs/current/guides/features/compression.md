---
description: "Strata Storage の圧縮ガイド：クイックスタート、設定、自動と手動の圧縮、圧縮された値の見分け方、圧縮を使う場面。"
---

# 圧縮ガイド

Strata Storage の圧縮機能で、保存領域を節約するためのガイドです。

## 概要 {#overview}

Strata Storage には LZ-string の圧縮が組み込まれていて、大きなデータの保存サイズを自動で減らします。

## クイックスタート {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

// Enable compression globally
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024 // Compress data > 1KB
  }
});

// Or per operation
await storage.set('large_data', data, {
  compress: true
});
```

## 設定 {#configuration}

```typescript
interface CompressionConfig {
  enabled?: boolean;      // Enable by default
  algorithm?: 'lz';       // Compression algorithm
  threshold?: number;     // Size threshold in bytes (1024)
}
```

## 使い方のサンプル {#usage-examples}

### 自動の圧縮 {#automatic-compression}

```typescript
// Automatically compress large data
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 5000 // 5KB
  }
});

// This will be compressed if > 5KB
await storage.set('dataset', largeDataset);
```

### 手動の圧縮 {#manual-compression}

```typescript
// Force compression regardless of size
await storage.set('data', smallData, {
  compress: true
});

// Disable compression for specific data
await storage.set('already_compressed', zipFile, {
  compress: false
});
```

### 圧縮の有無を見分ける {#compression-detection}

```typescript
import { CompressionManager } from 'strata-storage';

// Measure how a value compresses with the CompressionManager
const compression = new CompressionManager({ threshold: 1024 });
const result = await compression.compress(value);

if (compression.isCompressedData(result)) {
  console.log('Original size:', result.originalSize);
  console.log('Compressed size:', result.compressedSize);
  console.log('Savings %:', compression.getSavingsPercentage(result));
}
```

## 圧縮の使い分け {#compression-strategies}

### 1. 選んで圧縮する {#1-selective-compression}

```typescript
class SmartCompression {
  async store(key: string, value: unknown) {
    const serialized = JSON.stringify(value);
    const shouldCompress = this.shouldCompress(serialized);
    
    await storage.set(key, value, {
      compress: shouldCompress
    });
  }
  
  shouldCompress(data: string): boolean {
    // Don't compress already compressed formats
    if (this.isCompressed(data)) return false;
    
    // Check compression ratio
    const ratio = this.estimateCompressionRatio(data);
    return ratio > 0.3; // 30% reduction
  }
}
```

### 2. 種類ごとに圧縮する {#2-type-based-compression}

```typescript
// Compress specific data types
async function storeWithCompression(key: string, value: unknown) {
  const options: StorageOptions = {};
  
  if (typeof value === 'string' && value.length > 1000) {
    options.compress = true;
  } else if (Array.isArray(value) && value.length > 100) {
    options.compress = true;
  } else if (value instanceof ArrayBuffer) {
    options.compress = false; // Binary data
  }
  
  await storage.set(key, value, options);
}
```

### 3. 圧縮と暗号化 {#3-compression--encryption}

```typescript
// Compress before encryption for better security
await storage.set('sensitive_data', largeData, {
  compress: true,  // First compress
  encrypt: true    // Then encrypt
});
// Order: Original → Compressed → Encrypted → Stored
```

## 性能についての考慮 {#performance-considerations}

### 圧縮の負荷 {#compression-overhead}

圧縮にかかる時間は、値と端末によって変わります。自分のデータで測ってください。コーデックは、設定したしきい値より小さい値を飛ばし、圧縮しても小さくならないときは元の値を保存します。

### 圧縮を使う場面 {#when-to-use-compression}

✅ **向くもの：**
- 繰り返しの多い構造の JSON データ
- テキスト（ログ、文書）
- CSV や表形式のデータ
- 大きな設定オブジェクト

❌ **避けたいもの：**
- すでに圧縮されたデータ（画像、動画、zip）
- 小さなデータ（1KB 未満）
- バイナリデータ
- 頻繁に読み書きするデータ（CPU の負荷）

## プラットフォーム別の注意 {#platform-specific-notes}

### ウェブブラウザーの上限 {#web-browser-limits}

```typescript
// Browser storage quotas vary; compression can reduce stored text size.
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 500 // Lower threshold for web
  }
});
```

### モバイルでの最適化 {#mobile-optimization}

```typescript
// Balance compression with battery usage
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 10000 // Higher threshold on mobile
  }
});
```

端末でネイティブの保存先を選ぶ前に、Capacitor のアダプターを登録してください。

## 圧縮の様子を見守る {#monitoring-compression}

```typescript
import { CompressionManager } from 'strata-storage';

class CompressionMonitor {
  private compression = new CompressionManager({ threshold: 1024 });

  async getCompressionStats() {
    const keys = await storage.keys();
    let totalOriginal = 0;
    let totalCompressed = 0;
    
    for (const key of keys) {
      const value = await storage.get(key);
      const result = await this.compression.compress(value);
      if (this.compression.isCompressedData(result)) {
        totalOriginal += result.originalSize;
        totalCompressed += result.compressedSize;
      }
    }
    
    return {
      totalOriginal,
      totalCompressed,
      ratio: totalCompressed / totalOriginal,
      saved: totalOriginal - totalCompressed
    };
  }
}
```

## ベストプラクティス {#best-practices}

1. **適切なしきい値を設定する**：とても小さなデータは圧縮しない
2. **圧縮率を試す**：実際の効果を測る
3. **使われ方を考える**：よく読み書きするものほど、圧縮は控えめに
4. **ほかの機能と組み合わせる**：キャッシュには圧縮と TTL
5. **性能を見守る**：圧縮の負荷を記録する

## トラブルシューティング {#troubleshooting}

### 圧縮が動かない {#compression-not-working}

```typescript
// Debug compression
const storage = defineStorage({
  compression: { enabled: true },
  debug: { enabled: true, verbosity: 'verbose' }
});
```

### データの破損 {#data-corruption}

```typescript
import { CompressionError } from 'strata-storage';

// Handle compression/decompression errors
try {
  const data = await storage.get('compressed_key');
} catch (error) {
  if (error instanceof CompressionError) {
    console.error('Failed to decompress value:', error.message);
    // Remove or re-write the corrupted entry as needed
    await storage.remove('compressed_key');
  }
}
```

## 関連項目 {#see-also}

- [API リファレンス - 圧縮](../../api/features/compression.md)
- [ストレージアダプター](../../api/adapters/README.md)
