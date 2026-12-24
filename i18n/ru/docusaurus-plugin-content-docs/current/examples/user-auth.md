---
description: "Состояние интерфейса после входа — в Strata Storage, а сессия и права — на сервере: основной сценарий, состояние сессии и рекомендации по безопасности."
---

# Пример аутентификации пользователя

Strata Storage хранит клиентские данные «ключ — значение». Он не аутентифицирует пользователя, не выдаёт сессию и не проверяет права на сервере. Это работа вашего приложения. В браузерном приложении держите учётные данные сессии в cookie `HttpOnly`, выданной сервером; JavaScript и адаптер cookie в Strata создать такую не могут.

## Основной сценарий аутентификации {#basic-authentication-flow}

Адреса ниже принадлежат приложению из примера, а не Strata Storage. Сервер проверяет учётные данные, ставит или удаляет свою cookie сессии и возвращает браузеру только несекретные данные аккаунта.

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

Настройка интерфейса хранится для удобства и не доказывает, что человек вошёл. При запуске читайте сессию с сервера и проверяйте доступ на каждом защищённом маршруте сервера.

## Состояние сессии {#session-state}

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

Если приложение держит локальные учётные данные в нативном хранилище Capacitor, сначала зарегистрируйте нативные адаптеры и проверьте путь чтения `secure` на устройстве. Адаптер `secure` — не серверная система аутентификации, и потребовать биометрию через `StorageOptions` нельзя.

## Рекомендации по безопасности {#security-best-practices}

- Пусть вход, выход, роли и удаление аккаунта решает сервер.
- Не храните токен доступа или обновления в `localStorage`, `sessionStorage` или cookie, записанной из JavaScript, только потому, что значение можно зашифровать.
- Считайте значения Strata недоверенными данными, когда отправляете их на сервер.
- Удаляйте временные данные интерфейса аккаунта после того, как сервер подтвердит выход.
- Проверьте истечение и восстановление с настоящим API сессий вашего приложения.

## См. также {#see-also}

- [Приёмы для состояния сессии](../guides/patterns/sessions.md)
- [Адаптер Secure](../api/adapters/capacitor/secure.md)
- [Руководство по шифрованию](../guides/features/encryption.md)
