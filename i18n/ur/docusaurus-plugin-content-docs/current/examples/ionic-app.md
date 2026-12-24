---
title: "Ionic Capacitor کی مثال"
topics: [ionic, capacitor, angular]
description: "Ionic پلیٹ فارم تیار ہونے پر Strata Storage انسٹنس تیار کریں: ویب اڈاپٹرز defineStorage()‎ سے اور نیٹو اڈاپٹرز registerCapacitorAdapters()‎ سے۔"
---

# Ionic ایپ کی مثال

Ionic پلیٹ فارم تیار ہو جانے کے بعد ایک اسٹوریج انسٹنس تیار کریں۔ `defineStorage()` ویب اڈاپٹرز رجسٹر کرتا ہے، اور ایپ Capacitor کے ذریعے چل رہی ہو تو `registerCapacitorAdapters()` نیٹو اڈاپٹرز شامل کرتا ہے۔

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

اسکرین `await storageService.set('draft', draft)` کال کر سکتی ہے اور اسے `await storageService.get<Draft>('draft')` سے پڑھ سکتی ہے۔ ویب کا راستہ براؤزر میں اور نیٹو راستہ iOS یا Android بلڈ میں جانچیں۔ [Capacitor گائیڈ](../guides/platforms/capacitor.md) اور [ڈیوائس پر جانچ کی گائیڈ](../guides/platforms/device-verification.md) دیکھیں۔
