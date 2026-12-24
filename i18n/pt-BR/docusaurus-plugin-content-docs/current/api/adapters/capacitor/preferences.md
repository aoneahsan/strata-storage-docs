---
description: "Guarde ajustes pequenos do app nas preferências nativas com o Strata Storage: UserDefaults no iOS, SharedPreferences no Android. Configuração e verificação."
---

# Adaptador Preferences

Armazene ajustes pequenos do app nas preferências nativas do iOS e do Android, pelo Capacitor.

## Configuração inicial {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({ namespace: 'myapp' });
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
const theme = await storage.get<string>('theme', { storage: 'preferences' });
```

Chame `registerCapacitorAdapters` em um app Capacitor nativo antes da primeira operação nativa. Em um navegador, a função termina sem registrar adaptadores nativos.

## Configuração {#configuration}

`StrataConfig.adapters.preferences` aceita um booleano. Não expõe App Group, prefixo de chave nem opção de sincronização com o iCloud. Use o `namespace` da instância para separar grupos lógicos de chaves.

```typescript
const storage = defineStorage({
  namespace: 'settings',
  defaultStorages: ['preferences', 'memory'],
  adapters: { preferences: true },
});
await registerCapacitorAdapters(storage);
```

Para registros maiores, use o [adaptador SQLite](./sqlite.md) ou o [adaptador Filesystem](./filesystem.md). Use o [adaptador Secure](./secure.md) para valores sensíveis.

## Verificação {#verification}

Leitura, gravação, persistência e disponibilidade nativas ainda exigem testes em dispositivos iOS e Android. Veja o [guia de verificação em dispositivo](../../../guides/platforms/device-verification.md).
