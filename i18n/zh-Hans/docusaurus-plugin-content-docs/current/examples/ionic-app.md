---
title: "Ionic Capacitor 示例"
topics: [ionic, capacitor, angular]
description: "在 Ionic 平台就绪时准备好 Strata Storage 实例：网页适配器来自 defineStorage()，原生适配器来自 registerCapacitorAdapters()。"
---

# Ionic 应用示例

在 Ionic 平台就绪之后准备一个存储实例。`defineStorage()` 注册网页适配器；当应用通过 Capacitor 运行时，`registerCapacitorAdapters()` 会加上原生适配器。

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

界面可以调用 `await storageService.set('draft', draft)`，再用 `await storageService.get<Draft>('draft')` 读取。请在浏览器中测试网页路径，在 iOS 或 Android 构建中测试原生路径。见 [Capacitor 指南](../guides/platforms/capacitor.md)和[真机验证指南](../guides/platforms/device-verification.md)。
