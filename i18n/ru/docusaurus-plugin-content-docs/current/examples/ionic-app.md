---
title: "Пример для Ionic Capacitor"
topics: [ionic, capacitor, angular]
description: "Подготовьте экземпляр Strata Storage, когда платформа Ionic готова: веб-адаптеры из defineStorage() и нативные из registerCapacitorAdapters()."
---

# Пример приложения Ionic

Подготовьте один экземпляр хранилища после готовности платформы Ionic. `defineStorage()` регистрирует веб-адаптеры, а `registerCapacitorAdapters()` добавляет нативные, когда приложение работает через Capacitor.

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

Экран может вызвать `await storageService.set('draft', draft)` и прочитать черновик через `await storageService.get<Draft>('draft')`. Веб-путь проверьте в браузере, нативный — в сборке для iOS или Android. См. [руководство по Capacitor](../guides/platforms/capacitor.md) и [руководство по проверке на устройстве](../guides/platforms/device-verification.md).
