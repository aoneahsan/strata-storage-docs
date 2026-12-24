---
description: "Strata Storage no navegador: comece com uma instância pronta, acompanhe mudanças entre abas, use ao lado de service workers e trate cota e persistência."
---

# Guia da plataforma web

Os adaptadores de navegador do Strata Storage oferecem uma só API de chave e valor sobre vários armazenamentos do navegador. O adaptador escolhido continua determinando a persistência, a cota e a disponibilidade.

## Começar com uma instância pronta para o navegador {#start-with-a-browser-ready-instance}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` registra memory, localStorage, sessionStorage, IndexedDB, cookies e o adaptador Cache. Ela se inicializa sob demanda. Sem uma opção `storage` explícita, o Strata percorre `defaultStorages` em ordem e usa o primeiro adaptador registrado e disponível; não mede nem escolhe o armazenamento mais rápido.

Para escolher um armazenamento de propósito:

```typescript
await storage.set('setting', 'dark', { storage: 'localStorage' });
await storage.set('temporary', 'editing', { storage: 'memory' });
await storage.set('draft', { title: 'First pass' }, {
  storage: ['indexedDB', 'localStorage'],
});
```

A disponibilidade e a cota do armazenamento web dependem do navegador, dos ajustes de armazenamento, do modo de navegação e do dispositivo. Teste em cada navegador de destino e confira a leitura depois de recarregar. Veja no [mapa dos adaptadores](../../api/adapters/README.md) o que cada um armazena.

## Mudanças entre abas {#cross-tab-changes}

```typescript
const sharedStorage = defineStorage({ sync: { enabled: true } });
const unsubscribe = sharedStorage.subscribe(change => {
  if (change.source === 'remote') {
    // Refresh the affected view from storage.
  }
});

// Call unsubscribe() when this view is removed.
```

Os avisos entre abas não tornam uma gravação atômica entre elas. Use um servidor ou um protocolo coordenado para operações que não podem ser duplicadas.

## Service workers {#service-workers}

O adaptador Cache do Strata exige `window` e serve para dados de chave e valor serializáveis em JSON em páginas do navegador. Ele não é a interface de cache de requisições e respostas dentro de um service worker. Nesse escopo, use a Cache API do navegador para a estrutura do app ou para respostas HTTP:

```javascript
// In a service worker
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open('app-shell-v1');
    await cache.add('/index.html');
  })());
});
```

Escolha uma versão de cache e uma política de atualização para o seu app. O exemplo mostra só a instalação; não oferece uma alternativa off-line nem um fluxo de atualização.

## Cota e armazenamento persistente {#quota-and-persistent-storage}

```typescript
if (navigator.storage?.estimate) {
  const estimate = await navigator.storage.estimate();
  // Inspect estimate.usage and estimate.quota for this browser.
}
```

`navigator.storage.persist()` é um pedido de permissão ao navegador, não uma garantia de que o IndexedDB ou os dados do Cache sobrevivam a toda ação do usuário. Trate as falhas de gravação e mantenha um caminho de recuperação para os dados que importam.

Para uma fila de gravações no app, veja o [exemplo de suporte off-line](../../examples/offline-support.md). O servidor deve eliminar as operações reenviadas em duplicidade.
