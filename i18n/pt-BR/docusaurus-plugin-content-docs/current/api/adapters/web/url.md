---
title: "Adaptador URL para estado de interface compartilhável"
sidebar_label: "Adaptador URL"
description: "Guarde na URL o estado de interface compartilhável com o adaptador url do Strata Storage: modo query ou hash, reação à navegação, opções e quando usar."
---
# Adaptador URL

Guarda o estado na URL da página: um estado de interface que se compartilha, se salva nos favoritos e sobrevive a um recarregamento.

## Visão geral {#overview}

O adaptador URL (`URLAdapter`, tipo de armazenamento `'url'`) armazena cada chave como um parâmetro da URL, na query string (`?strata.tab=pending`) ou no fragmento hash (`#strata.tab=pending`). Ele foi feito para estado de interface pequeno e serializável, que deve sobreviver a um recarregamento e à navegação: aba ativa, filtros, paginação, item selecionado. Adicionado na `2.5.0`.

O acesso à URL é síncrono por natureza, então este adaptador funciona com a [API síncrona](../../core/strata.md#synchronous-api). Ele também escuta `popstate` (modo query) ou `hashchange` (modo hash); assim, voltar, avançar e editar a URL à mão avisam os assinantes como mudanças `'remote'`.

### Capacidades {#capabilities}

| Recurso | Suporte |
|---------|---------|
| Persistência | ❌ Não (dura só enquanto durar a URL) |
| Síncrono | ✅ Sim |
| Observável | ✅ Sim (`popstate` / `hashchange`) |
| Pesquisável | ✅ Sim (varrendo as chaves) |
| Iterável | ✅ Sim |
| Capacidade | ~2 KB de espaço prático na URL |
| Entre abas | ❌ Não |
| Criptografado | ❌ Não |
| Suporte a transações | ❌ Não |

## Uso {#usage}

O adaptador URL não faz parte do conjunto web padrão; registre-o explicitamente:

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

const storage = defineStorage();
storage.registerAdapter(new URLAdapter());

// Write (no await needed — URL access is synchronous)
storage.setSync('tab', 'pending', { storage: 'url' });
storage.setSync('page', 3, { storage: 'url' });

// Read it back, e.g. on reload
const tab = storage.getSync<string>('tab', { storage: 'url' });

// The async API works too and delegates to the synchronous core
await storage.set('q', 'invoices', { storage: 'url' });
```

## Configuração {#configuration}

Configure o adaptador diretamente antes de registrá-lo. `StrataConfig.adapters` não tem um campo `url`.

```typescript
import { URLAdapter } from 'strata-storage';

const storage = defineStorage();
const url = new URLAdapter();
url.configure({ mode: 'hash', history: 'push' });
storage.registerAdapter(url);
```

### Opções de configuração {#configuration-options}

| Opção | Tipo | Padrão | Significado |
|--------|------|---------|---------|
| `mode` | `'query'` \| `'hash'` | `'query'` | Guarda os parâmetros na query string ou no fragmento hash. |
| `prefix` | `string` | `'strata.'` | Prefixo em cada nome de parâmetro, para não colidir com os seus próprios parâmetros. |
| `history` | `'push'` \| `'replace'` | `'replace'` | Adiciona uma entrada ao histórico do navegador a cada gravação ou substitui a atual. |
| `maxLength` | `number` | `2000` | Limite de aviso (em caracteres) para o tamanho total da URL. |

## Recursos {#features}

### Reagir à navegação {#reacting-to-navigation}

O adaptador emite eventos de mudança quando a URL muda fora do seu código: voltar ou avançar no navegador, ou um usuário editando a barra de endereço. Assine para reagir a essas mudanças:

```typescript
storage.subscribe((change) => {
  if (change.key === 'tab') applyTab(change.newValue);
}, { storage: 'url' });
```

### Modo query ou modo hash {#query-vs-hash-mode}

O modo query (`?strata.tab=...`) é enviado ao servidor em cada navegação e funciona bem para um estado que o SSR precise ler. O modo hash (`#strata.tab=...`) mantém o estado todo no cliente: o fragmento nunca é enviado ao servidor.

```typescript
import { defineStorage, URLAdapter } from 'strata-storage';

// Choose one mode for an instance. Query is the default.
const queryStorage = defineStorage();
queryStorage.registerAdapter(new URLAdapter());

// For fragment state, configure a separate adapter before registration.
const hashStorage = defineStorage();
const hashAdapter = new URLAdapter();
hashAdapter.configure({ mode: 'hash' });
hashStorage.registerAdapter(hashAdapter);
```

## Casos de uso {#use-cases}

### 1. Filtros de lista compartilháveis {#1-shareable-list-filters}

```typescript
function applyFilter(status: string, page: number) {
  storage.setSync('status', status, { storage: 'url' });
  storage.setSync('page', page, { storage: 'url' });
}

// On load, restore the filters from the URL so a shared link reproduces the view
const status = storage.getSync<string>('status', { storage: 'url' }) ?? 'all';
const page = storage.getSync<number>('page', { storage: 'url' }) ?? 1;
```

### 2. Aba ativa que sobrevive ao recarregar {#2-active-tab-that-survives-reload}

```typescript
function selectTab(tab: string) {
  storage.setSync('tab', tab, { storage: 'url' });
}

window.addEventListener('load', () => {
  selectTab(storage.getSync<string>('tab', { storage: 'url' }) ?? 'overview');
});
```

## Limitações {#limitations}

Documentadas com franqueza, para você escolher o armazenamento certo:

- **Limite de tamanho.** URLs têm limites práticos (~2000 caracteres em alguns navegadores e servidores). Este adaptador é para estado pequeno, simples e serializável, não para dados em volume. Gravações acima de `maxLength` ainda são feitas, mas geram um aviso de debug sugerindo outro armazenamento.
- **Visível para o servidor.** No modo `'query'`, os dados são enviados ao servidor em cada navegação e aparecem nos logs de servidor, proxy e referrer. Use o modo `'hash'` para estado só do cliente. Nunca guarde segredos na URL, em nenhum dos modos.
- **Só no navegador.** Fora de um navegador (SSR/Node), `isAvailable()` retorna `false` e o adaptador é ignorado.
- **Não durável.** O estado dura só enquanto a URL durar. Não é armazenamento persistente; combine com `localStorage`/IndexedDB se o valor precisar viver mais que a URL.
- **Sem criptografia nem compressão.** Como em todos os armazenamentos, encrypt e compress exigem o caminho assíncrono; no adaptador URL, de todo modo, guardar valores grandes ou sensíveis não é recomendado.

## Veja também {#see-also}

- [Visão geral dos adaptadores](../README.md)
- [API síncrona](../../core/strata.md#synchronous-api): ler e gravar a URL sem `await`
- [Adaptador LocalStorage](./localstorage.md): armazenamento durável só no cliente
- [Adaptador Cookie](./cookies.md): armazenamento pequeno que o servidor pode ler
