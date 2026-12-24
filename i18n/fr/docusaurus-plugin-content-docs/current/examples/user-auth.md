---
description: "Gardez l’état d’interface de la connexion dans Strata Storage, pendant que le serveur détient la session et les autorisations : le parcours de base."
---

# Exemple d’authentification des utilisateurs

Strata Storage contient des données clé-valeur côté client. Il n’authentifie pas un utilisateur, n’émet pas de session et n’applique pas les autorisations du serveur. C’est le travail de l’application hôte. Pour une application web, gardez l’identifiant de session dans un cookie `HttpOnly` émis par le serveur ; ni JavaScript ni l’adaptateur de cookies de Strata ne peuvent en créer.

## Parcours d’authentification de base {#basic-authentication-flow}

Les points d’accès suivants appartiennent à l’application hôte de l’exemple, pas à Strata Storage. Le serveur valide les identifiants, crée ou efface son cookie de session, et ne renvoie au navigateur que des données de compte sans secret.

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

La préférence d’interface est une valeur de confort, pas la preuve qu’une personne est connectée. Lisez la session du serveur au démarrage et contrôlez l’accès sur chaque route serveur protégée.

## État de la session {#session-state}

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

Si l’application utilise le stockage natif de Capacitor pour un identifiant local, enregistrez d’abord les adaptateurs natifs et vérifiez la lecture `secure` sur un appareil. L’adaptateur `secure` n’est pas un système d’authentification serveur et n’expose pas d’exigence biométrique dans `StorageOptions`.

## Bonnes pratiques de sécurité {#security-best-practices}

- Faites du serveur l’autorité pour la connexion, la déconnexion, les rôles et la suppression du compte.
- Ne stockez pas de jeton d’accès ou de rafraîchissement dans `localStorage`, `sessionStorage` ou un cookie écrit en JavaScript juste parce que la valeur peut être chiffrée.
- Traitez les valeurs Strata comme des entrées non fiables quand vous les envoyez à un serveur.
- Effacez les données de compte temporaires de l’interface une fois la déconnexion confirmée par le serveur.
- Testez l’expiration et la récupération avec la vraie API de session de l’application hôte.

## Voir aussi {#see-also}

- [Modèles d’état de session](../guides/patterns/sessions.md)
- [Adaptateur secure](../api/adapters/capacitor/secure.md)
- [Guide du chiffrement](../guides/features/encryption.md)
