---
slug: /ai
sidebar_label: "Para agentes de IA"
sidebar_position: 99
title: "Para agentes de IA e LLMs"
keywords: [AI, LLM, agent, integration, strata-storage, machine-readable, recipes]
description: "Um mapa de uma página do strata-storage para agentes de IA que programam: pontos de entrada, adaptadores e recursos, frameworks, receitas e a API mais usada."
---

# Para agentes de IA e LLMs

Esta página é um mapa denso, em uma só tela, do `strata-storage` para agentes de IA que programam (Claude Code, Cursor, Copilot etc.). Ela existe para você integrar o pacote a **qualquer** projeto, associando as necessidades dele aos adaptadores e recursos certos, sem ler o site inteiro.

> **Pacote:** `strata-storage` · versão principal atual **5.x** · MIT · **zero dependências de execução**. Instalação: `npm i strata-storage` (ou `yarn add strata-storage`). Node ≥ 24.13.

> Complementos legíveis por máquina: [`/llms.txt`](https://stratastorage-docs.aoneahsan.com/llms.txt) (índice) e [`/llms-full.txt`](https://stratastorage-docs.aoneahsan.com/llms-full.txt) (toda a documentação em um só arquivo, para ler de uma vez). Um [`AI-INTEGRATION-GUIDE.md`](https://www.npmjs.com/package/strata-storage) também vem dentro do pacote npm.

## O que é {#what-it-is}

Uma API de chave e valor unificada, **assíncrona + síncrona**, sobre muitos armazenamentos: web (localStorage, IndexedDB, cookies, Cache API, memória, URL), móvel nativo via Capacitor (Preferences, Keychain/Keystore, SQLite, Filesystem) e remoto opcional (Firebase). **Zero dependências de execução**; as dependências de framework, nativas e do Firebase são peer opcionais. Os recursos (criptografia, compressão, TTL, consultas, sincronização, integridade/recuperação) são opcionais e se combinam em qualquer armazenamento.

## Pontos de entrada (mapa de importações) {#entry-points-import-map}

| Importação | Fornece |
|--------|----------|
| `strata-storage` | `Strata`, `defineStorage`, todos os adaptadores web, `URLAdapter`, funções auxiliares dos recursos. |
| `strata-storage/default` | A instância `storage` pronta e `ensureInitialized`. |
| `strata-storage/capacitor` | `PreferencesAdapter`, `SecureAdapter`, `SqliteAdapter`, `FilesystemAdapter`. |
| `strata-storage/firebase` | `enableFirebaseSync`, `isFirebaseAvailable`. |
| `strata-storage/react` | `createStrataHooks` (sem provider) + `<StrataProvider>`. |
| `strata-storage/vue` | `createStrataComposables` + `StrataPlugin`. |
| `strata-storage/angular` | `provideStrata` / `StrataService` (RxJS). |

## Adaptadores (escolha com `{ storage: '...' }`) {#adapters-pick-by--storage--}

| `storage` | Plataforma | API síncrona? | Observável | Consultável | Quando usar |
|-----------|----------|-----------|------------|-----------|----------|
| `memory` | todas | ✅ | ✅ | ✅ | testes, cache efêmero |
| `localStorage` | web | ✅ | ✅ | ✅ | dados persistentes pequenos |
| `sessionStorage` | web | ✅ | ✅ | ✅ | dados por sessão |
| `indexedDB` | web | ❌ | ❌ | ✅ | dados grandes ou estruturados |
| `cookies` | web | ✅ | ❌ | ✅ | dados pequenos que o servidor lê |
| `cache` | web | ❌ | ❌ | ✅ | arquivos off-line e blobs grandes |
| `url` | web | ✅ | ✅ | ✅ | estado de interface compartilhável na URL |
| `preferences` | Capacitor | ❌ | ❌ | ✅ | ajustes nativos simples |
| `secure` | Capacitor | ❌ | ❌ | ✅ | segredos (Keychain/Keystore) |
| `sqlite` | Capacitor | ❌ | ❌ | ✅ | estruturados, vários armazenamentos (`database`+`table`) |
| `filesystem` | Capacitor | ❌ | ❌ | ✅ | valores em forma de documento |
| `firestore` | Firebase | ❌ | ✅ | ✅ | sincronização de documentos entre dispositivos e usuários |
| `realtime` | Firebase | ❌ | ✅ | ❌ | estado compartilhado de baixa latência |

Os adaptadores com API síncrona aceitam `getSync/setSync/...`; os demais são só assíncronos. Veja a [referência dos adaptadores](./api/adapters/README.md).

`defineStorage()` registra automaticamente os adaptadores web, **exceto `url`**: chame `storage.registerAdapter(new URLAdapter())` (importado de `strata-storage`) antes de usar `{ storage: 'url' }`. Os adaptadores nativos precisam de `registerCapacitorAdapters()`; `firestore`/`realtime` precisam de `enableFirebaseSync()`.

## Recursos (opcionais, combinam em qualquer armazenamento) {#features-opt-in-compose-on-any-backend}

| Recurso | Ativar com |
|---------|-------------|
| Criptografia | configuração `encryption: { enabled, password, algorithm }`, ou por operação `{ encrypt: true, encryptionPassword }` |
| Compressão | `{ compress: true }` (algoritmo `'lz'`) |
| TTL / expiração | `{ ttl: ms }`; `getTTL`/`extendTTL`/`persist` |
| Consultas | `query(condition)` compara os campos simples do próprio valor armazenado (operadores no estilo do MongoDB) |
| Tags | `{ tags: [...] }` agrupa valores; filtre com `clear({ tags })` (as tags NÃO podem ser consultadas com `query()`) |
| Sincronização entre abas | `sync: { enabled: true, storages: ['localStorage'] }` |
| Sincronização entre dispositivos | `enableFirebaseSync(storage, config)` |
| Integridade / recuperação | `{ integrity, durableWrites, mirror, autoBackup }`; `snapshot()`/`restore()` |
| Namespaces | `namespace` (na configuração ou por operação) isola as chaves |

Criptografia (2.7.0): `AES-GCM` (padrão, AEAD) ou `AES-CBC` (autenticado por Encrypt-then-MAC); PBKDF2 com 600.000 iterações por padrão. Veja a [API de criptografia](./api/features/encryption.md).

## Integrações com frameworks (sem provider) {#framework-bindings-provider-free}

```ts
// React
import { createStrataHooks } from 'strata-storage/react';
export const { useStorage } = createStrataHooks(defineStorage());

// Vue
import { createStrataComposables } from 'strata-storage/vue';
export const { useStorage } = createStrataComposables(defineStorage());

// Angular
import { provideStrata } from 'strata-storage/angular'; // providers: [provideStrata(defineStorage())]
```

## Receitas {#recipes}

**App web, armazenamento persistente rápido**
```ts
import { defineStorage } from 'strata-storage';
export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
await storage.set('cart', items);
```

**Valor protegido no celular (Capacitor)**
```ts
import { defineStorage } from 'strata-storage';
import { SecureAdapter } from 'strata-storage/capacitor';
const storage = defineStorage();
storage.registerAdapter(new SecureAdapter());
await storage.set('token', jwt, { storage: 'secure' });
```

**Sincronização entre dispositivos (Firebase)**
```ts
import { enableFirebaseSync } from 'strata-storage/firebase';
await enableFirebaseSync(storage, { apiKey, authDomain, projectId, appId, firestore: true });
await storage.set('profile', data, { storage: 'firestore' });
```

**Segredo criptografado e com expiração**
```ts
await storage.set('otp', code, { encrypt: true, encryptionPassword: pw, ttl: 300_000 });
```

**Consultar valores armazenados** (a condição compara os campos simples do próprio valor)
```ts
const rows = await storage.query({ status: 'active', score: { $gte: 10 } });
// => Array<{ key: string; value: T }>
```

## Pacote e contato {#package--contact}

- **Documentação:** <https://stratastorage-docs.aoneahsan.com> · **Site:** <https://stratastorage.aoneahsan.com> · **npm:** <https://www.npmjs.com/package/strata-storage>
- Desenvolvido com ❤️ pela **equipe do Strata Storage** e mantido por [Ahsan Mahmood](https://aoneahsan.com).
- Dúvidas, problemas ou ajuda com a integração: **aoneahsan@gmail.com**.

> Avisos para agentes: a criptografia no navegador precisa de um **contexto seguro** (HTTPS/localhost) para `crypto.subtle`; `getSync`/`setSync` lançam erro em adaptadores só assíncronos e em valores criptografados ou comprimidos; nesses casos, use a API assíncrona.

## API mais usada {#most-used-api}

`get<T>` · `set<T>` · `remove` · `has` · `keys` · `clear` · `query<T>` · `subscribe` · `getSync`/`setSync`/… · `snapshot`/`restore` · `getTTL`/`extendTTL`/`persist` · `cleanupExpired` · `registerAdapter`. Assinaturas completas: [API principal](./api/core/strata.md).

## Veja também {#see-also}

- [Instalação](./installation.md) · [Início rápido](./quick-start.md) · [Configuração](./configuration.md)
- [Capacitor](./guides/platforms/capacitor.md) · [Firebase](./guides/platforms/firebase.md)
- [Registro de alterações](./reference/changelog.md)
