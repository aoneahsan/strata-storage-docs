---
title: "Migrar de @ionic/storage"
sidebar_label: "De @ionic/storage"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Passe de @ionic/storage para o Strata Storage: chamadas uma a uma, exceto create(), a cópia das chaves e como ficam o armazenamento nativo e a criptografia."
---

# Migrar de @ionic/storage

`@ionic/storage` fica sobre o localForage e tem a mesma forma de chave e valor, então as chamadas correspondem uma a uma. Se você usa o Ionic com o módulo Angular dele e pretende usar o Ionic Secure Storage, ficar é razoável. O Strata faz mais sentido se você prefere ter criptografia e armazenamentos nativos em um só pacote, sem drivers para adicionar.

## Uma a uma, exceto `create()` {#one-to-one-apart-from-create}

| @ionic/storage | Strata Storage |
|---|---|
| `await store.create()` | Não é necessário: a instância se inicia no primeiro uso |
| `store.set(key, value)` | `storage.set(key, value)` |
| `store.get(key)` | `storage.get(key)` |
| `store.remove(key)` | `storage.remove(key)` |
| `store.keys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.forEach(fn)` | `keys()` e `get()` em um laço |
| `store.length()` | `(await storage.keys()).length` |
| `defineDriver(CordovaSQLiteDriver)` | `registerCapacitorAdapters(storage)` |

## Copiar as chaves existentes {#copy-the-existing-keys}

```ts
import { Storage } from '@ionic/storage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromIonicStorage(): Promise<void> {
  if (await storage.get<boolean>('moved:ionic-storage')) return;
  const old = new Storage();
  await old.create();
  for (const key of await old.keys()) {
    await storage.set(key, await old.get(key));
  }
  await storage.set('moved:ionic-storage', true);
}
```

Se você configurou `name`, `storeName` ou `driverOrder` próprios, passe as mesmas opções a `new Storage()`; senão, vai abrir um armazenamento vazio e não copiar nada. Rode isto dentro do app, no dispositivo, porque é lá que os dados antigos estão.

## Armazenamentos nativos e criptografia {#native-stores-and-encryption}

Em uma versão nativa, registre os adaptadores e escolha `sqlite`, `preferences` ou `secure` em cada chamada ([configuração do Capacitor](../migration.md#capacitor-setup)). A criptografia faz parte do pacote e vem desligada por padrão: `{ encrypt: true }` em um `set()`, com uma senha na configuração `encryption` da instância ([guia de criptografia](../guides/features/encryption.md)). O formato é diferente do Ionic Secure Storage; o que foi criptografado lá precisa ser lido antes por aquele produto.

## Lido no README de @ionic/storage {#read-from-ionicstorages-readme}

Como lido em 24 de dez. de 2026. O README e a página no npm tratam do localStorage, do IndexedDB, da API com drivers e da dependência do localforage. Não falam de sessionStorage, cookies, URL, Keychain, armazenamento seguro do Android nem preferências nativas; por isso essas linhas ficaram de fora. [Confira você mesmo o @ionic/storage](https://github.com/ionic-team/ionic-storage) ou compare os dois na [página lado a lado](https://stratastorage.aoneahsan.com/compare/ionic-storage).

| Armazenamento ou capacidade | @ionic/storage | Strata Storage |
|---|---|---|
| localStorage | Sim ([fonte](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 de dez. de 2026) | Sim |
| IndexedDB | Sim ([fonte](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 de dez. de 2026) | Sim |
| Armazenamentos web e nativos em uma só API | Em parte. Uma só API com uma ordem de drivers; o SQLite nativo exige um driver Cordova instalado à parte ou o Ionic Secure Storage ([fonte](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 de dez. de 2026) | Sim |
| Sem dependências de execução | Não. Depende de localforage ([fonte](https://registry.npmjs.org/@ionic/storage/latest), 24 de dez. de 2026) | Sim |

| Dado do pacote | @ionic/storage | Strata Storage |
|---|---|---|
| Licença | MIT ([fonte](https://registry.npmjs.org/@ionic/storage/latest)) | MIT ([fonte](https://registry.npmjs.org/strata-storage/latest)) |
| Versão no npm | 4.0.0 | 5.0.0 |
| Tamanho do bundle | 10.394 bytes com gzip, 31.983 minificado, versão 4.0.0, 24 de dez. de 2026 | 23.101 bytes com gzip, 83.615 minificado, versão 5.0.0, 24 de dez. de 2026 |
| Downloads por semana | 149.004, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/@ionic/storage)) | 220, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nós mesmos medimos os dois tamanhos em 24 de dez. de 2026: esbuild 0.28.2, a entrada principal inteira, minificada, sem as dependências peer, e depois gzip.
