---
description: "Stockez de petites valeurs non sensibles dans les cookies avec l’adaptateur cookies, et pourquoi ils conviennent à peu de données : chaque requête les porte."
---

# Adaptateur Cookie

Stockez de petites valeurs non sensibles dans les cookies du navigateur.

:::info Zone de stockage partagée
L’adaptateur utilise par défaut le préfixe `strata_` pour les noms de cookie. Il ne liste et n’efface que les valeurs écrites dans l’enveloppe de Strata. Voir [à qui appartiennent les clés](../../../configuration.md#key-ownership).
:::

## Mise en place {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cookies: { secure: true, sameSite: 'lax' } },
});

await storage.set('language', 'en', {
  storage: 'cookies',
  ttl: 86_400_000,
});
const language = await storage.get<string>('language', { storage: 'cookies' });
```

`StrataConfig.adapters.cookies` accepte `secure` et `sameSite` (`'strict'`, `'lax'` ou `'none'`). Ce sont des réglages de l’instance, pas des options à passer à `set()` ou `get()`. La taille d’un cookie est limitée par le navigateur ; cet adaptateur indique une limite de 4 Ko par cookie.

Pour définir un domaine ou un chemin, créez et enregistrez un `CookieAdapter` directement :

```typescript
import { Strata, CookieAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['cookies'] });
storage.registerAdapter(new CookieAdapter('strata_', {
  domain: '.example.com',
  path: '/',
  secure: true,
  sameSite: 'lax',
}));
await storage.initialize();
```

Un cookie écrit en JavaScript ne peut pas être `HttpOnly` : ne stockez donc pas de secrets de session avec cet adaptateur. Si un serveur a besoin d’un cookie de session `HttpOnly`, il doit envoyer lui-même l’en-tête `Set-Cookie`.

## Voir aussi {#see-also}

- [Adaptateurs de stockage](../README.md)
- [Configuration](../../../configuration.md)
- [Exemple d’authentification des utilisateurs](../../../examples/user-auth.md)
