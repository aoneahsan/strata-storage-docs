---
description: "Compare os adaptadores do Strata Storage: onde cada um guarda os valores, qual plataforma consegue lê-los e os limites a conferir antes de escolher um."
---

# Adaptadores de armazenamento

O Strata Storage oferece as mesmas operações de chave e valor sobre armazenamentos diferentes. O adaptador escolhido determina onde os valores ficam e qual plataforma consegue lê-los.

## Mapa dos adaptadores {#adapter-map}

| Adaptador | Onde roda | O que armazena | Configuração |
|---|---|---|---|
| [Memory](./web/memory.md) | Ambiente JavaScript | Valores temporários, apagados ao recarregar | Incluído no conjunto web padrão |
| [LocalStorage](./web/localstorage.md) | Página do navegador | Valores persistentes de uma origem | Incluído no conjunto web padrão |
| [SessionStorage](./web/sessionstorage.md) | Página do navegador | Valores da sessão de uma aba | Incluído no conjunto web padrão |
| [IndexedDB](./web/indexeddb.md) | Página do navegador | Dados de chave e valor persistentes | Incluído no conjunto web padrão |
| [Cookies](./web/cookies.md) | Página do navegador | Valores pequenos em cookies do navegador | Incluído no conjunto web padrão |
| [Cache](./web/cache.md) | Página do navegador | Dados de chave e valor serializáveis em JSON, sobre a Cache API | Incluído no conjunto web padrão |
| [URL](./web/url.md) | Página do navegador | Estado de interface pequeno e compartilhável, na query ou no hash | Registre `URLAdapter` explicitamente |
| [Preferences](./capacitor/preferences.md) | Capacitor iOS/Android | Preferências nativas do app | Registre os adaptadores Capacitor |
| [Secure](./capacitor/secure.md) | Capacitor iOS/Android | Valores pelo Keychain ou pela criptografia do Android Keystore | Registre os adaptadores Capacitor |
| [SQLite](./capacitor/sqlite.md) | Capacitor iOS/Android | Dados de chave e valor em SQLite nativo | Registre os adaptadores Capacitor |
| [Filesystem](./capacitor/filesystem.md) | Capacitor iOS/Android | Um arquivo JSON por chave | Registre os adaptadores Capacitor |

A cota do navegador, os limites do armazenamento nativo e a latência variam conforme o navegador, o dispositivo, o tamanho dos dados e a operação. A tabela não promete capacidade nem desempenho. Teste o caminho de leitura em cada plataforma que você publica; para os adaptadores nativos, a [verificação em dispositivo](../../guides/platforms/device-verification.md) continua obrigatória.

## Escolher um adaptador {#choose-an-adapter}

`defineStorage()` registra o conjunto padrão do navegador e se inicializa na primeira operação. Sem uma opção `storage` explícita, o Strata tenta os `defaultStorages` configurados, na ordem, e usa o primeiro adaptador registrado e disponível. Ele não classifica adaptadores por velocidade, confiabilidade ou capacidade.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'Working copy' });
const draft = await storage.get<{ title: string }>('draft');
```

Para usar um adaptador específico, informe o nome dele. Uma lista de alternativas é tentada na ordem que você definir:

```typescript
await storage.set('draft', { title: 'Working copy' }, { storage: 'indexedDB' });
await storage.set('session-note', 'editing', {
  storage: ['sessionStorage', 'memory'],
});
```

Registre os adaptadores nativos antes de escolher `preferences`, `secure`, `sqlite` ou `filesystem`:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const nativeStorage = defineStorage();
await registerCapacitorAdapters(nativeStorage);
await nativeStorage.set('device-setting', 'on', { storage: 'preferences' });
```

O exemplo nativo precisa de um ambiente Capacitor e de verificação em dispositivo. O adaptador Secure usa os recursos da plataforma, mas as opções públicas do Strata não pedem autenticação biométrica nem prometem chaves protegidas por hardware. Não trate um teste no navegador como prova do comportamento nativo.

## Limites das capacidades {#capability-boundary}

A API do Strata expõe operações de chave e valor. Os adaptadores IndexedDB e SQLite usam seus sistemas de armazenamento, mas o Strata não expõe transações, índices nem SQL direto por `storage`. Use uma API da plataforma quando precisar desses recursos. O adaptador Cache armazena valores serializáveis, não objetos `Request`/`Response` nem caches de requisições de service worker; para isso, use direto a Cache API do navegador.

`storage.getCapabilities(name)` informa as capacidades declaradas de um adaptador depois que ele é registrado. Elas descrevem a interface do adaptador; não substituem uma verificação de disponibilidade em execução nem um teste de leitura, gravação e leitura.

Para implementar e registrar um adaptador próprio, siga o [guia de adaptadores personalizados](../../guides/advanced/custom-adapters.md). Para os adaptadores Firebase opcionais, siga o [guia do Firebase](../../guides/platforms/firebase.md) e escolha-os explicitamente depois da configuração.
