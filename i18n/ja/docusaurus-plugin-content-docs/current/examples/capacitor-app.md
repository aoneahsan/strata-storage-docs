---
description: "Capacitor アプリでの Strata Storage のインスタンス：ネイティブのアダプターを登録し、プラットフォームごとに保存先を選び、アプリの状態を保存して、iOS や Android の実機で試す。"
---

# Capacitor アプリのサンプル

Capacitor アプリでは、ネイティブのアダプターを登録すれば、ウェブ、iOS、Android で同じ `set()` と `get()` を使えます。ブラウザーのビルドで試せるのはウェブのアダプターです。ネイティブの保存は端末でのテストが必要です。

## Capacitor の基本の準備 {#basic-capacitor-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

このインスタンスはアプリの起動処理で一度だけ作り、各画面で共有してください。最初のネイティブの操作より前に `registerCapacitorAdapters()` を呼びます。

## プラットフォームごとの保存先 {#platform-specific-storage}

```typescript
if (native) {
  await storage.set('theme', 'dark', { storage: 'preferences' });
  await storage.set('offline-draft', draft, { storage: 'sqlite' });
  await storage.set('device-credential', credential, { storage: 'secure' });
} else {
  await storage.set('theme', 'dark', { storage: 'localStorage' });
  await storage.set('offline-draft', draft, { storage: 'indexedDB' });
}
```

ネイティブの保存先を名前で指定しても、通常のブラウザーでは使えません。共通のコードにはブラウザー用のフォールバックを選び、ネイティブの保存先が使えることと、書き込みと読み戻しの動作を、iOS と Android の両方の端末で確かめてください。

## 生体認証 {#biometric-authentication}

Strata の `secure` アダプターに、生体認証の画面や `biometricOnly` オプションはありません。アプリに生体認証が必要なら、別の認証の仕組みを選んで検証してください。その認証を通したからといって、Strata で書き込んだ値が、後の読み取りでも生体認証で守られるとは限りません。

## アプリの状態の保存 {#app-state-persistence}

```typescript
import { App } from '@capacitor/app';

const listener = await App.addListener('appStateChange', async ({ isActive }) => {
  if (!isActive) {
    await storage.set('lastPauseAt', Date.now(), {
      storage: native ? 'preferences' : 'localStorage',
    });
  }
});

// Remove the listener when the app shell is disposed.
await listener.remove();
```

再起動後もデータが残るか、各アダプターが動くかは、[実機での検証のガイド](../guides/platforms/device-verification.md)に沿って試してください。データを確実に残したいときは、書き込みを await で待ってください。アプリの状態のイベントは、その代わりになりません。

## 関連項目 {#see-also}

- [Capacitor プラットフォームのガイド](../guides/platforms/capacitor.md)
- [ネイティブのアダプターのリファレンス](../api/adapters/README.md)
