---
title: "Ejemplo de Ionic con Capacitor"
topics: [ionic, capacitor, angular]
description: "Prepara una instancia de Strata Storage cuando Ionic esté listo: los adaptadores web de defineStorage() y los nativos de registerCapacitorAdapters()."
---

# Ejemplo de una app Ionic

Prepara una sola instancia de almacenamiento cuando la plataforma Ionic esté lista. `defineStorage()` registra los adaptadores web y `registerCapacitorAdapters()` agrega los nativos cuando la app se ejecuta con Capacitor.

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

Una pantalla puede llamar a `await storageService.set('draft', draft)` y leerlo con `await storageService.get<Draft>('draft')`. Prueba la vía web en un navegador y la nativa en una versión de iOS o Android. Consulta la [guía de Capacitor](../guides/platforms/capacitor.md) y la [guía de verificación en dispositivos](../guides/platforms/device-verification.md).
