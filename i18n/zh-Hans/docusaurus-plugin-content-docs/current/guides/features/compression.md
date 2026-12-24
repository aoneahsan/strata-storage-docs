---
description: "Strata Storage 压缩指南：快速入门、配置、自动和手动压缩、识别压缩过的值，以及什么时候适合压缩。"
---

# 压缩指南

使用 Strata Storage 的压缩功能优化存储空间的指南。

## 概览 {#overview}

Strata Storage 内置 LZ-string 压缩，可以自动减小大型数据的存储大小。

## 快速入门 {#quick-start}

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

## 配置 {#configuration}

```typescript
interface CompressionConfig {
  enabled?: boolean;      // Enable by default
  algorithm?: 'lz';       // Compression algorithm
  threshold?: number;     // Size threshold in bytes (1024)
}
```

## 用法示例 {#usage-examples}

### 自动压缩 {#automatic-compression}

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

### 手动压缩 {#manual-compression}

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

### 识别压缩 {#compression-detection}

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

## 压缩策略 {#compression-strategies}

### 1. 选择性压缩 {#1-selective-compression}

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

### 2. 按类型压缩 {#2-type-based-compression}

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

### 3. 压缩 + 加密 {#3-compression--encryption}

```typescript
// Compress before encryption for better security
await storage.set('sensitive_data', largeData, {
  compress: true,  // First compress
  encrypt: true    // Then encrypt
});
// Order: Original → Compressed → Encrypted → Stored
```

## 性能考虑 {#performance-considerations}

### 压缩的开销 {#compression-overhead}

压缩耗时取决于值和设备。请测量你自己的工作负载；编解码器会跳过低于配置阈值的值，压缩后不会变小时则存储原来的值。

### 什么时候使用压缩 {#when-to-use-compression}

✅ **适合：**
- 结构重复的 JSON 数据
- 文本内容（日志、文档）
- CSV 或表格数据
- 大型配置对象

❌ **避免用于：**
- 已经压缩过的数据（图片、视频、zip）
- 小型数据（<1KB）
- 二进制数据
- 频繁访问的数据（CPU 开销）

## 各平台说明 {#platform-specific-notes}

### 网页浏览器的限制 {#web-browser-limits}

```typescript
// Browser storage quotas vary; compression can reduce stored text size.
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 500 // Lower threshold for web
  }
});
```

### 移动端优化 {#mobile-optimization}

```typescript
// Balance compression with battery usage
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 10000 // Higher threshold on mobile
  }
});
```

在设备上选择原生存储之前，请先注册 Capacitor 适配器。

## 监控压缩 {#monitoring-compression}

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

## 最佳实践 {#best-practices}

1. **设置合适的阈值**：不要压缩很小的数据
2. **测试压缩比**：测量实际的好处
3. **考虑访问方式**：访问越频繁，越应少用压缩
4. **与其他功能结合**：缓存可以使用压缩 + TTL
5. **监控性能**：跟踪压缩的开销

## 故障排查 {#troubleshooting}

### 压缩不起作用 {#compression-not-working}

```typescript
// Debug compression
const storage = defineStorage({
  compression: { enabled: true },
  debug: { enabled: true, verbosity: 'verbose' }
});
```

### 数据损坏 {#data-corruption}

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

## 另请参阅 {#see-also}

- [API 参考 - 压缩](../../api/features/compression.md)
- [存储适配器](../../api/adapters/README.md)
