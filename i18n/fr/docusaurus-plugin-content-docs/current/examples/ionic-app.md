---
title: "Exemple Ionic Capacitor"
topics: [ionic, capacitor, angular]
description: "Préparez une instance Strata Storage quand la plateforme Ionic est prête : adaptateurs web de defineStorage() et natifs de registerCapacitorAdapters()."
---

# Exemple d’application Ionic

Préparez une seule instance de stockage quand la plateforme Ionic est prête. `defineStorage()` enregistre les adaptateurs web, et `registerCapacitorAdapters()` ajoute les adaptateurs natifs quand l’application tourne avec Capacitor.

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

Un écran peut appeler `await storageService.set('draft', draft)` et lire avec `await storageService.get<Draft>('draft')`. Testez la voie web dans un navigateur et la voie native dans une version iOS ou Android. Voir le [guide Capacitor](../guides/platforms/capacitor.md) et le [guide de vérification sur appareil](../guides/platforms/device-verification.md).
