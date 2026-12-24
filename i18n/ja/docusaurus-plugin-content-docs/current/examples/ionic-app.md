---
title: "Ionic と Capacitor のサンプル"
topics: [ionic, capacitor, angular]
description: "Ionic のプラットフォームの準備ができたら Strata Storage のインスタンスを用意する：defineStorage() のウェブアダプターと、registerCapacitorAdapters() のネイティブアダプター。"
---

# Ionic アプリのサンプル

Ionic のプラットフォームの準備ができてから、ストレージのインスタンスを 1 つ用意します。`defineStorage()` がウェブのアダプターを登録し、アプリが Capacitor で動いているときは `registerCapacitorAdapters()` がネイティブのアダプターを加えます。

```typescript
import { Injectable } from '@angular/core';
import { Platform } from '@ionic/angular';
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

@Injectable({ providedIn: 'root' })
export class StorageService {
  private readonly storage = defineStorage({
    namespace: 'ionic-app',
    defaultStorages: Capacitor.isNativePlatform()
      ? ['sqlite', 'preferences', 'memory']
      : ['indexedDB', 'localStorage', 'memory'],
  });
  private readonly ready: Promise<void>;

  constructor(platform: Platform) {
    this.ready = platform.ready().then(() => registerCapacitorAdapters(this.storage));
  }

  async set<T>(key: string, value: T): Promise<void> {
    await this.ready;
    await this.storage.set(key, value);
  }

  async get<T>(key: string): Promise<T | null> {
    await this.ready;
    return this.storage.get<T>(key);
  }
}
```

画面では `await storageService.set('draft', draft)` で保存し、`await storageService.get<Draft>('draft')` で読み取れます。ウェブの経路はブラウザーで、ネイティブの経路は iOS または Android のビルドで試してください。[Capacitor ガイド](../guides/platforms/capacitor.md)と[実機での検証のガイド](../guides/platforms/device-verification.md)も参照してください。
