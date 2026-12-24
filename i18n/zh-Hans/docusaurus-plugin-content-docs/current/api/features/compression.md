---
description: "Strata Storage 的压缩 API：自带的 LZ 编解码器、全局压缩和逐次调用压缩、CompressionConfig 和它的阈值，以及应用压缩的方法。"
---

# 压缩 API

自动压缩数据，减少存储占用并优化性能。

## 概览 {#overview}

Strata Storage 内置压缩功能，使用 LZ-string 算法的纯 JavaScript 实现。它能减少大型对象占用的存储空间，同时保持较快的速度。

## 配置 {#configuration}

### 全局压缩 {#global-compression}

为所有数据开启压缩：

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

### 逐次操作压缩 {#per-operation-compression}

压缩指定的值：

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

逐次操作的标志控制的是已配置的压缩器。如果实例没有设置 `compression.enabled: true`，`compress: true` 不会创建压缩器。

## API 参考 {#api-reference}

### CompressionConfig {#compressionconfig}

压缩的配置选项：

```typescript
interface CompressionConfig {
  enabled?: boolean; // Enable/disable compression
  threshold?: number; // Minimum size in bytes to compress (default: 1024)
  algorithm?: 'lz'; // Compression algorithm (only the bundled zero-dependency LZ codec is implemented)
}
```

### SetOptions.compress {#setoptionscompress}

逐次操作的压缩标志：

```typescript
interface SetOptions {
  compress?: boolean; // Override global compression setting
  // ... other options
}
```

## 方法 {#methods}

### 自动压缩和解压缩 {#automatic-compressiondecompression}

压缩和解压缩会自动进行：

```typescript
// Data is compressed when stored
await storage.set('data', largeObject, { compress: true });

// Data is decompressed when retrieved
const data = await storage.get('data'); // Returns original object
```

### 手动压缩 {#manual-compression}

直接使用导出的 `CompressionManager` 类。它的 `compress`/`decompress` 方法是异步的；`compress()` 返回 `CompressedData` 对象，如果值低于阈值或压缩后不会变小，则返回原来的值：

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

### 查看压缩结果 {#inspect-compression-results}

`CompressionManager` 会报告某个值是否被压缩，以及压缩了多少：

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

## 示例 {#examples}

### 基本压缩 {#basic-compression}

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

### 选择性压缩 {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

// Skip a small value deliberately.
await storage.set('config', { theme: 'dark', lang: 'en' }, { compress: false });

// Ask the configured compressor to examine larger values.
await storage.set('article', longArticleText, { compress: true });
await storage.set('logs', largeLogArray, { compress: true });
```

如果压缩不能减小大小，压缩器可能会保持输入不压缩。

### 压缩与加密结合 {#compression-with-encryption}

两者都配置时，先压缩后加密。请在运行时从应用的认证流程或用户输入的密语中提供密码；不要把它写进浏览器打包文件，也不要和加密的值存放在一起。

```typescript
function createPrivateStorage(encryptionPassword: string) {
  return defineStorage({
    compression: { enabled: true, threshold: 512 },
    encryption: { enabled: true, password: encryptionPassword },
  });
}
```

### 选择阈值 {#choosing-a-threshold}

阈值在创建存储实例时确定。请在目标设备上用有代表性的值测试，设置一个能避免压缩小型写入的阈值。`navigator.storage.estimate()` 报告的是某个源的估计存储额度；它不能确定 `localStorage` 的可靠容量，也不能给出理想的压缩阈值。

### 测量压缩效果 {#compression-measurement}

用导出的管理器测量一个有代表性的值。它报告的是编解码器对这个样本的结果，不是适配器完整写入的测量，也不代表实例存储的每个值。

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

## 性能考虑 {#performance-considerations}

### 什么时候使用压缩 {#when-to-use-compression}

**✅ 适合压缩的数据：**
- 文本内容（文章、日志、JSON 字符串）
- 重复性高的数据
- 条目相似的大型数组
- Base64 编码的数据

**❌ 不适合压缩的数据：**
- 已经压缩过的数据（图片、视频）
- 加密数据（没有可压缩的规律）
- 非常小的数据（<1KB，不值得额外开销）
- 高度随机的数据

### 压缩的影响 {#compression-impact}

压缩比和耗时取决于输入和设备。请在你支持的平台上用实际的值测量。重复的文本通常压缩得很好；已压缩的图片和随机字节往往压缩不了。自带的压缩器不承诺固定的压缩幅度或延迟。

## 最佳实践 {#best-practices}

### 1. 设置合适的阈值 {#1-set-appropriate-threshold}

按你实际写入的值的大小来设置阈值。阈值过低时，即使压缩器最后决定保持小型值不变，也要花时间检查它们。

```typescript
const storage = defineStorage({
  compression: { enabled: true, threshold: 1024 }
});
```

### 2. 搭配合适的存储适配器 {#2-combine-with-right-storage-adapter}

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

### 3. 不要压缩已经压缩过的数据 {#3-dont-compress-already-compressed-data}

```typescript
// ❌ BAD - Double compression
const imageBase64 = '...'; // Already compressed
await storage.set('image', imageBase64, { compress: true });

// ✅ GOOD - Skip compression
await storage.set('image', imageBase64, { compress: false });
```

## 错误处理 {#error-handling}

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

## 另请参阅 {#see-also}

- [加密 API](./encryption.md)
- [TTL API](./ttl.md)
- [存储适配器](../adapters/README.md)
