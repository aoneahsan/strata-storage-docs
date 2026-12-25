---
title: "Instalar o Strata Storage"
sidebar_position: 2
topics: [installation, capacitor]
description: "Instale o Strata Storage 5.0.1 com Node 24.13 ou mais recente, confira uma gravação no navegador e adicione um framework, o Capacitor ou o Firebase."
---

# Instalação

O Strata Storage 5.0.1 exige Node 24.13 ou mais recente nas ferramentas de desenvolvimento e é publicado como ESM. O pacote principal não tem dependências de execução. As integrações com frameworks, Firebase e Capacitor são importações opcionais por subcaminho, com as próprias exigências peer. O plugin nativo é feito para o Capacitor 9. A 5.x é a linha mantida: a 4.x e as anteriores não recebem mais versões. Se você vem da 4.x, leia antes o [guia de migração](./migration.md#from-4x-to-50).

## Adicionar o pacote {#add-the-package}

```bash
yarn add strata-storage
```

Em outro gerenciador de pacotes, use o comando normal dele para adicionar um pacote. O ponto de entrada principal para o navegador é `strata-storage`.

## Conferir uma gravação no navegador {#verify-a-browser-write}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('installation-check', 'ready', { storage: 'memory' });
const result = await storage.get<string>('installation-check', {
  storage: 'memory',
});
console.log(result); // ready
```

`defineStorage()` registra os adaptadores web padrão e se inicializa sob demanda. O teste em memória funciona em uma página do navegador sem pedir armazenamento persistente. Depois, siga o [Início rápido](./quick-start.md) com o adaptador que o seu app vai usar.

## Adicionar uma integração de framework só quando precisar {#add-a-framework-binding-only-when-needed}

O pacote exporta `strata-storage/react`, `strata-storage/vue` e `strata-storage/angular`. Instale no seu app a dependência peer do framework correspondente e siga o [exemplo de integração](./examples/README.md). Uma chamada básica a `defineStorage()` não precisa de Provider nem de plugin de framework.

## Adicionar adaptadores Capacitor só em um app Capacitor {#add-capacitor-adapters-only-in-a-capacitor-app}

Instale a dependência peer opcional `@capacitor/core` com o gerenciador de pacotes do seu app e sincronize o projeto nativo depois de instalar o pacote. Registre os adaptadores antes de escolher um armazenamento nativo:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('device-setting', 'ready', { storage: 'preferences' });
const result = await storage.get<string>('device-setting', {
  storage: 'preferences',
});
```

Este trecho exige um app Capacitor iOS ou Android em execução. Em uma aba do navegador, a função de registro retorna sem adicionar adaptadores nativos. Rode a [sequência de verificação em dispositivo](./guides/platforms/device-verification.md), incluindo uma leitura depois de reiniciar o app. O adaptador Secure usa o armazenamento da plataforma, mas não expõe uma opção de pedido biométrico; não adicione o texto de uso do Face ID só por causa deste pacote.

## Integração opcional com o Firebase {#optional-firebase-integration}

Instale a dependência peer `firebase` só se o seu app usa a [integração com o Firebase](./guides/platforms/firebase.md). A configuração e a autenticação continuam sob responsabilidade do seu app. O pacote principal não oferece uma conta hospedada nem sincronização automática entre dispositivos.

## Senhas de criptografia {#encryption-passwords}

Não coloque uma senha de criptografia em um arquivo `.env` do navegador nem na configuração compilada: as ferramentas de build podem embuti-la no JavaScript público. Uma gravação criptografada precisa de uma instância com a criptografia ativada **e** de uma senha fornecida por um usuário ou por outro fluxo adequado em tempo de execução. Siga o [guia de criptografia](./guides/features/encryption.md) para as opções exatas e o que elas implicam na recuperação. Um segredo do servidor fica só no servidor.

## Solução de problemas {#troubleshooting}

- "No available storage adapters" costuma significar que uma instância criada à mão com `new Strata()` não tem adaptadores registrados. Use `defineStorage()` para o conjunto padrão do navegador ou registre o adaptador explicitamente.
- Um adaptador nativo não pode ser escolhido em uma página comum do navegador. Confira o registro do Capacitor e o ambiente do dispositivo.
- Se uma gravação criptografada lança um erro por falta de senha, forneça uma pelo fluxo do app; não desative a falha nem embuta uma senha fixa.

Veja em [solução de problemas](./reference/troubleshooting.md) outros caminhos de erro.
