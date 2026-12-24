---
description: "Strata Storage で小さなアプリ設定をネイティブの設定領域に保存：iOS では UserDefaults、Android では SharedPreferences。セットアップ、設定、端末での確認。"
---

# Preferences アダプター

Capacitor を通して、小さなアプリ設定を iOS と Android のネイティブの設定領域に保存します。

## セットアップ {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({ namespace: 'myapp' });
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
const theme = await storage.get<string>('theme', { storage: 'preferences' });
```

ネイティブの Capacitor アプリでは、最初のネイティブストレージ操作の前に `registerCapacitorAdapters` を呼び出してください。ブラウザーでは、この登録用の関数はネイティブアダプターを登録せずに戻ります。

## 設定 {#configuration}

`StrataConfig.adapters.preferences` は真偽値を受け取ります。App Group、キーの接頭辞、iCloud 同期のオプションはありません。キーのまとまりを論理的に分けるには、インスタンスの `namespace` を使ってください。

```typescript
const storage = defineStorage({
  namespace: 'settings',
  defaultStorages: ['preferences', 'memory'],
  adapters: { preferences: true },
});
await registerCapacitorAdapters(storage);
```

大きめのレコードには、[SQLite アダプター](./sqlite.md)か [Filesystem アダプター](./filesystem.md)を使います。機密の値には [Secure アダプター](./secure.md)を使ってください。

## 検証 {#verification}

ネイティブの読み取り、書き込み、永続性、利用可否は、引き続き iOS と Android の端末での確認が必要です。[実機での検証ガイド](../../../guides/platforms/device-verification.md)をご覧ください。
