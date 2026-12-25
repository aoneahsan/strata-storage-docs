---
title: "De capacitor-secure-storage-plugin"
sidebar_label: "De capacitor-secure-storage-plugin"
description: "Troque as chamadas de SecureStoragePlugin pelo adaptador secure do Strata Storage e copie os segredos no dispositivo, conhecendo os limites do adaptador."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# Migrar de capacitor-secure-storage-plugin

Este plugin faz uma coisa só: segredos em texto no Keychain e em preferências protegidas pelo Keystore. Se é tudo o que o seu app armazena, fique com ele. Mude quando o armazenamento seguro está ao lado de outros e você quer a mesma forma de chamada para todos.

## Sem precisar abrir `{ value }` {#unwrapping--value-}

| capacitor-secure-storage-plugin | Strata Storage |
|---|---|
| `SecureStoragePlugin.set({ key, value })` | `storage.set(key, value, { storage: 'secure' })` |
| `SecureStoragePlugin.get({ key })` retorna `{ value }` | `storage.get(key, { storage: 'secure' })` retorna o valor |
| `SecureStoragePlugin.remove({ key })` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStoragePlugin.keys()` retorna `{ value }` | `storage.keys(undefined, { storage: 'secure' })` retorna o array |
| `SecureStoragePlugin.clear()` | `storage.clear({ storage: 'secure' })` |

Aqui, `get()` em uma chave ausente retorna `null`. Se o seu código captura uma rejeição do plugin para detectar uma chave ausente, mude essa verificação.

## Copiar no dispositivo {#copy-on-the-device}

```ts
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:secure-plugin', { storage: 'secure' })) return;
  const { value: keys } = await SecureStoragePlugin.keys();
  for (const key of keys) {
    const { value } = await SecureStoragePlugin.get({ key });
    await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:secure-plugin', true, { storage: 'secure' });
}
```

Não registre esses valores em log enquanto testa a cópia. Rode `npx cap sync` depois de instalar, ou o módulo nativo nunca chega aos seus projetos.

## Limites para ler antes {#limits-to-read-first}

O adaptador `secure` não expõe a acessibilidade do Keychain, uma exigência biométrica nem um pedido de autenticação ([adaptador secure](../api/adapters/capacitor/secure.md)). Ele também é só nativo. Um teste no navegador não o exercita; confira a leitura em [cada dispositivo](../guides/platforms/device-verification.md) e só depois remova as entradas do plugin com `SecureStoragePlugin.clear()`, em uma versão posterior.

## O plugin, segundo o README dele {#the-plugin-per-its-readme}

Do README e da página no npm, em 24 de dez. de 2026. Cinco linhas dizem "Não informado nas páginas que consultamos": as páginas do plugin não tocam no assunto, o que não diz nada sobre ele ser capaz ou não. [Confira você mesmo o capacitor-secure-storage-plugin](https://github.com/martinkasa/capacitor-secure-storage-plugin) ou abra a [página lado a lado](https://stratastorage.aoneahsan.com/compare/capacitor-secure-storage-plugin).

| Armazenamento ou capacidade | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| localStorage | Em parte. Na web, os valores vão para o localStorage codificados em base64; o README diz que o navegador não tem armazenamento seguro ([fonte](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 de dez. de 2026) | Sim |
| IndexedDB | Não informado nas páginas que consultamos | Sim |
| sessionStorage | Não informado nas páginas que consultamos | Sim |
| Cookies | Não informado nas páginas que consultamos | Sim |
| Parâmetros da URL como armazenamento | Não informado nas páginas que consultamos | Sim |
| Keychain do iOS | Sim ([fonte](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 de dez. de 2026) | Sim |
| Armazenamento seguro do Android (com Keystore) | Sim ([fonte](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 de dez. de 2026) | Sim |
| Preferências nativas (UserDefaults / SharedPreferences) | Não informado nas páginas que consultamos | Sim |
| Armazenamentos web e nativos em uma só API | Em parte. Uma só API, apenas para o armazenamento seguro, valores de texto ([fonte](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md), 24 de dez. de 2026) | Sim |
| Sem dependências de execução | Sim. @capacitor/core é uma dependência peer ([fonte](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest), 24 de dez. de 2026) | Sim |

| Dado do pacote | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| Licença | MIT ([fonte](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest)) | MIT ([fonte](https://registry.npmjs.org/strata-storage/latest)) |
| Versão no npm | 0.15.0 | 5.0.1 |
| Tamanho do bundle | 657 bytes com gzip, 1.424 minificado, versão 0.15.0, 24 de dez. de 2026. Só o lado JavaScript; o código nativo não entra na conta | 23.285 bytes com gzip, 83.954 minificado, versão 5.0.1, 25 de dez. de 2026 |
| Downloads por semana | 360.708, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/capacitor-secure-storage-plugin)) | 220, de 16 de dez. de 2026 a 22 de dez. de 2026 ([fonte](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

Nós mesmos medimos os dois tamanhos em 24 de dez. de 2026: esbuild 0.28.2, a entrada principal inteira, minificada, sem as dependências peer, e depois gzip.
