---
title: "De @aparajita/capacitor-secure-storage"
sidebar_label: "De @aparajita/capacitor-secure-storage"
description: "Troque as chamadas de SecureStorage pelo adaptador secure do Strata Storage, copie os valores JSON e saiba quando a sincronização do iCloud pede para ficar."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Migrar de @aparajita/capacitor-secure-storage

Fique onde está se você usa a sincronização do iCloud Keychain ou o acesso ao keychain por item. O adaptador `secure` do Strata não oferece nenhum dos dois, e copiar os dados não os traria. Sem essas necessidades, a mudança faz sentido quando o armazenamento seguro é um entre vários em que o seu app grava.

## Chamadas seguras, com o armazenamento indicado {#secure-calls-with-the-store-named}

| @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|
| `SecureStorage.set(key, data)` | `storage.set(key, data, { storage: 'secure' })` |
| `SecureStorage.get(key)` | `storage.get(key, { storage: 'secure' })` |
| `SecureStorage.remove(key)` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStorage.keys()` | `storage.keys(undefined, { storage: 'secure' })` |
| `SecureStorage.clear()` | `storage.clear({ storage: 'secure' })` |
| `SecureStorage.setKeyPrefix(prefix)` | `{ namespace }` em cada chamada |

Os dois aceitam dados no estilo JSON, então os valores não precisam mudar de formato.

## Copiar no dispositivo {#copy-on-the-device}

```ts
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:aparajita', { storage: 'secure' })) return;
  for (const key of await SecureStorage.keys()) {
    const value = await SecureStorage.get(key);
    if (value !== null) await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:aparajita', true, { storage: 'secure' });
}
```

Se você definiu um prefixo de chave ou a opção de sincronização no plugin antigo, defina os mesmos antes de rodar isto: `keys()` só lista o prefixo atual.

## Na web {#on-the-web}

O README do plugin diz para não usá-lo na web em produção. No Strata, o adaptador `secure` também é só nativo. Para uma versão web, escolha um armazenamento do navegador e ative a [criptografia](../guides/features/encryption.md). A criptografia precisa de uma senha vinda de algum lugar, e uma senha embutida no bundle não protege nada; essa decisão de projeto é sua.

Confira os valores movidos em [cada dispositivo](../guides/platforms/device-verification.md) antes de apagar as entradas antigas em uma versão posterior.

## O que dizem o README e a página do npm {#what-the-readme-and-npm-entry-say}

Conferido em 24 de dez. de 2026 no README do plugin e na página dele no npm. Onde uma linha diz "Não informado nas páginas que consultamos", essas páginas não falam do assunto, nem a favor nem contra. [Confira você mesmo o @aparajita/capacitor-secure-storage](https://github.com/aparajita/capacitor-secure-storage) ou veja a [página lado a lado](https://stratastorage.aoneahsan.com/compare/aparajita-capacitor-secure-storage).

| Armazenamento ou capacidade | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| localStorage | Em parte. Na web, os dados ficam sem criptografia no localStorage, só para depuração; o README diz para não usar na web em produção ([fonte](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 de dez. de 2026) | Sim |
| IndexedDB | Não informado nas páginas que consultamos | Sim |
| sessionStorage | Não informado nas páginas que consultamos | Sim |
| Cookies | Não informado nas páginas que consultamos | Sim |
| Parâmetros da URL como armazenamento | Não informado nas páginas que consultamos | Sim |
| Keychain do iOS | Sim ([fonte](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 de dez. de 2026) | Sim |
| Armazenamento seguro do Android (com Keystore) | Sim ([fonte](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 de dez. de 2026) | Sim |
| Preferências nativas (UserDefaults / SharedPreferences) | Não informado nas páginas que consultamos | Sim |
| Armazenamentos web e nativos em uma só API | Em parte. Uma só API, apenas para o armazenamento seguro ([fonte](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md), 24 de dez. de 2026) | Sim |
| Sem dependências de execução | Sim. @capacitor/core é uma dependência peer desde a 9.0.0 ([fonte](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest), 24 de dez. de 2026) | Sim |

| Dado do pacote | @aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| Licença | MIT ([fonte](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest)) | MIT ([fonte](https://registry.npmjs.org/strata-storage/latest)) |
| Versão no npm | 9.0.0 | 5.0.0 |
| Tamanho do bundle | 1.684 bytes com gzip, 5.023 minificado, versão 9.0.0, 24 de dez. de 2026. Só o lado JavaScript; o código nativo não entra na conta | 23.101 bytes com gzip, 83.615 minificado, versão 5.0.0, 24 de dez. de 2026 |
| Downloads por semana | 677.217, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/@aparajita/capacitor-secure-storage)) | 220, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nós mesmos medimos os dois tamanhos em 24 de dez. de 2026: esbuild 0.28.2, a entrada principal inteira, minificada, sem as dependências peer, e depois gzip.
