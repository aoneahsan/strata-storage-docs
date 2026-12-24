---
title: "Exemplo com Ionic e Capacitor"
topics: [ionic, capacitor, angular]
description: "Prepare uma instância do Strata Storage quando a plataforma Ionic estiver pronta: adaptadores web de defineStorage() e os nativos do Capacitor."
---

# Exemplo de app Ionic

Prepare uma só instância de armazenamento depois que a plataforma Ionic estiver pronta. `defineStorage()` registra os adaptadores web, e `registerCapacitorAdapters()` adiciona os nativos quando o app roda pelo Capacitor.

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

Uma tela pode chamar `await storageService.set('draft', draft)` e ler com `await storageService.get<Draft>('draft')`. Teste o caminho web em um navegador e o nativo em uma versão iOS ou Android. Veja o [guia do Capacitor](../guides/platforms/capacitor.md) e o [guia de verificação em dispositivo](../guides/platforms/device-verification.md).
