---
description: "Uma instância do Strata Storage para um app Capacitor: registre os adaptadores nativos, escolha o armazenamento por plataforma e teste em um celular real."
---

# Exemplos de app Capacitor

Um app Capacitor pode usar as mesmas chamadas `set()` e `get()` na web, no iOS e no Android depois de registrar os adaptadores nativos. Uma versão de navegador exercita os adaptadores web; a persistência nativa precisa de teste em dispositivo.

## Configuração básica do Capacitor {#basic-capacitor-setup}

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

Crie esta instância uma vez, na inicialização do app, e compartilhe-a com as telas. Chame `registerCapacitorAdapters()` antes da primeira operação nativa.

## Armazenamento por plataforma {#platform-specific-storage}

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

Um tipo de armazenamento nativo explícito não está disponível em um navegador comum. Escolha uma alternativa de navegador para o código compartilhado; confira a disponibilidade nativa e a gravação com leitura nos dois dispositivos.

## Autenticação biométrica {#biometric-authentication}

O adaptador `secure` do Strata não oferece um pedido biométrico nem uma opção `biometricOnly`. Se o app precisa de uma verificação biométrica, ele deve escolher e verificar um mecanismo de autenticação separado. Essa verificação não garante que um valor gravado pelo Strata continue protegido por biometria nas leituras seguintes.

## Persistência do estado do app {#app-state-persistence}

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

Use o [guia de verificação em dispositivo](../guides/platforms/device-verification.md) para testar a persistência após reiniciar e cada adaptador. Um evento de estado do app não substitui esperar uma gravação terminar quando os dados precisam ser duráveis.

## Veja também {#see-also}

- [Guia da plataforma Capacitor](../guides/platforms/capacitor.md)
- [Referência dos adaptadores nativos](../api/adapters/README.md)
