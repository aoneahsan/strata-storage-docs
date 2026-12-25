---
description: "Strata Storage の暗号化 API：EncryptionManager、EncryptionConfig、EncryptedData と、encrypt()、decrypt()、generatePassword() のオプション。"
---

# 暗号化 API リファレンス

Strata Storage の暗号化機能の API ドキュメントです。

> **対応する実行環境：** 暗号化は Web Crypto API（`crypto.subtle`）を使います。Node/SSR で使うには Node 24.13 以降が必要です。暗号化に頼る前に、対象の実行環境で `globalThis.crypto.subtle` を確認してください。

## クラス {#classes}

### EncryptionManager {#encryptionmanager}

Web Crypto API を使って、暗号化と復号の操作を管理します。

```typescript
class EncryptionManager {
  constructor(config?: EncryptionConfig)
  isAvailable(): boolean
  encrypt(data: unknown, password: string): Promise<EncryptedData>
  decrypt<T = unknown>(encrypted: EncryptedData, password: string): Promise<T>
  generatePassword(length?: number): string
  hash(data: string): Promise<string>
  clearCache(): void
}
```

> `encrypt` は JSON にできる値なら何でも受け取り（入力を `JSON.stringify` します）、`decrypt` は文字列そのものではなく、復元した元の値（`Promise<T>`）を返します。鍵、ソルト、IV は内部で作られます。公開の `generateKey`/`generateSalt`/`generateIV` はありません。

## インターフェイス {#interfaces}

### EncryptionConfig {#encryptionconfig}

`EncryptionManager` が受け取るオプション（アルゴリズムと鍵導出のパラメーター）：

```typescript
interface EncryptionConfig {
  algorithm?: 'AES-GCM' | 'AES-CBC'; // default: 'AES-GCM'
  keyLength?: 128 | 192 | 256;       // AES key length in bits (default: 256)
  iterations?: number;               // PBKDF2 iterations (default: 600000)
  saltLength?: number;               // Salt length in bytes (default: 16)
  keyDerivation?: 'PBKDF2';          // Only PBKDF2 is supported
}
```

> `enabled` と `password` は**ストレージ側**のオプションです。`EncryptionManager` の `EncryptionConfig` の中ではなく、`Strata` コンストラクターの `encryption` に設定します（[Strata での使い方](#usage-with-strata)を参照）。

**アルゴリズム：**
- **`AES-GCM`**（既定）：認証付き暗号（AEAD）です。GCM の認証タグは暗号文の末尾に付きます。
- **`AES-CBC`**：CBC モードは **Encrypt-then-MAC で認証されます**。同じパスワードから、用途を分けて別の HMAC-SHA256 の鍵を導出し、`iv ‖ ciphertext` に対する HMAC タグを `mac` に保存して、**復号の前に検証します**。これにより、CBC の改変可能性とパディングオラクルの弱点を塞ぎます。

### EncryptedData {#encrypteddata}

```typescript
interface EncryptedData {
  data: string;        // Base64 encoded ciphertext
  salt: string;        // Base64 encoded salt
  iv: string;          // Base64 encoded initialization vector
  algorithm: string;   // Algorithm used ('AES-GCM' | 'AES-CBC')
  iterations: number;  // PBKDF2 iterations actually used (used on decrypt)
  mac?: string;        // Base64 HMAC-SHA256 over (iv || ciphertext) — AES-CBC only
}
```

> **古い AES-CBC データには互換性のない変更：** 認証が加わる前に書かれた AES-CBC の暗号文には `mac` がなく、読み取り時に、再暗号化を求める明確なエラーで失敗します。古いビルドで読んで今のビルドで書き直すか、`AES-GCM` に切り替えてください。**既定の `AES-GCM` のデータには影響しません。**

## メソッド {#methods}

### encrypt {#encrypt}

設定したアルゴリズム（既定は AES-GCM、または認証付き AES-CBC）と PBKDF2 の鍵導出で、JSON にできる値を暗号化します。値は内部で `JSON.stringify` され、ソルトと IV は呼び出しごとに作られます。

```typescript
async encrypt(data: unknown, password: string): Promise<EncryptedData>
```

**引数：**
- `data`：暗号化する値（JSON にできる値）
- `password`：暗号化のパスワード

**戻り値：** 暗号化されたデータの構造に解決される Promise

**例：**
```typescript
const encrypted = await encryptionManager.encrypt(
  { token: 'sensitive data' },
  'strong-password'
);
```

### decrypt {#decrypt}

`encrypt` が作ったデータを復号し、復元した元の値を返します。

```typescript
async decrypt<T = unknown>(encrypted: EncryptedData, password: string): Promise<T>
```

**引数：**
- `encrypted`：暗号化されたデータの構造
- `password`：復号のパスワード

**戻り値：** 元の値（JSON から復元済み）に解決される Promise

**投げるエラー：** MAC や認証の確認に失敗したとき、またはパスワードが違うときは `EncryptionError`

**例：**
```typescript
try {
  const decrypted = await encryptionManager.decrypt<{ token: string }>(
    encrypted,
    'strong-password'
  );
} catch (error) {
  console.error('Wrong password or corrupted/tampered data');
}
```

### generatePassword {#generatepassword}

暗号学的に安全なランダムパスワードを作ります（偏りのない棄却サンプリング）。

```typescript
generatePassword(length?: number): string
```

### hash {#hash}

入力の文字列の SHA-256 ハッシュを 16 進数で返します。

```typescript
async hash(data: string): Promise<string>
```

## Strata での使い方 {#usage-with-strata}

### 全体の暗号化 {#global-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  encryption: {
    enabled: true,
    password: 'global-password',
    algorithm: 'AES-GCM', // or 'AES-CBC' (authenticated via Encrypt-then-MAC)
    iterations: 600000
  }
});

// All operations are encrypted
await storage.set('key', 'value');
```

### 操作ごとの暗号化 {#per-operation-encryption}

```typescript
await storage.set('key', 'value', {
  encrypt: true,
  encryptionPassword: 'specific-password'
});
```

## セキュリティについての考慮 {#security-considerations}

1. **パスワードの強さ**：強く、使い回しのないパスワードを使う
2. **鍵の導出**：反復回数が多いほど安全ですが、遅くなる
3. **ソルト**：常にランダムなソルトを使う（自動で処理）
4. **IV**：常にランダムな IV を使う（自動で処理）
5. **HTTPS**：ブラウザーの Web Crypto API に必要

## プラットフォームの対応 {#platform-support}

暗号化機能は、どのプラットフォームでも **Web Crypto API**（`globalThis.crypto.subtle`）を使います。ここにネイティブの CryptoKit/Keystore の経路はありません。（ネイティブの Keychain/Keystore は別の [Secure アダプター](../adapters/capacitor/secure.md)で、鍵を*どこに*置くかの話です。値の中身を暗号化するこの機能とは別のものです。）

| プラットフォーム | 対応 | 実装 |
|----------|---------|----------------|
| ウェブ（ブラウザー / Web Worker） | ✅ | `crypto.subtle` |
| Capacitor（iOS/Android の webview） | ✅ | `crypto.subtle` |
| Node.js / SSR（Node 24.13 以降） | ✅ `crypto.subtle` が使える場合 | `globalThis.crypto.subtle` |

## エラー処理 {#error-handling}

```typescript
import { EncryptionError } from 'strata-storage';

try {
  await storage.get('encrypted-key');
} catch (error) {
  if (error instanceof EncryptionError) {
    // Handle encryption/decryption errors
    console.error('Encryption error:', error.message);
  }
}
```

## 関連項目 {#see-also}

- [暗号化ガイド](../../guides/features/encryption.md)
- [エラーの型](../core/errors.md)
- [高度な暗号化のサンプル](../../examples/advanced/encryption.md)
