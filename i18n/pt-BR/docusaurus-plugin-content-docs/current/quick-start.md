---
sidebar_position: 3
title: "Início rápido: gravar e ler um valor"
sidebar_label: "Início rápido"
description: "Instale o Strata Storage, grave, leia e remova seu primeiro valor com os adaptadores web incluídos, configure uma instância para o app e escolha um guia."
---

# Início rápido

Seu primeiro `set()` precisa de um adaptador disponível. A instância `storage` de `strata-storage/default` registra os adaptadores web padrão e se inicializa no primeiro uso. Você não a constrói nem a inicializa.

<a id="install"></a>
## 📦 Instalar {#install}

```bash
yarn add strata-storage
```

O pacote é só ESM e exige [Node 24.13 ou mais recente](https://github.com/aoneahsan/strata-storage/blob/main/package.json) nas ferramentas de desenvolvimento. Não tem dependências de execução. As integrações com React, Vue, Angular, Firebase e Capacitor são importações opcionais por subcaminho, com as próprias exigências peer.

<a id="write-and-read-a-value"></a>
## 🛠️ Gravar e ler um valor {#write-and-read-a-value}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');

console.log(draft?.title); // First pass

await storage.remove('draft');
console.log(await storage.has('draft')); // false
```

A ordem de preferência padrão é `localStorage`, `indexedDB`, `sessionStorage` e depois `memory`. A instância também registra `cookies` e `cache`; `keys()`, `clear()` e `size()` sem a opção storage abrangem todos os adaptadores registrados. `subscribe()` escuta os adaptadores registrados que emitem eventos de mudança. O adaptador URL é exportado, mas precisa ser registrado explicitamente. Veja a [escolha do armazenamento](/configuration#storage-selection) antes de chamar um `clear()` amplo.

`get<T>()` retorna `T | null` quando você fornece `T`; sem ele, o resultado é `unknown | null`. O parâmetro de tipo descreve os seus dados ao TypeScript. Não valida os dados armazenados em tempo de execução.

<a id="configure-one-instance-for-your-app"></a>
## ⚙️ Configurar uma instância para o app {#configure-one-instance-for-your-app}

Use `defineStorage()` quando precisar de outra preferência de adaptadores ou de outros recursos. Ela registra os adaptadores web padrão e se inicializa sob demanda, como `storage`.

```typescript
import { defineStorage } from 'strata-storage';

export const appStorage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await appStorage.set('theme', 'dark');
const theme = await appStorage.get<string>('theme');
```

`defaultStorages` define a ordem de preferência; **não** limita quais adaptadores são registrados. Para excluir um adaptador, use `adapters: { <name>: false }` na configuração. A [configuração](/configuration) explica as opções dos adaptadores e o prefixo `strata:`, usado por `localStorage` e `sessionStorage` desde a 3.0.

<a id="choose-a-framework-or-native-guide"></a>
## 📱 Escolher um guia de framework ou nativo {#choose-a-framework-or-native-guide}

A API principal funciona sem provider. Para um framework, crie uma instância com `defineStorage()` e ligue-a:

- [React](/examples/frameworks/react): ligue os hooks com `createStrataHooks()`.
- [Vue](/examples/frameworks/vue): ligue os composables com `createStrataComposables()`.
- [Angular](/examples/frameworks/angular): forneça uma instância com `provideStrata()`.

No iOS e no Android, registre os adaptadores Capacitor, rode `yarn cap sync` e confira gravações e leituras em um dispositivo. Um teste no navegador não exercita o Keychain, a criptografia do Android Keystore, o SQLite nem o sistema de arquivos nativo. Siga o [guia de verificação em dispositivo](/guides/platforms/device-verification).

<a id="explore-feature-guides-and-limits"></a>
## 🎛️ Conhecer os recursos e seus limites {#explore-feature-guides-and-limits}

- [Criptografia](/guides/features/encryption) e [compressão](/guides/features/compression) são opcionais e usam a API assíncrona.
- A [expiração](/api/features/ttl) aceita TTL absoluto ou deslizante.
- As [consultas](/guides/features/queries) filtram valores armazenados; o Strata Storage continua sendo um armazenamento de chave e valor no cliente, não um banco de dados multiusuário.
- A [migração do prefixo das chaves](/configuration#key-prefix) move na leitura as chaves 2.x elegíveis de `localStorage` e `sessionStorage`, não em uma varredura geral.
- Se um só app de navegador precisa apenas de `localStorage`, use-o diretamente.

<a id="api-reference"></a>
## ➡️ Referência da API {#api-reference}

Abra a [referência da API](/api/core/strata) para ver métodos e opções, ou experimente os [exemplos de uso básico](/examples/basic-usage) para mais uma gravação e leitura.
