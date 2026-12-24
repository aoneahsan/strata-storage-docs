---
description: "Strata Storage 压缩示例：为实例开启自带的 LZ 编解码器，超过阈值时自动压缩或逐次调用压缩，并查看节省了多少。"
---

# 压缩示例

只有实例设置了 `compression.enabled: true`，Strata 自带的 LZ 编解码器才会运行。在没有配置的实例上使用 `compress: true` 选项，不会初始化压缩器。

## 基本压缩 {#basic-compression}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ compression: { enabled: true } });
await storage.set('large-dataset', largeData, { compress: true });
const restored = await storage.get('large-dataset');
```

压缩和解压缩使用异步 API。

## 自动压缩 {#automatic-compression}

```typescript
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024,
    algorithm: 'lz',
  },
});

await storage.set('user-list', largeUserArray);
await storage.set('small-config', { theme: 'dark' });
```

配置的阈值决定数据是否大到需要压缩。压缩不一定能减小每个值的大小。

## 选择性压缩 {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

await storage.set('api-response', jsonData, { compress: true });
await storage.set('small-config', { theme: 'dark' }, { compress: false });
```

要同时使用压缩和加密，请在实例上开启两项功能，并提供加密密码。Strata 先压缩后加密：

```typescript
const storage = defineStorage({
  compression: { enabled: true },
  encryption: { enabled: true },
});

await storage.set('private-draft', draft, {
  compress: true,
  encrypt: true,
  encryptionPassword: password,
});
```

## 压缩统计 {#compression-stats}

`CompressionManager.compress()` 返回你传入的值的压缩结果；它不报告整个数据库节省的总字节数。如果应用需要比较大小，请测量有代表性的输入和实际存储的内容。

## 有条件的压缩 {#conditional-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });
const shouldCompress = JSON.stringify(value).length >= 1024;
await storage.set('result', value, { compress: shouldCompress });
```

## 批量压缩 {#bulk-compression}

重写所有现有的键，会改变它们的存储形式和过期元数据。只有在测试过“读取、写入、再读取”的完整过程和 TTL 要求之后，才迁移数量有限的已知键。

## 另请参阅 {#see-also}

- [压缩指南](../guides/features/compression.md)
- [配置](./configuration.md)
