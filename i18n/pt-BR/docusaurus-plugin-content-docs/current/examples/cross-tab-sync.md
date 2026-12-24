---
description: "Mantenha um tema atualizado entre abas com os eventos de mudança do Strata Storage. Um aviso não torna as gravações atômicas nem sincroniza uma sessão."
---

# Exemplos de mudanças entre abas

O Strata pode avisar outra aba do navegador sobre uma mudança em um adaptador compartilhado compatível. Um aviso ajuda uma tela a se atualizar; não torna atômicas duas gravações simultâneas nem sincroniza uma sessão com login.

## Manter o tema atualizado na tela {#keep-a-theme-view-current}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: { enabled: true, storages: ['localStorage'] },
});

async function applySavedTheme(): Promise<void> {
  const theme = await storage.get<'light' | 'dark'>('theme', {
    storage: 'localStorage',
  });
  document.documentElement.dataset.theme = theme ?? 'light';
}

const unsubscribe = storage.subscribe(change => {
  if (change.key === 'theme' && change.source === 'remote') {
    void applySavedTheme();
  }
});

await applySavedTheme();
await storage.set('theme', 'dark', { storage: 'localStorage' });
// Call unsubscribe() when this view is removed.
```

Uma aba que recebe um evento remoto lê o valor de novo; o evento em si não é um registro durável. Teste duas abas reais e um recarregamento no navegador de destino.

## Limite da autenticação {#authentication-boundary}

Deixe as credenciais e a validade da sessão com o seu servidor ou provedor de identidade. Não coloque um token de autenticação no `localStorage` nem o transmita pelo Strata. Para uma sessão já mantida pelo servidor, você pode publicar um aviso sem segredo e verificar de novo com o servidor nas outras abas:

```typescript
const stopSessionHints = storage.subscribe(change => {
  if (change.key === 'session-check' && change.source === 'remote') {
    void refreshSessionFromServer();
  }
});

await storage.set('session-check', Date.now(), {
  storage: 'localStorage',
});
// Call stopSessionHints() when this view is removed.
```

O aviso não conecta nem desconecta uma aba. Só a resposta do servidor determina o estado da sessão.

## Limites {#limits}

- A memória é local de uma página ou processo, então não serve de transporte entre abas.
- Uma assinatura deve ser cancelada quando quem a criou for removido.
- Várias abas que mudam um mesmo valor ainda podem competir entre si. Use uma operação no servidor ou outro protocolo coordenado quando a ordem e a unicidade importam.
- `StorageOptions` não tem uma chave `syncEnabled` por chamada. Configure a sincronização na instância e escolha os adaptadores de propósito.

Veja a [referência de sincronização](../api/features/sync.md) para as opções de configuração.
