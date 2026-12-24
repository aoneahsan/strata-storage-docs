---
title: "Guia de migração do Strata Storage"
sidebar_position: 9
topics: [migration, capacitor, web]
description: "Atualize para a configuração atual do Strata Storage: defineStorage() na web, registro opcional dos adaptadores Capacitor, chaves existentes e como conferir."
---

# Guia de migração do Strata Storage

O pacote principal exporta a classe `Strata`, mas `new Strata()` começa **sem adaptadores registrados**. Use `defineStorage()` para o conjunto web padrão ou registre os adaptadores explicitamente antes de chamar os métodos de armazenamento. Os adaptadores nativos ficam no ponto de entrada `strata-storage/capacitor`.

## Da 4.x para a 5.0 {#from-4x-to-50}

**A 4.x está encerrada e não recebe mais versões.** Use a 5.x.

**Uma leitura que falha lança um erro.** `get()` nos quatro armazenamentos nativos, em `localStorage`, `sessionStorage` e na Cache API respondia `null` tanto quando não havia nada armazenado quanto quando a leitura falhava. Agora uma falha é rejeitada com o novo `StorageReadError` (`code: 'STORAGE_READ_FAILED'`); `null` significa que não há nada armazenado. Se você trata `null` como "desconectado", não desconecta mais as pessoas por causa de um armazenamento de chaves bloqueado.

```typescript
import { StorageReadError } from 'strata-storage';

try {
  const session = await storage.get('session', { storage: 'secure' });
  if (session === null) showSignIn();
} catch (error) {
  if (error instanceof StorageReadError) retryLater();
  else throw error;
}
```

**`secure` nunca recorre a um armazenamento sem criptografia.** Com `defaultStorages: ['secure', 'localStorage']` e nenhum adaptador nativo registrado, a 4.x gravava o valor em `localStorage`. A 5.0 lança um erro. Defina `allowInsecureFallback: 'web'` para permitir isso só nos navegadores, ou `true` para permitir em todo lugar. Qualquer outro armazenamento da lista que ninguém registrou continua sendo ignorado, com um aviso no console.

```typescript
const storage = defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
await registerCapacitorAdapters(storage);
```

**O `storage` pronto passou para `strata-storage/default`,** com `ensureInitialized` e a exportação padrão. Importar `strata-storage` não cria mais uma instância. Usar uma pequena exportação dele agora custa 0,3 kB com gzip, contra 20,4 kB antes. Um app que chama `defineStorage()` ainda carrega os adaptadores web e cresce 0,9 kB.

```diff
- import { storage } from 'strata-storage';
+ import { storage } from 'strata-storage/default';
```

**`strata-storage/capacitor` importa `@capacitor/core` por conta própria.** Antes, procurava o plugin em `window.Capacitor`, o que só funciona depois que o app carrega `@capacitor/core`. Antes disso, todo armazenamento nativo se declarava indisponível, de vez.

**A versão de navegador do plugin não oferece mais `secure`.** Ela guardava esses valores no IndexedDB, em texto puro.

**A criptografia no Android usa chaves mantidas no Android Keystore** (AES-256-GCM para as entradas, HMAC-SHA256 para os nomes) no lugar do `EncryptedSharedPreferences` do Jetpack, que está obsoleto. Os valores gravados pela 4.x passam para o novo arquivo na primeira vez que cada um é lido; a cópia antiga só some depois que a nova está em disco. O aviso de obsolescência do Gradle desapareceu. Se o seu próprio código nativo abre o arquivo antigo diretamente, leia esses valores pelo Strata.

## Configuração web {#web-setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

A fábrica registra os adaptadores web e se inicializa sob demanda na primeira operação. Chamar `initialize()` você mesmo é opcional. Uma configuração manual com `new Strata()` deve chamar `registerWebAdapters(storage)` ou `storage.registerAdapter(...)` antes do uso.

## Configuração do Capacitor {#capacitor-setup}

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
```

`registerCapacitorAdapters()` registra Preferences, SQLite, Secure e Filesystem em uma plataforma Capacitor nativa e depois atualiza a instância. Em um navegador, não faz nenhum registro nativo. Importe-a do subcaminho do Capacitor, não da raiz do pacote.

## Chaves existentes {#existing-keys}

Os adaptadores web `localStorage` e `sessionStorage` agora gravam com o prefixo físico `strata:`. A biblioteca consegue adotar, na leitura, os próprios envelopes antigos sem prefixo. Se um script externo lê uma chave física diretamente antes de o Strata carregar, configure `keyPrefix: false` e teste esse leitor antes de atualizar; a [configuração](./configuration.md#key-ownership) explica como a biblioteca reconhece as próprias chaves.

## Conferir a migração {#verify-the-migration}

1. Compile com as exportações atuais do pacote e confira o registro de adaptadores em cada instância `new Strata()` própria.
2. Leia uma chave conhecida de antes da atualização, grave um valor novo, recarregue e leia de volta.
3. No iOS e no Android, sincronize o projeto nativo e siga o [guia de verificação em dispositivo](./guides/platforms/device-verification.md). Testes no navegador não provam a persistência nativa.
