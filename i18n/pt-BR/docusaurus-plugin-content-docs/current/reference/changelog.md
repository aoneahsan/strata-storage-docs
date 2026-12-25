---
title: "Registro de alterações do Strata Storage"
topics: [releases, capacitor]
description: "Todas as versões do Strata Storage por número e data, da 5.0, em que uma leitura com falha lança um erro em vez de retornar null, até a primeira."
---

# Registro de alterações

Todas as mudanças importantes do Strata Storage são documentadas neste arquivo.

O formato se baseia em [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), e o projeto segue o [Versionamento Semântico](https://semver.org/spec/v2.0.0.html).

## [5.0.1] - 2026-12-25 {#501---2026-12-25}

### Corrigido {#fixed}

- **O cache de chaves de criptografia tem um limite.** Cada gravação criptografada usa um sal novo, então cada uma acrescentava uma chave derivada que ficava na memória até a página fechar. Agora ficam as 100 mais recentes.
- `rxjs`, que `strata-storage/angular` importa, está declarado como dependência peer opcional.
- Os links do README e do guia para IA abrem a página da documentação diretamente, sem redirecionamento.

### Alterado {#changed}

- Os maiores arquivos de código foram divididos em arquivos menores. O que o pacote exporta e como ele se comporta não mudam.

### Descontinuado {#deprecated}

- **As opções que nunca fizeram nada estão marcadas como tais** (ISSUE-33): `native`, `cache` no nível superior, `performance`, `debug.logOperations`, `debug.logPerformance` e `sync.interval`. Elas ainda passam na verificação de tipos e continuam sem efeito; a próxima versão principal as remove.

## [5.0.0] - 2026-12-24 {#500---2026-12-24}

Cinco correções para casos em que o Strata seguia em silêncio com dados inacessíveis ou sem criptografia. Quatro delas mudam o que o seu código vê; por isso esta é uma versão principal.

### Mudanças incompatíveis {#breaking}

- **Uma leitura que falha lança um erro.** `get()` nos quatro armazenamentos nativos, em `localStorage`, `sessionStorage` e na Cache API respondia `null` tanto quando não havia nada armazenado quanto quando a leitura falhava. Agora uma falha é rejeitada com o novo `StorageReadError` (`code: 'STORAGE_READ_FAILED'`); `null` significa que não há nada armazenado. Se você trata `null` como "desconectado", não desconecta mais as pessoas por causa de um armazenamento de chaves bloqueado.
- **`secure` nunca recorre a um armazenamento sem criptografia.** Com `defaultStorages: ['secure', 'localStorage']` e nenhum adaptador nativo registrado, a 4.x gravava o valor em `localStorage`. A 5.0 lança um erro. Defina `allowInsecureFallback: 'web'` para permitir isso só nos navegadores, ou `true` para permitir em todo lugar. Qualquer outro armazenamento da lista que ninguém registrou continua sendo ignorado, com um aviso no console.
- **O `storage` pronto passou para `strata-storage/default`,** com `ensureInitialized` e a exportação padrão. Importar `strata-storage` não cria mais uma instância. Usar uma pequena exportação dele agora custa 0,3 kB com gzip, contra 20,4 kB antes. Um app que chama `defineStorage()` ainda carrega os adaptadores web e cresce 0,9 kB.
- **`strata-storage/capacitor` importa `@capacitor/core` por conta própria.** Antes, procurava o plugin em `window.Capacitor`, o que só funciona depois que o app carrega `@capacitor/core`. Antes disso, todo armazenamento nativo se declarava indisponível, de vez.
- **A versão de navegador do plugin não oferece mais `secure`.** Ela guardava esses valores no IndexedDB, em texto puro.

### Alterado {#changed-1}

- **A criptografia no Android usa chaves mantidas no Android Keystore** (AES-256-GCM para as entradas, HMAC-SHA256 para os nomes) no lugar do `EncryptedSharedPreferences` do Jetpack, que está obsoleto. Os valores gravados pela 4.x passam para o novo arquivo na primeira vez que cada um é lido; a cópia antiga só some depois que a nova está em disco. O aviso de obsolescência do Gradle desapareceu. Se o seu próprio código nativo abre o arquivo antigo diretamente, leia esses valores pelo Strata.
- Os erros nativos trazem a causa na mensagem.
- As dependências de desenvolvimento e o app de demonstração estão em versões atuais.

### Corrigido {#fixed-1}

- Uma aba cuja conexão IndexedDB ou cujo Cache foi fechado por outra aba reabre na chamada seguinte. Antes, falhava até a página ser recarregada.
- iOS: as classes de armazenamento não marcam mais com `@objc` métodos que o Objective-C não consegue representar, que o compilador Swift recusa. O código iOS desta versão não foi compilado; se o seu build informar um erro, abra uma issue.
- Android e iOS informam uma linha ou um arquivo SQLite danificado em vez de tratá-lo como ausente.

### Descontinuado {#deprecated-1}

- **A 4.x está encerrada e não recebe mais versões.** Use a 5.x. Passos: [guia de migração](../migration.md#from-4x-to-50)

## [4.0.1] - 2026-12-03 {#401---2026-12-03}

### Alterado {#changed-2}

- As dependências de desenvolvimento e o app de demonstração foram atualizados para versões atuais e mantidas, incluindo Android Gradle Plugin 9.5.3, Gradle 9.9.3, Google Services 4.6.0 e AndroidX WebKit 1.18.0.
- O lint da biblioteca Android agora falha quando há erros. O build de produção do app de demonstração reduz os recursos, para que o relatório de lint do AGP termine sem o aviso anterior.

A API de armazenamento, os formatos de dados, a faixa peer do Capacitor 9 e o contrato de zero dependências de execução não mudam.

## [4.0.0] - 2026-12-01 {#400---2026-12-01}

### Alterado {#changed-3}

- O plugin nativo é feito para o Capacitor 9, a API 26 ou mais recente do Android e o iOS 16 ou mais recente. Apps no Capacitor 8 podem ficar na 3.x, que não recebe mais versões.
- O Android fornece regras R8 aos apps que o usam. O build do plugin usa Android Gradle Plugin 9.4.1 e compila com a API 37.
- As dependências de desenvolvimento foram atualizadas para versões estáveis atuais e mantidas. O TypeScript fica na 6.0.3 enquanto o parser do lint não for compatível com o TypeScript 7.

## [3.1.7] - 2026-11-20 {#317---2026-11-20}

### Documentação {#documentation}

- O README lista o pacote npm, o site, a documentação e todas as plataformas publicadas. Sem mudança de código.

## [3.1.6] - 2026-11-17 {#316---2026-11-17}

### Alterado {#changed-4}

- `Strata` carrega os gerenciadores de criptografia, compressão e sincronização quando esses recursos são ativados durante `initialize()`. Apps que os deixam desligados não levam esse código no bundle inicial. A API pública e o comportamento em execução não mudam.

## [3.1.5] - 2026-11-16 {#315---2026-11-16}

Versão de manutenção: sem mudança de API nem de execução. A exigência de Node no README e as ferramentas de desenvolvimento foram atualizadas.

## [3.1.4] - 2026-10-31 {#314---2026-10-31}

### Corrigido {#fixed-2}

- Os nomes opcionais dos adaptadores Firebase, `firestore` e `realtime`, agora são aceitos pela opção TypeScript pública `storage` depois que a integração os registra. O comportamento em execução não muda.
- O resumo das versões e o processo de manutenção no README do pacote correspondem ao processo atual.

## [3.1.3] - 2026-10-31 {#313---2026-10-31}

Só documentação: sem mudança de código, de API nem de `dist/`.

### Alterado {#changed-5}

- **README:** o selo de CI saiu (as versões são compiladas e verificadas localmente; não há CI hospedada), e a seção Limitações diz que as verificações rodam antes de cada versão.

## [3.1.2] - 2026-10-30 {#312---2026-10-30}

Sem mudança de JavaScript nem de API: `dist/` equivale ao da 3.1.1.

### Removido {#removed}

- **O script `postinstall`.** Instalar o pacote não executa mais nada no seu projeto; os passos de configuração que ele mostrava (incluindo `npx cap sync` para apps Capacitor) estão no início rápido do README.

### Alterado {#changed-6}

- **A CLI `npx strata-storage` passou de `scripts/` para `bin/`.** O comando não muda.
- **Android:** os valores de reserva `compileSdkVersion` e `targetSdkVersion` (usados só quando o seu app não os define) agora são 36. Os valores do seu app continuam prevalecendo.
- **Build e verificações:** `tsc` + `tsc-alias` substituem o script de build próprio, e `yarn gates` roda typecheck, lint, build e uma suíte Vitest sobre o `dist/` compilado (a regra que reconhece os dados próprios e a linha de versão do README).

## [3.1.1] - 2026-10-21 {#311---2026-10-21}

### Corrigido {#fixed-3}

- **As importações brutas com a mesma chave preservam o valor migrado** (ISSUE-14). Quando `keyPrefix: false` faz a origem bruta indicada e o destino serem a mesma chave física, `importRawSync` agora mantém o envelope Strata recém-gravado em vez de excluí-lo. Importações com chaves diferentes continuam removendo a origem só depois que a gravação no destino dá certo.

## [3.1.0] - 2026-09-24 {#310---2026-09-24}

### Adicionado {#added}

- **`importRawSync(rawKey, key, options)`**: adota UMA entrada alheia de `localStorage` / `sessionStorage`, indicada pela chave física exata, em uma chave do Strata, e exclui a original. É o caminho de migração para dados gravados por outra coisa que não esta biblioteca (um store zustand anterior ao Strata, um `setItem` direto), que os caminhos implícitos nunca adotam, de propósito. A string bruta é mantida como está; um valor já existente em `key` prevalece, e nada é movido. Descoberto ao levar para o Strata os 22 stores zustand do ZTools.

### Corrigido {#fixed-4}

- **As chaves de `sessionStorage` não tinham prefixo** (ISSUE-13). A 3.0.0 documentava as duas áreas web como gravadas sob `strata:`, mas o construtor de `SessionStorageAdapter` definia o prefixo como `''` por padrão, sobrescrevendo o valor compartilhado. Agora ele usa `DEFAULT_WEB_KEY_PREFIX`; as chaves existentes com envelope e sem prefixo migram sozinhas na leitura.

## [3.0.1] - 2026-09-24 {#301---2026-09-24}

### Corrigido {#fixed-5}

- **Android: apps com o AGP atual não conseguiam configurar `:strata-storage`** (ISSUE-12). `android/build.gradle` fazia referência a `getDefaultProguardFile('proguard-android.txt')`, que as versões atuais do Android Gradle Plugin recusam na configuração porque inclui `-dontoptimize`; o build inteiro do app falhava, embora a biblioteca defina `minifyEnabled false`. Agora usa `proguard-android-optimize.txt`, como todos os plugins oficiais do Capacitor. Sem mudança de JavaScript nem de API.

## [3.0.0] - 2026-09-01 {#300---2026-09-01}

:::danger Mudança incompatível: as chaves dos adaptadores web agora têm prefixo
As chaves de `localStorage` e `sessionStorage` são gravadas sob **`strata:`**. Os dados existentes migram sozinhos na leitura, então a maioria não precisa fazer nada; mas **defina `keyPrefix: false` se algo fora desta biblioteca lê uma chave física diretamente** (um script de tema que roda antes da primeira exibição, um log que lê o próprio nível). A migração mantém os dados acessíveis por esta biblioteca; não consegue corrigir um leitor com o nome fixo no código.
:::

### Mudanças incompatíveis {#breaking-1}

- **`localStorage`/`sessionStorage` usam por padrão o prefixo `strata:`** (`DEFAULT_WEB_KEY_PREFIX`, exportado). A 2.9.0 tornou *seguras* as chaves sem prefixo (uma chave só é nossa se o valor for um envelope `StorageValue`), e esta versão também as organiza: nossas chaves são reconhecíveis pelo nome. `cookies` (já com `strata_`), `indexedDB`, `cache`, `memory` e `url` não mudam: nenhum compartilha as chaves com outros scripts. `namespace` não é afetado e se compõe como `<keyPrefix><namespace>:<key>`.

### Adicionado {#added-1}

- **`keyPrefix`**: `false` (ou `''`) restaura o comportamento anterior à 3.0; uma string define o seu próprio prefixo. Um `adapters.localStorage.prefix` por adaptador continua prevalecendo.
- **`migrateLegacyKeys`** (padrão `true`): adota na leitura as entradas sem prefixo anteriores à 3.0.

### Migration {#migration}

Uma ausência em `strata:<key>` recorre à chave pura `<key>`; se o valor é um dos nossos, ele é movido para baixo do prefixo e retornado. Três propriedades, cada uma verificada em um navegador:

- **Chave por chave, na leitura, nunca em uma varredura geral.** Uma varredura adotaria todos os envelopes sem prefixo da origem, inclusive chaves de uma instância que recusou o prefixo ou de um app vizinho ainda na 2.x.
- **Nunca adota um valor que não é nosso.** Uma chave de terceiros, como a `_cltk` do Microsoft Clarity, fica exatamente onde está.
- **Nunca sobrescreve.** Um valor já presente na chave com prefixo prevalece; a entrada antiga fica como está.

Dois apps que compartilham uma origem, um deles ainda na 2.x: defina `migrateLegacyKeys: false` no que foi atualizado ou, melhor, dê um `namespace` a cada um; eles já colidiam antes desta versão.

### Corrigido {#fixed-6}

- **Um temporizador ativo não mantém mais um processo Node vivo.** Um script curto que criava uma instância e nunca chamava `close()` não terminava: medido, ficava parado até ser encerrado aos 120s; agora termina na hora.

## [2.9.0] - 2026-09-01 {#290---2026-09-01}

**Fecha toda a fila de problemas informados por quem usa o pacote.** Sem mudanças de API e sem migração de dados: cada chave fica exatamente onde está.

### Corrigido {#fixed-7}

- **Os adaptadores web não tratam mais como suas as chaves de outros apps.** `localStorage`, `sessionStorage` e cookies são compartilhados com todos os scripts da origem, e o prefixo padrão das chaves é vazio; por isso um teste pelo nome correspondia a todas. Um adaptador agora reconhece os próprios dados pela **forma**: uma chave só é dele quando o valor armazenado é um envelope `StorageValue`. Isso acaba com a sequência de erros `Failed to get key … is not valid JSON` (a `_cltk` do Microsoft Clarity era o gatilho comum), limita `keys()` às chaves que esta biblioteca gravou e fecha dois caminhos de perda de dados: a varredura de TTL que excluía uma chave alheia cujo JSON trazia um `expires` vencido, e um `clear()` sem filtro que apagava a origem inteira. Veja [Solução de problemas](./troubleshooting.md) e [Configuração ▸ de quem são as chaves](../configuration.md#key-ownership).
- **Um `subscribe()` sem escopo não lança mais um erro.** Ele se estendia a todos os adaptadores registrados, e `indexedDB` lançava `NotSupportedError`, o que muitas vezes impedia o app de iniciar. Os armazenamentos não observáveis são ignorados. Veja [`subscribe()`](../api/core/strata.md#subscribe).
- **A configuração por adaptador chega ao adaptador.** `defineStorage({ adapters: { localStorage: { prefix: 'app:' } } })` não fazia nada, em silêncio, no caminho síncrono, que já pode ser usado antes de `initialize()` terminar. Agora a configuração é aplicada de forma síncrona no registro.
- **`defaultStorages` também protege o caminho síncrono**: com `localStorage` indisponível, `setSync` agora passa para o próximo armazenamento da lista em vez de lançar um erro.
- **`clear({ expiredOnly: true })` nunca fazia nada** em `localStorage`, `sessionStorage` e cookies, e **`cleanupExpired()` informava `0`** embora fizesse o trabalho. Os dois foram corrigidos.
- **`setLogLevel` / `getLogLevel` agora são exportados.** Estavam documentados, mas inacessíveis; e agora importam, porque as chaves alheias ignoradas são informadas no nível `debug`.
- **Correções na documentação.** A página do adaptador `localStorage` dizia que `prefix` é `'strata_'` por padrão; ele é `''`. A página do adaptador Capacitor `preferences` documentava uma opção `prefix` que não existe.

### Alterado {#changed-7}

- `adapters: { <name>: false }` agora pula o **registro**, não só a inicialização. Note que `defaultStorages` *não* é uma lista de registro: ela escolhe o adaptador padrão, enquanto as operações em vários adaptadores abrangem tudo o que está registrado.

### Previsto para a 3.0.0 {#coming-in-300}

Um prefixo padrão de verdade para as chaves dos adaptadores web, sobre a verificação de forma desta versão, com migração na leitura e um jeito de desligar para quem não pode mudar os nomes físicos das chaves.

## [2.8.5] - 2026-07-25 {#285---2026-07-25}

Passada em README, empacotamento e metadados. A linha de versão do resumo não é mais publicada desatualizada, `CHANGELOG.md` está no pacote, `funding` e uma `repository.url` canônica foram adicionados, e `homepage` aponta para este site de documentação. `dist/package.json` foi reduzido a um marcador de módulo com dois campos, para que uma publicação a partir de `dist/` não possa enviar a árvore errada. Sem mudanças de código em execução entre 2.8.2 e 2.8.5.

:::caution A 2.8.2 foi uma versão com defeito
A `2.8.2` foi publicada de uma árvore antiga: a documentação incluída omitia a etapa nativa obrigatória `npx cap sync`. Ela está marcada como obsoleta no npm. Use a 2.8.3 ou mais recente.
:::

## [2.8.1] - 2026-06-30 {#281---2026-06-30}

Versão de documentação e metadados: **sem mudanças no código em execução nem na API**. Os relatos de defeitos agora vão para [GitHub Issues](https://github.com/aoneahsan/strata-storage/issues); o guia de integração para IA documenta a etapa nativa `npx cap sync`, a função `registerCapacitorAdapters()` e a exigência TypeScript `moduleResolution: "bundler" | "nodenext"` para os tipos por subcaminho. Veja a lista completa no `CHANGELOG.md` da raiz.

## [2.8.0] - 2026-06-27 {#280---2026-06-27}

**Mudança de licença: Apache-2.0 → MIT.** Termos mais permissivos, que não exigem nenhuma mudança no seu código; a única condição é manter o aviso de direitos autorais e de licença. As versões até a 2.7.1 continuam disponíveis sob Apache-2.0; a 2.8.0 e as seguintes são MIT.

## [2.7.0] - 2026-06-24 {#270---2026-06-24}

Versão de correção e exatidão, feita depois de uma auditoria. Nenhuma parte da API pública foi removida, além de configuração morta; o objetivo é que o comportamento documentado corresponda ao código. Veja a lista detalhada no `CHANGELOG.md` da raiz.

### Corrigido {#fixed-8}
- O caminho combinado `compress` + `encrypt` agora grava e lê corretamente.
- `clear({ olderThan })`, a validação de chaves e valores e a limpeza de estado de `close()` se comportam como documentado.
- `import()`/`snapshot()` preservam os metadados; o backup automático não se inclui mais dentro de si mesmo.
- `QueryOptions` (`limit`/`skip`/`sort`/`select`) é respeitado e `query()` decodifica os resultados; a limpeza de TTL em vários adaptadores e o isolamento de chaves por namespace funcionam.
- A criptografia funciona em ambientes Node/SSR.

### Alterado {#changed-8}
- A ordem padrão dos armazenamentos agora começa pelos persistentes.
- **A compressão se limita ao algoritmo `lz`**: `gzip` nunca foi implementado, e o tipo da opção agora é `algorithm?: 'lz'`.

### Removido {#removed-1}
- A configuração morta `strategy` e o tipo não usado `StorageStrategy` (limpeza de tipos).

## [2.6.1] - 2026-05-29 {#261---2026-05-29}

### Alterado {#changed-9}
- Versão de correção da documentação: o README e o guia de integração para IA foram atualizados para cobrir os recursos de paridade nativa da 2.6.0.
- Só atualizações de correção nas dependências de desenvolvimento; nenhum comportamento em execução nem de API mudou desde a 2.6.0.

## [2.6.0] - 2026-05-27 {#260---2026-05-27}

### Adicionado {#added-2}
- **SQLite com vários armazenamentos**: as opções `database` e `table` agora são respeitadas no iOS e no Android; vários armazenamentos SQLite independentes (arquivos e/ou tabelas distintos) não acabam mais em uma só tabela física. Use instâncias `defineStorage` separadas (ou configurações `database`/`table` distintas) para mantê-los isolados.
- **Sistema de arquivos nativo**: `FilesystemAdapter` agora funciona no iOS e no Android (antes não estava disponível em nenhuma plataforma). Um arquivo por chave no diretório de documentos/arquivos do app (`strata_storage/`), com o envelope completo do valor em JSON e gravações atômicas; `isAvailable()` agora retorna `true`.
- **`size(true)`**: os armazenamentos nativos SQLite e de arquivos agora retornam o detalhamento em bytes `{ keys, values, metadata }` (antes a opção era ignorada e só vinha `{ total, count }`).

### Corrigido {#fixed-9}
- **Gravação e leitura no SQLite**: o `get` nativo agora retorna o envelope `StorageValue` completo (`{ value, created, updated, expires, tags, metadata }`) em vez de um blob bruto; TTL, tags e metadados sobrevivem a uma gravação e leitura no iOS e no Android. Linhas corrompidas ou antigas são tratadas como ausentes em vez de lançar um erro.
- **Colisão entre chaves e arquivos temporários**: os arquivos temporários em uso agora ficam em um subdiretório reservado; uma chave com nome parecido ao de um arquivo temporário (por exemplo, `"backup.tmp"`) nunca mais é ignorada por `keys()`/`size()` nem excluída por engano por `clear()`.
- **Coerência de `size().total`**: os armazenamentos nativos agora incluem os bytes das chaves em `total`, como os adaptadores web.
- **Segurança dos parâmetros SQLite no iOS**: os parâmetros text/blob usam `SQLITE_TRANSIENT`, o que elimina um uso após liberação latente com buffers Swift temporários.

### Alterado {#changed-10}
- **`androidx.security:security-crypto`** atualizado de `1.1.0-alpha06` para `1.1.0` (estável). A API `EncryptedSharedPreferences` / `MasterKey` não muda.
- O arquivo do banco SQLite nativo agora é definido pela opção `database` (padrão `strata_storage` → `strata_storage.db`); os identificadores de tabela são limitados a `[A-Za-z0-9_]`. Os valores armazenados continuam sendo parâmetros vinculados.
- As ferramentas do site passaram para o Yarn 4 (Corepack).

### Notas {#notes}
- O código das mudanças nativas iOS/Android desta versão está completo e revisado, mas exige verificação em dispositivo; siga `docs/guides/platforms/device-verification.md`. As funções web/navegador são validadas pelas verificações de qualidade (typecheck + build + lint); o projeto não inclui um executor de testes automatizados.

## [2.5.0] - 2026-05-26 {#250---2026-05-26}

### Adicionado {#added-3}
- **Uso independente de framework, sem provider**: `defineStorage()` retorna uma instância pronta, que você cria uma vez e usa em qualquer lugar, sem Provider nem injeção de dependências (no estilo do Zustand). `createStrataHooks(instance)` (React), `createStrataComposables(instance)` (Vue) e `provideStrata(instance)` (Angular) se ligam a uma instância já criada; as APIs Provider/Plugin/Service continuam opcionais.
- **API síncrona**: `getSync`/`setSync`/`removeSync`/`hasSync`/`keysSync`/ `clearSync` para os adaptadores capazes disso (memory, localStorage, sessionStorage, cookies, url). Os armazenamentos só assíncronos (indexedDB, cache, nativos) lançam um erro claro; uma gravação síncrona com encrypt/compress também lança (essas são assíncronas).
- **Adaptador de estado na URL** (`URLAdapter`): guarda o estado na query string (padrão) ou no fragmento hash, com eventos de mudança `popstate`/`hashchange`.
- **Recuperação de desastres** (tudo opcional): somas de verificação de integridade FNV-1a com detecção de corrupção, gravações duráveis conferidas por leitura, espelhamento em adaptadores de reserva com reparo na leitura, `snapshot()`/`restore()` e `autoBackup` agendado.
- Funções de integridade (`computeChecksum`/`verifyChecksum`) e classes de erro (por exemplo, `IntegrityError`) exportadas para uso com `instanceof`.

### Corrigido {#fixed-10}
- **Os pontos de entrada React/Vue/Angular agora são compilados e publicados de verdade**: `strata-storage/react|vue|angular` apontava antes para arquivos nunca compilados em `dist/`, e toda importação de framework falhava.
- As operações em vários adaptadores (`keys`/`clear`/`size`/`subscribe` sem `storage` explícito) agora abrangem todos os adaptadores registrados, não só o padrão.
- A sincronização entre abas agora aplica as mudanças recebidas aos adaptadores locais memory/IndexedDB/cache (antes os avisos eram enviados, mas nunca aplicados).
- O AES-CBC agora usa um IV correto de 16 bytes.
- Segurança: proteção contra prototype pollution em deep-merge/import/restore, expressões regulares limitadas contra ReDoS e valores padrão de cookies `SameSite=Lax` + `Secure` automático.
- O plugin nativo iOS agora se registra no Capacitor (não tinha registro e não funcionava); métodos nativos que faltavam foram adicionados no iOS e no Android; a acessibilidade do Keychain ficou mais restrita.

### Alterado {#changed-11}
- Toda a saída de diagnóstico agora passa por um log interno filtrado por nível (padrão `warn`); a biblioteca não escreve mais, por padrão, no console de quem a usa. Ative com `new Strata({ debug: { enabled: true } })`.
- Dependências atualizadas para as últimas versões estáveis (incluindo TypeScript 6 e ESLint 10). A instância padrão se inicializa sob demanda; importar o pacote não faz nenhuma E/S. As verificações de qualidade atuais são typecheck, build, lint e CI; o projeto não inclui mais um executor de testes automatizados.

## [2.4.1] - 2024-12-26 {#241---2024-12-26}

### Adicionado {#added-4}
- Exportações de integração para React, Vue e Angular
- Um README.md completo na raiz
- Documentação de referência completa (registro de alterações, solução de problemas, perguntas frequentes)
- Documentação da API que faltava para alguns recursos
- Política de arquivos SVG em CLAUDE.md

### Corrigido {#fixed-11}
- As exportações do package.json agora incluem as integrações com frameworks
- Exigência da versão do Node.js alinhada com a documentação (18.0.0+)
- Links quebrados na documentação

### Alterado {#changed-12}
- Estrutura da documentação atualizada para facilitar a navegação
- Instruções de instalação melhoradas

## [2.4.0] - 2024-12-20 {#240---2024-12-20}

### Adicionado {#added-5}
- Integração do adaptador Firebase
- Tipos TypeScript melhorados
- Estrutura do plugin Capacitor

### Alterado {#changed-13}
- Tratamento de erros melhorado em todos os adaptadores
- Desempenho do IndexedDB otimizado

### Corrigido {#fixed-12}
- Problemas de sincronização entre abas no Safari
- Casos extremos na expiração do TTL

## [2.3.0] - 2024-12-15 {#230---2024-12-15}

### Adicionado {#added-6}
- Motor de consultas avançado com filtro por tags
- Utilitários de migração de dados
- Configuração do limite de compressão
- Suporte a serialização própria

### Alterado {#changed-14}
- Desempenho da criptografia melhorado
- Melhor gestão de memória em grandes volumes de dados

### Corrigido {#fixed-13}
- Vazamento de memória no sistema de assinaturas
- Casos extremos na limpeza do TTL

## [2.2.0] - 2024-12-10 {#220---2024-12-10}

### Adicionado {#added-7}
- Sincronização entre abas
- Suporte a BroadcastChannel nos navegadores modernos
- Alternativa com eventos storage nos navegadores mais antigos

### Alterado {#changed-15}
- API de assinatura melhorada
- Tratamento de eventos melhorado

### Corrigido {#fixed-14}
- Condições de corrida em operações simultâneas
- Detecção da cota de armazenamento na navegação privada

## [2.1.0] - 2024-12-05 {#210---2024-12-05}

### Adicionado {#added-8}
- Suporte a compressão com o algoritmo LZ-string
- Limite de compressão configurável
- Compressão automática de objetos grandes

### Alterado {#changed-16}
- Serialização e desserialização otimizadas
- Segurança de tipos melhorada

### Corrigido {#fixed-15}
- Problemas com valores null/undefined
- Tratamento de referências circulares

## [2.0.0] - 2024-12-01 {#200---2024-12-01}

### Adicionado {#added-9}
- Reescrita completa, sem nenhuma dependência
- Suporte móvel nativo pelo Capacitor
- Criptografia com a Web Crypto API
- Suporte a TTL (tempo de vida)
- Sistema com vários adaptadores de armazenamento

### Alterado {#changed-17}
- **INCOMPATÍVEL**: API redesenhada para ficar mais coerente
- **INCOMPATÍVEL**: dependência de @capacitor/preferences removida
- **INCOMPATÍVEL**: estrutura da configuração alterada

### Removido {#removed-2}
- Todas as dependências de execução externas

### Guia de migração {#migration-guide}
Veja em [MIGRATION.md](../migration.md) as instruções detalhadas para migrar da v1.x para a v2.x.

## [1.5.0] - 2024-11-15 {#150---2024-11-15}

### Adicionado {#added-10}
- Adaptador de armazenamento em cookies
- Adaptador Cache API
- Adaptador FileSystem para o Capacitor

### Corrigido {#fixed-16}
- Tratamento de transações do IndexedDB
- Detecção da navegação privada do Safari

## [1.4.0] - 2024-11-01 {#140---2024-11-01}

### Adicionado {#added-11}
- Adaptador SQLite para plataformas móveis
- Armazenamento seguro com Keychain (iOS) e EncryptedSharedPreferences (Android)
- Suporte a operações em lote

### Alterado {#changed-18}
- Mensagens de erro melhoradas
- Tipos TypeScript melhores

## [1.3.0] - 2024-10-15 {#130---2024-10-15}

### Adicionado {#added-12}
- Integração de hooks do React
- Composables do Vue
- Serviços do Angular

### Corrigido {#fixed-17}
- Problemas de persistência de dados no adaptador Memory
- Casos extremos na alternativa do localStorage

## [1.2.0] - 2024-10-01 {#120---2024-10-01}

### Adicionado {#added-13}
- Adaptador IndexedDB com API baseada em Promises
- Ordem automática de alternativas
- Detecção da disponibilidade do armazenamento

### Alterado {#changed-19}
- Detecção da plataforma melhorada
- Tratamento de erros melhorado

## [1.1.0] - 2024-09-15 {#110---2024-09-15}

### Adicionado {#added-14}
- Adaptador SessionStorage
- Adaptador de armazenamento em memória
- Validação da configuração

### Corrigido {#fixed-18}
- Tratamento da cota do localStorage excedida
- Casos extremos na serialização de tipos

## [1.0.0] - 2024-09-01 {#100---2024-09-01}

### Adicionado {#added-15}
- Primeira versão
- Adaptador localStorage básico
- Suporte a TypeScript
- Classe principal Strata
- Operações get/set/remove/clear simples

## Numeração das versões {#version-numbering}

- **Versão principal** (X.0.0): mudanças incompatíveis, mudanças de API
- **Versão secundária** (0.X.0): novos recursos, compatível com as anteriores
- **Versão de correção** (0.0.X): correções de defeitos, compatível com as anteriores

## Política de suporte {#support-policy}

Só a versão principal atual, a 5.x, recebe versões: recursos, correções e atualizações de dependências. Todas as principais anteriores estão encerradas. Se você usa uma delas, atualize com o [guia de migração](../migration.md).

## Informar um problema {#reporting-issues}

Encontrou um defeito ou quer pedir um recurso? [Fale com a gente](https://stratastorage.aoneahsan.com/contact).

## Links {#links}

- [Site](https://stratastorage.aoneahsan.com)
- [Pacote npm](https://www.npmjs.com/package/strata-storage)
- [Documentação](https://stratastorage-docs.aoneahsan.com)
