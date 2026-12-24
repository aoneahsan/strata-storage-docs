---
description: "Mettez des données JSON en cache avec Strata Storage et laissez le TTL retirer ce qui est périmé : cache en lecture, famille de clés, mesure de l’utilité."
---

# Exemples de gestion du cache

Un cache n’est utile que si l’on peut se remettre d’une absence. Ces exemples mettent des données JSON en cache dans un adaptateur du navigateur et laissent le TTL retirer les entrées périmées. L’adaptateur Cache de Strata stocke des données clé/valeur sérialisables en JSON ; ce n’est pas le cache `Request`/`Response` du navigateur.

## Cache en lecture {#read-through-cache}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'api-cache' });

type Profile = { id: string; name: string };

async function getProfile(id: string): Promise<Profile> {
  const key = `profile:${id}`;
  const cached = await storage.get<Profile>(key, { storage: 'indexedDB' });
  if (cached !== null) return cached;

  const response = await fetch(`/api/profiles/${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error('Profile request failed');
  const profile = await response.json() as Profile;

  await storage.set(key, profile, {
    storage: 'indexedDB',
    ttl: 5 * 60 * 1000,
  });
  return profile;
}
```

Le point d’accès et la forme de la réponse appartiennent à votre application. Validez la réponse du serveur avant de vous y fier, et affichez une erreur si la lecture réseau ou l’écriture locale échoue. Un profil en cache peut être périmé jusqu’à l’expiration de son TTL ; choisissez un TTL adapté à vos données.

## Invalider une famille de clés {#invalidate-a-key-family}

```typescript
await storage.clear({ storage: 'indexedDB', prefix: 'profile:' });
```

`clear()` accepte des filtres comme `prefix`, `pattern` et `olderThan`. Il n’accepte pas de fonction `filter`. Pour examiner d’abord les clés, utilisez `storage.keys(/^profile:/, { storage: 'indexedDB' })`.

## Mesurer votre cache {#measure-your-cache}

Un résultat de `query()` contient `{ key, value }`, pas les métadonnées du TTL. Il ne peut pas dire combien d’entrées stockées sont expirées. Comptez les succès et les absences dans votre application si cette mesure compte. Pour une estimation en octets, `storage.size(true)` donne les totaux de l’adaptateur ; testez sa réponse sur l’adaptateur et l’environnement que vous livrez au lieu de supposer une capacité ou une latence fixe.

Si vous devez mettre en cache des objets HTTP `Response` dans un service worker, utilisez directement l’API Cache du navigateur. L’adaptateur Cache de Strata demande pour l’instant `window` et ne fonctionne pas dans la portée d’un service worker.
