---
title: "Ionic Capacitor का उदाहरण"
topics: [ionic, capacitor, angular]
description: "Ionic प्लैटफ़ॉर्म तैयार होने पर Strata Storage इंस्टेंस तैयार करें: वेब अडैप्टर defineStorage() से और नेटिव अडैप्टर registerCapacitorAdapters() से।"
---

# Ionic ऐप का उदाहरण

Ionic प्लैटफ़ॉर्म तैयार होने के बाद एक स्टोरेज इंस्टेंस तैयार करें। `defineStorage()` वेब अडैप्टर रजिस्टर करता है, और ऐप Capacitor से चले तो `registerCapacitorAdapters()` नेटिव अडैप्टर जोड़ता है।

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

कोई भी स्क्रीन `await storageService.set('draft', draft)` कॉल कर सकती है और `await storageService.get<Draft>('draft')` से पढ़ सकती है। वेब वाला रास्ता ब्राउज़र में और नेटिव वाला iOS या Android बिल्ड में जाँचें। [Capacitor गाइड](../guides/platforms/capacitor.md) और [डिवाइस पर जाँच की गाइड](../guides/platforms/device-verification.md) देखें।
