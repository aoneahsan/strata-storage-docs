---
slug: strata-storage-5-0-0
title: "Strata Storage 5.0.0"
description: "Cinco correções para casos em que o Strata seguia em silêncio com dados inacessíveis ou sem criptografia. Quatro mudam o que o seu código vê: é uma principal."
date: 2026-12-24
authors:
  - name: Equipe do Strata Storage
    title: Colaboradores do pacote
---

## O que mudou no Strata Storage 5.0.0? {#what-changed-in-strata-storage-500}

Cinco correções para casos em que o Strata seguia em silêncio com dados inacessíveis ou sem criptografia. Quatro delas mudam o que o seu código vê; por isso esta é uma versão principal.

<!-- truncate -->

### Mudanças incompatíveis {#breaking}

- **Uma leitura que falha lança um erro.** `get()` nos quatro armazenamentos nativos, em `localStorage`, `sessionStorage` e na Cache API respondia `null` tanto quando não havia nada armazenado quanto quando a leitura falhava. Agora uma falha é rejeitada com o novo `StorageReadError` (`code: 'STORAGE_READ_FAILED'`); `null` significa que não há nada armazenado. Se você trata `null` como "desconectado", não desconecta mais as pessoas por causa de um armazenamento de chaves bloqueado.
- **`secure` nunca recorre a um armazenamento sem criptografia.** Com `defaultStorages: ['secure', 'localStorage']` e nenhum adaptador nativo registrado, a 4.x gravava o valor em `localStorage`. A 5.0 lança um erro. Defina `allowInsecureFallback: 'web'` para permitir isso só nos navegadores, ou `true` para permitir em todo lugar. Qualquer outro armazenamento da lista que ninguém registrou continua sendo ignorado, com um aviso no console.
- **O `storage` pronto passou para `strata-storage/default`,** com `ensureInitialized` e a exportação padrão. Importar `strata-storage` não cria mais uma instância. Usar uma pequena exportação dele agora custa 0,3 kB com gzip, contra 20,4 kB antes. Um app que chama `defineStorage()` ainda carrega os adaptadores web e cresce 0,9 kB.
- **`strata-storage/capacitor` importa `@capacitor/core` por conta própria.** Antes, procurava o plugin em `window.Capacitor`, o que só funciona depois que o app carrega `@capacitor/core`. Antes disso, todo armazenamento nativo se declarava indisponível, de vez.
- **A versão de navegador do plugin não oferece mais `secure`.** Ela guardava esses valores no IndexedDB, em texto puro.

### Alterado {#changed}

- **A criptografia no Android usa chaves mantidas no Android Keystore** (AES-256-GCM para as entradas, HMAC-SHA256 para os nomes) no lugar do `EncryptedSharedPreferences` do Jetpack, que está obsoleto. Os valores gravados pela 4.x passam para o novo arquivo na primeira vez que cada um é lido; a cópia antiga só some depois que a nova está em disco. O aviso de obsolescência do Gradle desapareceu. Se o seu próprio código nativo abre o arquivo antigo diretamente, leia esses valores pelo Strata.
- Os erros nativos trazem a causa na mensagem.
- As dependências de desenvolvimento e o app de demonstração estão em versões atuais.

### Corrigido {#fixed}

- Uma aba cuja conexão IndexedDB ou cujo Cache foi fechado por outra aba reabre na chamada seguinte. Antes, falhava até a página ser recarregada.
- iOS: as classes de armazenamento não marcam mais com `@objc` métodos que o Objective-C não consegue representar, que o compilador Swift recusa. O código iOS desta versão não foi compilado; se o seu build informar um erro, abra uma issue.
- Android e iOS informam uma linha ou um arquivo SQLite danificado em vez de tratá-lo como ausente.

### Descontinuado {#deprecated}

- **A 4.x está encerrada e não recebe mais versões.** Use a 5.x. Siga os [passos da migração](https://stratastorage-docs.aoneahsan.com/migration/#from-4x-to-50).

```bash
yarn add strata-storage@5.0.0
```

Leia o [registro de alterações completo](https://stratastorage-docs.aoneahsan.com/reference/changelog/) para ver os detalhes da versão.
