---
title: "مثال Ionic مع Capacitor"
topics: [ionic, capacitor, angular]
description: "تجهيز مثيل Strata Storage عندما تصبح منصة Ionic جاهزة: محوّلات الويب من defineStorage()‎ والمحوّلات الأصلية من registerCapacitorAdapters()."
---

# مثال تطبيق Ionic

يُجهَّز مثيل تخزين واحد بعد أن تصبح منصة Ionic جاهزة. تسجل `defineStorage()` محوّلات الويب، وتضيف `registerCapacitorAdapters()` المحوّلات الأصلية عندما يعمل التطبيق عبر Capacitor.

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

تستطيع أي شاشة استدعاء `await storageService.set('draft', draft)` والقراءة بـ `await storageService.get<Draft>('draft')`. ينبغي اختبار مسار الويب في متصفح والمسار الأصلي في نسخة iOS أو Android. التفاصيل في [دليل Capacitor](../guides/platforms/capacitor.md) و[دليل التحقق على الجهاز](../guides/platforms/device-verification.md).
