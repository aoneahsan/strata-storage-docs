---
description: "Guarde no Strata Storage o estado da interface de login enquanto o servidor cuida da credencial e da autorização: fluxo básico, sessão e boas práticas."
---

# Exemplo de autenticação de usuários

O Strata Storage guarda dados de chave e valor no cliente. Ele não autentica um usuário, não emite uma sessão nem impõe a autorização do servidor. Esse trabalho é do seu app. Em um app de navegador, mantenha a credencial de sessão em um cookie `HttpOnly` emitido pelo servidor; nem o JavaScript nem o adaptador de cookies do Strata conseguem criar um.

## Fluxo básico de autenticação {#basic-authentication-flow}

Os endpoints a seguir pertencem ao app de exemplo, não ao Strata Storage. O servidor valida as credenciais, define ou apaga o cookie de sessão e retorna ao navegador só dados da conta que não são secretos.

```typescript
import { defineStorage } from 'strata-storage';

const uiStorage = defineStorage({
  namespace: 'account-ui',
  defaultStorages: ['sessionStorage', 'memory'],
});

async function signIn(email: string, password: string) {
  const response = await fetch('/api/session', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error('Sign-in failed');

  const account = await response.json();
  await uiStorage.set('lastAccountView', account.defaultView, {
    storage: 'sessionStorage',
  });
  return account;
}

async function signOut() {
  const response = await fetch('/api/session', {
    method: 'DELETE',
    credentials: 'include',
  });
  if (!response.ok) throw new Error('Sign-out failed');
  await uiStorage.clear({ storage: 'sessionStorage' });
}
```

A preferência de interface é um valor de conveniência, não prova de que alguém está conectado. Leia a sessão do servidor ao iniciar e imponha o acesso em cada rota protegida do servidor.

## Estado da sessão {#session-state}

```typescript
async function loadAccount() {
  const response = await fetch('/api/session', {
    credentials: 'include',
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Could not load the session');
  return response.json();
}
```

Se o app usa o armazenamento nativo do Capacitor para uma credencial local, registre antes os adaptadores nativos e verifique em um dispositivo o caminho de leitura de `secure`. O adaptador `secure` não é um sistema de autenticação do servidor e não expõe uma exigência biométrica em `StorageOptions`.

## Boas práticas de segurança {#security-best-practices}

- Faça do servidor a autoridade para login, logout, papéis e exclusão de conta.
- Não armazene um token de acesso ou de renovação em `localStorage`, `sessionStorage` ou em um cookie gravado por JavaScript só porque o valor pode ser criptografado.
- Trate os valores do Strata como entrada não confiável ao enviá-los a um servidor.
- Apague os dados temporários da interface da conta depois que o servidor confirmar o logout.
- Teste a expiração e a recuperação com a API de sessão real do seu app.

## Veja também {#see-also}

- [Padrões de estado da sessão](../guides/patterns/sessions.md)
- [Adaptador secure](../api/adapters/capacitor/secure.md)
- [Guia de criptografia](../guides/features/encryption.md)
