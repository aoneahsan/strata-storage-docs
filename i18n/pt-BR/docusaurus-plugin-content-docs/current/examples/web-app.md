---
description: "Strata Storage em apps web: página única, PWA, app off-line, site de várias páginas, loja e painel, enquanto o servidor cuida de autenticação e pagamentos."
---

# Exemplos de aplicações web

Estes exemplos usam o Strata Storage para estado de chave e valor no cliente. O servidor continua dono da autenticação, dos pagamentos e dos registros compartilhados.

## Aplicação de página única (SPA) {#single-page-application-spa}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'my-web-app',
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft:123', { title: 'First pass' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

Mantenha as decisões de acesso no servidor. Um valor armazenado localmente não prova que o usuário está conectado.

## Progressive Web App (PWA) {#progressive-web-app-pwa}

O adaptador Cache atual do Strata exige um `window` de navegador, então não está disponível dentro de um service worker. Use diretamente a Cache API do navegador no worker para o cache de requisições e respostas, e o Strata na página para os dados do app.

```typescript
// In the page, not the service worker:
const storage = defineStorage({ namespace: 'pwa-drafts' });
await storage.set('draft', draft, { storage: 'indexedDB' });
```

## App que funciona primeiro off-line {#offline-first-app}

```typescript
async function loadDraft(id: string) {
  const cached = await storage.get(`draft:${id}`, {
    storage: 'indexedDB',
  });
  if (!navigator.onLine) return cached;

  const response = await fetch(`/api/drafts/${encodeURIComponent(id)}`);
  if (!response.ok) return cached;
  const current = await response.json();
  await storage.set(`draft:${id}`, current, { storage: 'indexedDB' });
  return current;
}
```

Esta é uma leitura em cache. Gravações off-line precisam de uma fila que pertença ao app, identificadores de operação estáveis e idempotência no servidor; colocar um rascunho em cache não o sincroniza depois.

## Aplicação de várias páginas {#multi-page-application}

```typescript
const storage = defineStorage({ namespace: 'site-preferences' });
await storage.set('theme', 'dark', { storage: 'localStorage' });
```

As páginas da mesma origem podem ler a preferência pelo mesmo namespace. O prefixo físico `strata:` é aplicado por padrão às áreas compartilhadas de armazenamento web.

## Exemplo de loja on-line {#e-commerce-example}

Um rascunho do carrinho pode ficar local até a pessoa entrar na conta ou finalizar a compra:

```typescript
const storage = defineStorage({ namespace: 'cart-draft' });
await storage.set('items', cartItems, { storage: 'localStorage' });
```

O servidor deve recalcular preço, estoque, descontos e estado do pagamento. Nunca use o total de um carrinho local como o valor a cobrar.

## Aplicação de painel {#dashboard-application}

```typescript
const storage = defineStorage({
  namespace: 'dashboard-ui',
  sync: { enabled: true, storages: ['localStorage'] },
});

await storage.set('layout', layout, { storage: 'localStorage' });
```

`sync` é uma configuração da instância, não uma opção de uma chamada `set()`. O servidor continua sendo a fonte da verdade para os dados do painel compartilhados entre usuários.

## Otimização de desempenho {#performance-optimization}

Use o Strata para dados, não para JavaScript executável. Carregue os módulos pelo caminho normal de importação do navegador e coloque em cache só resultados serializáveis, quando isso for útil:

```typescript
const module = await import('./report-view.js');
const result = module.calculate(reportInput);
await storage.set('report-summary', result, {
  storage: 'indexedDB',
  ttl: 300_000,
});
```

## Veja também {#see-also}

- [Exemplo com Capacitor](./capacitor-app.md)
- [Guia da plataforma web](../guides/platforms/web.md)
- [Padrões de estado da sessão](../guides/patterns/sessions.md)
