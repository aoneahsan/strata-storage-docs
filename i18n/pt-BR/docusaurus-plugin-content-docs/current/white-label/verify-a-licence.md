---
title: "Verificar uma licença white-label do Strata Storage"
sidebar_label: "Verificar uma licença"
sidebar_position: 5
topics: [white-label, licensing, verification]
last_update:
  date: 2026-11-14
description: "Verifique uma licença white-label do Strata Storage pela chave, pelo domínio da documentação que a publica ou em um site licenciado, no nosso serviço."
---

# Verificar uma licença

Qualquer pessoa pode verificar uma licença na [página de verificação](https://stratastorage.aoneahsan.com/verify-license). A verificação é feita pelo nosso serviço de licenças.

## Pela chave {#by-key}

Cole a chave. Ela começa com `STRATASTORAGE-WL-` e está no e-mail de licença e no certificado de quem comprou. A resposta mostra o cliente, os domínios, o status e a data até a qual as versões estão incluídas.

## Pelo domínio {#by-domain}

Digite o domínio do site de documentação do pacote. Um site de documentação licenciado publica este arquivo:

```text
/.well-known/stratastorage-white-label-license.json
```

A verificação lê esse arquivo e confirma que a chave indicada pertence àquele domínio.

## Em um site de documentação licenciado {#on-a-licensed-docs-site}

Uma documentação feita para uma licença leva a chave dela. Quando é aberta em um domínio que a licença não cobre, ou quando a licença foi revogada, a página mostra um aviso de que a licença não está ativa, com um link para a página de verificação. Se a verificação não consegue acessar o nosso serviço, a documentação abre normalmente.
