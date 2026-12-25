---
title: "Modèles d’état de session"
topics: [session, ttl, web]
description: "Gardez un état de session côté client avec Strata Storage, par onglet ou entre rechargements, effacez-le à la déconnexion ; l’accès reste au serveur."
---

# Modèles d’état de session

Strata Storage peut garder un **état côté client** pour un onglet ou d’un rechargement à l’autre. Il ne crée, ne valide, ne révoque et ne synchronise aucune session d’authentification serveur. Gardez l’authentification et les autorisations sur le serveur ; émettez-y un cookie `HttpOnly` si l’application a besoin d’un identifiant de session pour le navigateur.

## État propre à un onglet {#tab-scoped-state}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'checkout-draft',
  defaultStorages: ['sessionStorage', 'memory'],
});

await storage.set('step', 2, {
  storage: 'sessionStorage',
  ttl: 1_800_000,
});
const step = await storage.get<number>('step', {
  storage: 'sessionStorage',
});
```

`sessionStorage` survit à un rechargement dans le même onglet, mais reste propre à cet onglet. Si vous voulez un état qui survit à la fermeture de l’onglet, choisissez explicitement `localStorage` ou `indexedDB` et tenez compte de cette conservation plus longue.

## Nettoyage à la déconnexion {#sign-out-cleanup}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'sessionStorage' });
for (const key of keys) {
  await storage.remove(key, { storage: 'sessionStorage' });
}
```

Effacez l’état de l’application à la déconnexion, une fois que le serveur a mis fin à la session d’authentification. `clear({ storage: 'sessionStorage', prefix: 'draft:' })` est aussi possible quand tout l’ensemble visé appartient à cette instance.

## État natif {#native-state}

Une application Capacitor peut choisir `secure` pour une valeur locale sensible après avoir appelé `registerCapacitorAdapters(storage)`. Le `StorageOptions` public n’a ni demande biométrique ni option d’accessibilité du Keychain ; les guides [iOS](../platforms/ios.md) et [Android](../platforms/android.md) décrivent ce qui est pris en charge. Vérifiez la persistance native sur un appareil.

## Voir aussi {#see-also}

- [Guide du TTL](../features/ttl.md)
- [Guide de la synchronisation](../features/sync.md)
- [Exemple d’authentification des utilisateurs](../../examples/user-auth.md)
- [Panier d’achat local](../../examples/shopping-cart.md)
