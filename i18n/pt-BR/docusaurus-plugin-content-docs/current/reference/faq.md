---
description: "Dúvidas sobre o Strata Storage respondidas: ambientes compatíveis, quando chamar initialize(), quais valores cabem e quanto, criptografia e migração."
---

# Perguntas frequentes

## O que o Strata Storage oferece? {#what-does-strata-storage-provide}

Uma só API de chave e valor sobre adaptadores de navegador e Capacitor. O adaptador escolhido determina a persistência e a disponibilidade em cada plataforma. O pacote principal não tem dependências de execução; as integrações com React, Vue, Angular, Firebase e Capacitor têm dependências peer opcionais.

## Quais ambientes são compatíveis? {#which-runtimes-are-supported}

A instância padrão do navegador registra memory, localStorage, sessionStorage, IndexedDB, cookies e um adaptador de valores JSON sobre o Cache. Apps Capacitor iOS e Android podem registrar os adaptadores Preferences, Secure, SQLite e Filesystem. React Native não é um ambiente compatível com os adaptadores nativos. Código Node ou SSR não pode supor que existam os objetos globais do navegador ou do Capacitor.

## Preciso chamar `initialize()`? {#do-i-call-initialize}

`defineStorage()` e o singleton `storage` de `strata-storage/default` registram os adaptadores web padrão e se inicializam no primeiro uso. Uma instância manual `new Strata()` precisa do registro dos adaptadores antes da inicialização ou de qualquer operação.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
```

## Que valores posso armazenar? {#what-values-can-i-store}

Use valores serializáveis em JSON: strings, números, booleanos, arrays, objetos simples e `null`. `undefined`, funções, símbolos e referências circulares não são aceitos. Um `Date` vira uma string JSON; recrie um `Date` no seu app se precisar.

## Quanto cabe? {#how-much-fits}

Não há uma cota única para o pacote. A política do navegador, o modo de navegação, o tamanho dos dados e o espaço livre no dispositivo influem nos limites; o armazenamento nativo tem as próprias restrições. `maxSize` pode ser configurado para o adaptador memory, mas não reserva essa quantidade de RAM. Trate as falhas de gravação e teste valores representativos em cada plataforma.

## Os dados são criptografados por padrão? {#is-data-encrypted-by-default}

Não. Para criptografar um valor, configure a criptografia na instância e forneça uma senha no fluxo de gravação. Um `encrypt: true` em uma gravação, em uma instância sem criptografia ativada, não cria um mecanismo de criptografia. Nunca embuta uma senha fixa no JavaScript do navegador. O armazenamento nativo Secure usa o Keychain do iOS ou a criptografia do Android Keystore depois do registro do Capacitor; o Strata não expõe uma exigência biométrica. Veja o [guia de criptografia](../guides/features/encryption.md).

## Uma gravação aparece em todos os dispositivos? {#does-one-write-appear-on-every-device}

Não. Os adaptadores de navegador, iOS e Android armazenam os valores localmente. A sincronização entre abas do navegador pode avisar outra aba sobre mudanças compatíveis, mas não cria uma conta entre dispositivos nem resolve gravações simultâneas. O Firebase é uma integração opcional, com configuração e autenticação à parte.

## Posso consultar chaves ou tags do envelope? {#can-i-query-wrapper-keys-or-tags}

`query()` avalia os campos de cada valor decodificado. Não trata a chave de armazenamento nem os metadados do envelope do Strata como campos. Se um valor contém `{ tags: ['work'], score: 80 }`, uma condição aceita é:

```typescript
const matches = await storage.query({
  tags: { $in: ['work'] },
  score: { $gte: 80 },
});
```

Use `keys('prefix')` ou `keys(/^prefix/)` quando é o nome da chave que você precisa filtrar.

## Como migro dados existentes? {#how-do-i-migrate-existing-data}

Siga o [guia de migração](../migration.md) para o prefixo das chaves e as mudanças de adaptadores do Strata. Uma migração a partir de outra biblioteca precisa de um leitor próprio para os dados antigos e de uma transferência testada (ler, gravar, ler de novo); o guia não fornece uma para cada biblioteca.

## Por onde começo? {#where-do-i-start}

Instale o pacote, siga o [Início rápido](../quick-start.md) e escolha um [adaptador](../api/adapters/README.md). Apps nativos devem seguir a [verificação em dispositivo](../guides/platforms/device-verification.md).
