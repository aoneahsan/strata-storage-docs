---
title: "Migrar do unstorage para o Strata Storage"
sidebar_label: "Do unstorage"
description: "Troque getItem e setItem do unstorage pelo Strata Storage no código do cliente, passe dos drivers aos adaptadores e veja quando os drivers pedem para ficar."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Migrar do unstorage

Fique com o unstorage se o mesmo código roda em servidores ou ambientes edge, ou se você monta Redis, S3 ou Cloudflare KV. O Strata não tem drivers de servidor nem tenta ter. O Strata é para armazenamento que vive inteiro no dispositivo, quando você quer o Keychain, a criptografia do Android Keystore, SQLite, cookies ou a URL.

## Quase os mesmos nomes {#mostly-the-same-names}

| unstorage | Strata Storage |
|---|---|
| `store.setItem(key, value)` | `storage.set(key, value)` |
| `store.getItem(key)` | `storage.get(key)` |
| `store.hasItem(key)` | `storage.has(key)` |
| `store.removeItem(key)` | `storage.remove(key)` |
| `store.getKeys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.watch(callback)` | `storage.subscribe(callback)` |
| `driver: localStorageDriver()` | `{ storage: 'localStorage' }` |
| `driver: indexedDbDriver()` | `{ storage: 'indexedDB' }` |
| `store.mount('prefs', driver)` | `{ storage: 'preferences' }` nas chamadas que precisam |

Em vez de montar um driver em um caminho, você indica o adaptador na chamada ou define a ordem uma vez com `defaultStorages`.

## Copiar entre drivers {#copying-across-drivers}

```ts
import { createStorage } from 'unstorage';
import localStorageDriver from 'unstorage/drivers/localstorage';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export async function moveFromUnstorage(): Promise<void> {
  if (await storage.get<boolean>('moved:unstorage')) return;
  const old = createStorage({ driver: localStorageDriver({}) });
  for (const key of await old.getKeys()) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) await storage.set(key, await old.getItem(key));
  }
  await storage.set('moved:unstorage', true);
}
```

A verificação do prefixo impede que a cópia pegue as entradas do próprio Strata quando as duas bibliotecas compartilham o `localStorage`. O unstorage normaliza os separadores para `:`, então uma chave gravada como `a/b` chega como `a:b`. Atualize todo código que monte essas chaves à mão.

Defina um `base` no driver antigo se você usava um, ou vai listar chaves fora da sua área. Leia de volta chaves reais antes de removê-las.

## Os drivers do unstorage, como documentados {#unstorages-drivers-as-documented}

Lemos a lista de drivers, o guia e a página do npm em 24 de dez. de 2026. Quatro linhas não são cobertas por essas páginas e dizem isso; é uma lacuna no que está escrito, não um veredito. [Confira você mesmo o unstorage](https://unstorage.unjs.io) ou veja os dois na [página lado a lado](https://stratastorage.aoneahsan.com/compare/unstorage).

| Armazenamento ou capacidade | unstorage | Strata Storage |
|---|---|---|
| localStorage | Sim ([fonte](https://unstorage.unjs.io/drivers), 24 de dez. de 2026) | Sim |
| IndexedDB | Sim. Por meio do idb-keyval ([fonte](https://unstorage.unjs.io/drivers), 24 de dez. de 2026) | Sim |
| sessionStorage | Sim ([fonte](https://unstorage.unjs.io/drivers), 24 de dez. de 2026) | Sim |
| Cookies | Não informado nas páginas que consultamos | Sim |
| Parâmetros da URL como armazenamento | Não informado nas páginas que consultamos | Sim |
| Keychain do iOS | Não informado nas páginas que consultamos | Sim |
| Armazenamento seguro do Android (com Keystore) | Não informado nas páginas que consultamos | Sim |
| Preferências nativas (UserDefaults / SharedPreferences) | Sim. Exige instalar @capacitor/preferences à parte ([fonte](https://unstorage.unjs.io/drivers/capacitor-preferences), 24 de dez. de 2026) | Sim |
| Armazenamentos web e nativos em uma só API | Sim. Os drivers são montados em uma instância; o driver nativo cobre só as preferências ([fonte](https://unstorage.unjs.io/guide), 24 de dez. de 2026) | Sim |
| Sem dependências de execução | Sim. Sem campo dependencies; o pacote de cada driver é instalado por você ([fonte](https://registry.npmjs.org/unstorage/latest), 24 de dez. de 2026) | Sim |

| Dado do pacote | unstorage | Strata Storage |
|---|---|---|
| Licença | MIT ([fonte](https://registry.npmjs.org/unstorage/latest)) | MIT ([fonte](https://registry.npmjs.org/strata-storage/latest)) |
| Versão no npm | 2.0.0-beta.0. A tag latest do registro apontava para 2.0.0-beta.0 em 24 de dez. de 2026 | 5.0.1 |
| Tamanho do bundle | 5.594 bytes com gzip, 18.101 minificado, versão 2.0.0-beta.0, 24 de dez. de 2026 | 23.285 bytes com gzip, 83.954 minificado, versão 5.0.1, 25 de dez. de 2026 |
| Downloads por semana | 30.061.634, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/unstorage)) | 220, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nós mesmos medimos os dois tamanhos em 24 de dez. de 2026: esbuild 0.28.2, a entrada principal inteira, minificada, sem as dependências peer, e depois gzip.
