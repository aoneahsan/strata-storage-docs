---
description: "Strata Storage の圧縮のサンプル：インスタンスで付属の LZ コーデックをオンにし、しきい値を超えたら自動で、または呼び出しごとに圧縮し、減った量を確かめる。"
---

# 圧縮のサンプル

Strata に付属の LZ コーデックは、インスタンスに `compression.enabled: true` があるときに動きます。設定のないインスタンスで `compress: true` を指定しても、圧縮処理は初期化されません。

## 基本の圧縮 {#basic-compression}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ compression: { enabled: true } });
await storage.set('large-dataset', largeData, { compress: true });
const restored = await storage.get('large-dataset');
```

圧縮と展開には、非同期の API を使います。

## 自動の圧縮 {#automatic-compression}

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

圧縮するだけの大きさがあるかどうかは、設定したしきい値で決まります。圧縮しても小さくならない値もあります。

## 選んで圧縮する {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

await storage.set('api-response', jsonData, { compress: true });
await storage.set('small-config', { theme: 'dark' }, { compress: false });
```

圧縮と暗号化を組み合わせるには、インスタンスで両方の機能をオンにし、暗号化のパスワードを渡します。Strata は暗号化の前に圧縮します。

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

## 圧縮の結果 {#compression-stats}

`CompressionManager.compress()` が返すのは、渡した値の圧縮結果です。データベース全体で減ったバイト数は報告しません。大きさの比較が必要なら、代表的な入力と、実際に保存された内容を測ってください。

## 条件付きの圧縮 {#conditional-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });
const shouldCompress = JSON.stringify(value).length >= 1024;
await storage.set('result', value, { compress: shouldCompress });
```

## まとめて圧縮する {#bulk-compression}

既存のキーをすべて書き直すと、保存の形式と期限のメタデータが変わります。読み取り、書き込み、読み戻しのひと通りと、必要な TTL を試してから、範囲の決まった既知のキーだけを移行してください。

## 関連項目 {#see-also}

- [圧縮ガイド](../guides/features/compression.md)
- [設定](./configuration.md)
