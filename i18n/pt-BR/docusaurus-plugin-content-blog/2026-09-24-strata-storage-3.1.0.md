---
slug: strata-storage-3-1-0
title: "Strata Storage 3.1.0"
date: 2026-09-24
description: "O Strata Storage 3.1.0 adiciona importRawSync, que adota uma entrada alheia de localStorage ou sessionStorage no formato do Strata, além de correções."
---

importRawSync adota uma entrada alheia de localStorage ou sessionStorage; as chaves de sessionStorage voltam a ter prefixo (ISSUE-13).

<!-- truncate -->

## Adicionado {#added}

- **`importRawSync(rawKey, key, options)`**: adota UMA entrada alheia de `localStorage` / `sessionStorage`, indicada pela chave física exata, em uma chave do Strata, e exclui a original. É o caminho de migração para dados gravados por outra coisa que não esta biblioteca (um store zustand anterior ao Strata, um `setItem` direto), que os caminhos implícitos nunca adotam, de propósito. A string bruta é mantida como está; um valor já existente em `key` prevalece, e nada é movido. Descoberto ao levar para o Strata os 22 stores zustand do ZTools.

## Corrigido {#fixed}

- **As chaves de `sessionStorage` não tinham prefixo** (ISSUE-13). A 3.0.0 documentava as duas áreas web como gravadas sob `strata:`, mas o construtor de `SessionStorageAdapter` definia o prefixo como `''` por padrão, sobrescrevendo o valor compartilhado. Agora ele usa `DEFAULT_WEB_KEY_PREFIX`; as chaves existentes com envelope e sem prefixo migram sozinhas na leitura.

Histórico completo: [o registro de alterações](/reference/changelog). Instalação: `yarn add strata-storage@3.1.0`.

A [referência de `importRawSync()`](/api/core/strata#importrawsync) traz a assinatura, o valor de retorno e os casos em que ela retorna `null`.
