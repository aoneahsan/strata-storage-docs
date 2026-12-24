---
description: "用 Strata Storage 保留登录界面的状态，而会话凭据和授权由服务器掌管：基本流程、会话状态和值得遵循的做法。"
---

# 用户认证示例

Strata Storage 保存客户端的键值数据。它不认证用户、不发放会话，也不执行服务器授权。这些工作必须由宿主应用完成。对于浏览器应用，请把会话凭据放在由服务器发出的 `HttpOnly` cookie 中；JavaScript 和 Strata 的 cookie 适配器都无法创建它。

## 基本认证流程 {#basic-authentication-flow}

下面的端点属于示例中的宿主应用，不属于 Strata Storage。服务器校验凭据，设置或清除自己的会话 cookie，并且只向浏览器返回不含机密的账户数据。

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

界面偏好只是为了方便的值，不能证明某人已经登录。请在启动时读取服务器会话，并在每个受保护的服务器路由上执行访问控制。

## 会话状态 {#session-state}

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

如果应用用 Capacitor 原生存储保存本地凭据，请先注册原生适配器，并在真机上验证 `secure` 的读取路径。`secure` 适配器不是服务器认证系统，也不通过 `StorageOptions` 提供生物识别要求。

## 安全最佳实践 {#security-best-practices}

- 登录、退出登录、角色和账户删除，都以服务器为准。
- 不要仅仅因为值可以加密，就把访问令牌或刷新令牌存进 `localStorage`、`sessionStorage` 或由 JavaScript 写入的 cookie。
- 把 Strata 的值发送给服务器时，请当作不可信的输入。
- 服务器确认退出登录之后，清除临时的账户界面数据。
- 用宿主应用真实的会话 API 测试过期和恢复。

## 另请参阅 {#see-also}

- [会话状态模式](../guides/patterns/sessions.md)
- [Secure 适配器](../api/adapters/capacitor/secure.md)
- [加密指南](../guides/features/encryption.md)
