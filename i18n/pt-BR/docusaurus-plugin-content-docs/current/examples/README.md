---
description: "Exemplos do Strata Storage por necessidade: chamadas básicas, recursos como criptografia e TTL, plataformas web e nativas, frameworks e casos reais."
---

# Exemplos do Strata Storage

Esta pasta reúne exemplos práticos de uso do Strata Storage em várias situações.

## Exemplos básicos {#basic-examples}

- [Uso básico](./basic-usage.md) - Operações get/set simples
- [Configuração](./configuration.md) - Várias opções de configuração
- [Tratamento de erros](./error-handling.md) - Tratar erros de armazenamento

## Exemplos por recurso {#feature-examples}

- [Criptografia](./encryption.md) - Armazenamento seguro de dados
- [Compressão](./compression.md) - Exemplos de compressão de dados
- [TTL e expiração](./ttl-expiration.md) - Dados que expiram sozinhos
- [Sincronização entre abas](./cross-tab-sync.md) - Sincronizar várias abas
- [Consultas](./queries.md) - Consultas avançadas
- [Migrações](./migrations.md) - Exemplos de migração de dados

## Exemplos por plataforma {#platform-examples}

- [Aplicação web](./web-app.md) - Uso no navegador
- [React Native](./react-native.md) - Limite de suporte do pacote e alternativas
- [App Capacitor](./capacitor-app.md) - Uso do plugin Capacitor
- [App Ionic](./ionic-app.md) - Integração com o Ionic

## Exemplos por framework {#framework-examples}

- [Hooks do React](./react-hooks.md) - Usar a integração com React
- [Composables do Vue](./vue-composables.md) - Integração com Vue 3
- [Serviços do Angular](./angular-services.md) - Integração com Angular

## Exemplos avançados {#advanced-examples}

- [Vários armazenamentos](./multi-storage.md) - Usar vários tipos de armazenamento
- [Otimização de desempenho](./performance.md) - Ganhar velocidade
- [Suporte off-line](./offline-support.md) - Criar apps que funcionam primeiro off-line
- [Sincronização de dados](./data-sync.md) - Sincronizar com o servidor

## Exemplos reais {#real-world-examples}

- [Autenticação de usuários](./user-auth.md) - Sessões do servidor e estado local da interface
- [Carrinho de compras](./shopping-cart.md) - Gestão do carrinho em uma loja on-line
- [Persistência de formulários](./form-persistence.md) - Salvar o andamento de um formulário
- [Gestão de cache](./cache-management.md) - Cache de respostas de API
- [Eventos de analytics](./analytics.md) - Armazenar dados de analytics

## Executar os exemplos {#running-examples}

Algumas páginas trazem trechos completos; outras mostram uma parte do fluxo de um app e precisam dos seus dados, do seu servidor ou do seu framework. Comece pela gravação e leitura já verificadas no navegador:

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', 'First pass');
const draft = await storage.get<string>('draft');
```

Para um app completo, veja o [app de demonstração](https://github.com/aoneahsan/strata-storage/tree/main/example-apps/demo-app) no repositório.
