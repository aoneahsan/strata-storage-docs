---
description: "Strata Storage の圧縮 API：付属の LZ コーデック、全体と呼び出しごとの圧縮、CompressionConfig としきい値、圧縮を行うメソッド。"
---

# 圧縮 API

データを自動で圧縮し、保存する大きさを抑えて性能を高めます。

## 概要 {#overview}

Strata Storage には、LZ-string アルゴリズムを純粋な JavaScript で実装した圧縮が付属しています。大きなオブジェクトの保存領域を減らしつつ、速さを保ちます。

## 設定 {#configuration}

### 全体の圧縮 {#global-compression}

すべてのデータで圧縮をオンにします。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024 // Only compress data larger than 1KB
  }
});

// All large objects are now automatically compressed
await storage.set('largeData', bigObject);
```

### 操作ごとの圧縮 {#per-operation-compression}

特定の値だけを圧縮します。

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ compression: { enabled: true } });

// Skip compression for a specific value.
await storage.set('small', 'value', { compress: false });

// Allow compression for a specific value when it reduces size.
await storage.set('large', bigObject, {
  compress: true
});
```

操作ごとのフラグは、設定済みの圧縮処理を制御するものです。`compression.enabled: true` のないインスタンスで `compress: true` を指定しても、圧縮処理は用意されません。

## API リファレンス {#api-reference}

### CompressionConfig {#compressionconfig}

圧縮の設定オプション：

```typescript
interface CompressionConfig {
  enabled?: boolean; // Enable/disable compression
  threshold?: number; // Minimum size in bytes to compress (default: 1024)
  algorithm?: 'lz'; // Compression algorithm (only the bundled zero-dependency LZ codec is implemented)
}
```

### SetOptions.compress {#setoptionscompress}

操作ごとの圧縮フラグ：

```typescript
interface SetOptions {
  compress?: boolean; // Override global compression setting
  // ... other options
}
```

## メソッド {#methods}

### 自動の圧縮と展開 {#automatic-compressiondecompression}

圧縮と展開は自動で行われます。

```typescript
// Data is compressed when stored
await storage.set('data', largeObject, { compress: true });

// Data is decompressed when retrieved
const data = await storage.get('data'); // Returns original object
```

### 手動の圧縮 {#manual-compression}

エクスポートされた `CompressionManager` クラスを直接使います。`compress`/`decompress` メソッドは非同期です。`compress()` は `CompressedData` オブジェクトを返します。値がしきい値より小さいとき、または小さくならないときは、元の値を返します。

```typescript
import { CompressionManager } from 'strata-storage';

const manager = new CompressionManager({ threshold: 1024 });
const data = 'Large string data...'.repeat(1000);

// Compress -> CompressedData | original value
const compressed = await manager.compress(data);

if (manager.isCompressedData(compressed)) {
  console.log(`Original: ${compressed.originalSize} bytes`);
  console.log(`Compressed: ${compressed.compressedSize} bytes`);

  // Decompress -> original value
  const decompressed = await manager.decompress(compressed);
  console.log(decompressed === data); // true
}
```

### 圧縮の結果を調べる {#inspect-compression-results}

`CompressionManager` は、値が圧縮されたか、どれだけ小さくなったかを報告します。

```typescript
import { CompressionManager } from 'strata-storage';

const manager = new CompressionManager({ threshold: 1024 });
const result = await manager.compress(largeObject);

if (manager.isCompressedData(result)) {
  console.log(result.originalSize); // Size before compression (bytes)
  console.log(result.compressedSize); // Size after compression (bytes)
  console.log(manager.getCompressionRatio(result)); // e.g. 0.3
  console.log(manager.getSavingsPercentage(result)); // e.g. 70
}
```

## サンプル {#examples}

### 基本の圧縮 {#basic-compression}

```typescript
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024 // Compress data > 1KB
  }
});

// Small data - not compressed
await storage.set('small', 'Hello'); // 5 bytes, not compressed

// Large data - compressed
await storage.set('large', 'x'.repeat(2000), {
  compress: true
}); // 2000 bytes, compressed
```

### 選んで圧縮する {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

// Skip a small value deliberately.
await storage.set('config', { theme: 'dark', lang: 'en' }, { compress: false });

// Ask the configured compressor to examine larger values.
await storage.set('article', longArticleText, { compress: true });
await storage.set('logs', largeLogArray, { compress: true });
```

圧縮しても小さくならない入力は、圧縮されずに残ることがあります。

### 暗号化と組み合わせる {#compression-with-encryption}

両方を設定した場合、圧縮は暗号化の前に行われます。パスワードは、アプリの認証やユーザーが入力した秘密の値から、実行時に渡してください。ブラウザーのバンドルに埋め込んだり、暗号化した値のそばに保存したりしないでください。

```typescript
function createPrivateStorage(encryptionPassword: string) {
  return defineStorage({
    compression: { enabled: true, threshold: 512 },
    encryption: { enabled: true, password: encryptionPassword },
  });
}
```

### しきい値を選ぶ {#choosing-a-threshold}

しきい値は、ストレージのインスタンスを作るときに決めます。対象の端末で代表的な値を試し、小さな書き込みの圧縮を避けられるしきい値を設定してください。`navigator.storage.estimate()` が報告するのは、オリジンのストレージの推定の枠です。`localStorage` の確かな容量や、理想的な圧縮のしきい値を示すものではありません。

### 圧縮を測る {#compression-measurement}

エクスポートされたマネージャーで、代表的な値を測ります。報告されるのは、そのサンプルに対するコーデックの結果です。アダプターの書き込み全体や、インスタンスが保存するすべての値の測定ではありません。

```typescript
import { CompressionManager } from 'strata-storage';

const sample = { entries: Array.from({ length: 100 }, () => 'repeated text') };
const compressor = new CompressionManager({ threshold: 1024 });
const start = performance.now();
const result = await compressor.compress(sample);
const elapsedMs = performance.now() - start;

if (compressor.isCompressedData(result)) {
  console.log({
    originalBytes: result.originalSize,
    compressedBytes: result.compressedSize,
    elapsedMs,
  });
} else {
  console.log({ compressed: false, elapsedMs });
}
```

## 性能についての考慮 {#performance-considerations}

### 圧縮を使う場面 {#when-to-use-compression}

**✅ 圧縮に向くもの：**
- テキスト（記事、ログ、JSON 文字列）
- 繰り返しの多いデータ
- 似た項目が並ぶ大きな配列
- Base64 でエンコードされたデータ

**❌ 圧縮に向かないもの：**
- すでに圧縮されたデータ（画像、動画）
- 暗号化されたデータ（圧縮できるパターンがない）
- とても小さなデータ（1KB 未満は手間に見合わない）
- ランダム性の高いデータ

### 圧縮の効果 {#compression-impact}

圧縮率と時間は、入力と端末によって変わります。対応するプラットフォームで、実際の値を使って測ってください。繰り返しの多いテキストはよく縮むことが多く、圧縮済みの画像やランダムなバイト列は縮まないことが多いものです。付属の圧縮処理は、決まった削減率や遅延を約束しません。

## ベストプラクティス {#best-practices}

### 1. 適切なしきい値を設定する {#1-set-appropriate-threshold}

実際に書き込む値の大きさに合わせて、しきい値を設定してください。しきい値が低すぎると、結局は圧縮しない小さな値の確認にも時間を使います。

```typescript
const storage = defineStorage({
  compression: { enabled: true, threshold: 1024 }
});
```

### 2. 適切なストレージアダプターと組み合わせる {#2-combine-with-right-storage-adapter}

```typescript
// Skip compression when the value is already small enough for your use case.
await storage.set('largeData', data, {
  storage: 'indexedDB',
  compress: false
});

// Compression can reduce repetitive values before a browser storage write.
await storage.set('largeData', data, {
  storage: 'localStorage',
  compress: true
});
```

### 3. 圧縮済みのデータを圧縮しない {#3-dont-compress-already-compressed-data}

```typescript
// ❌ BAD - Double compression
const imageBase64 = '...'; // Already compressed
await storage.set('image', imageBase64, { compress: true });

// ✅ GOOD - Skip compression
await storage.set('image', imageBase64, { compress: false });
```

## エラー処理 {#error-handling}

```typescript
import { CompressionError } from 'strata-storage';

try {
  await storage.set('data', largeData, { compress: true });
} catch (error) {
  if (error instanceof CompressionError) {
    console.error('Compression failed:', error.message);
    // Fallback: Store without compression
    await storage.set('data', largeData, { compress: false });
  }
}
```

## 関連項目 {#see-also}

- [暗号化 API](./encryption.md)
- [TTL API](./ttl.md)
- [ストレージアダプター](../adapters/README.md)
