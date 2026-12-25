---
title: "Guia da plataforma Capacitor"
topics: [capacitor, ios, android]
description: "Use o Strata Storage em um app Capacitor: registre os adaptadores nativos preferences, sqlite, secure e filesystem de strata-storage/capacitor e teste-os."
---

# Guia da plataforma Capacitor

O Strata Storage traz os adaptadores web no ponto de entrada principal. Os adaptadores nativos `preferences`, `sqlite`, `secure` e `filesystem` são opcionais, por `strata-storage/capacitor`.

O Strata Storage 5.x é feito para o Capacitor 9. O plugin nativo exige a API 26 ou mais recente no Android e o iOS 16 ou mais recente.

## Instalação {#installation}

```bash
yarn add strata-storage @capacitor/core
yarn cap sync
```

Compile e sincronize os projetos nativos do app depois de instalar o pacote. O plugin nativo só roda dentro de um app Capacitor iOS ou Android.

## Configuração básica {#basic-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: Capacitor.isNativePlatform()
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` registra os adaptadores web. `registerCapacitorAdapters()` adiciona os nativos e atualiza a instância em uma plataforma nativa; em um navegador, retorna sem registrá-los. Chame-a antes da primeira operação nativa. Use uma só instância preparada no app, em vez de criar uma por tela.

## Detecção da plataforma {#platform-detection}

```typescript
import { Capacitor } from '@capacitor/core';

const platform = Capacitor.getPlatform(); // 'web', 'ios' or 'android'
const native = Capacitor.isNativePlatform();
```

Escolha um adaptador explicitamente quando um valor tiver uma exigência específica de armazenamento:

```typescript
await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('session_token', token, { storage: 'secure', ttl: 3_600_000 });
```

A opção `storage` escolhe um adaptador registrado. Ela não torna `preferences` disponível no navegador. Mantenha alternativas web na lista `defaultStorages` para o código compartilhado e teste em um dispositivo cada caminho nativo explícito.

## Configuração dos adaptadores nativos {#native-adapter-configuration}

`StrataConfig.adapters.preferences` e `.secure` aceitam booleanos. O `StorageOptions` do nível superior não expõe pedidos biométricos, diretórios por chamada nem nomes de arquivos de preferências do Android. Para bancos SQLite separados, crie instâncias distintas de `SqliteAdapter`, registre cada uma na própria instância `Strata` e depois chame `refreshAdapters()`; veja a [referência do adaptador SQLite](../../api/adapters/capacitor/sqlite.md).

## Testes {#testing}

Use o [guia de verificação em dispositivo](./device-verification.md) no iOS e no Android. Um teste no navegador exercita os adaptadores web e a alternativa do plugin, não a persistência nativa. Depois de mudar código nativo, sincronize e recompile o app antes de testar.

## Veja também {#see-also}

- [Guia do Android](./android.md)
- [Guia do iOS](./ios.md)
- [Guia da web](./web.md)
- [Exemplos com vários armazenamentos](../../examples/multi-storage.md)
