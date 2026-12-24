---
description: "Des exemples de chiffrement avec Strata Storage : activer AES-GCM, ne chiffrer que les clés utiles, gérer les mots de passe à l’exécution et bien faire."
---

# Exemples de chiffrement avancés

Le gestionnaire de chiffrement de Strata ne travaille que si l’instance a `encryption.enabled: true`. `encrypt: true` sur une instance sans cette configuration n’active pas le chiffrement. Ces exemples utilisent l’API asynchrone et un mot de passe fourni par l’application appelante.

## Chiffrement simple {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'First draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

Ne mettez pas un vrai mot de passe dans le code source et ne le gardez pas à côté du texte chiffré.

## Options de configuration {#configuration-options}

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    algorithm: 'AES-GCM',
    keyLength: 256,
    iterations: 600_000,
    saltLength: 16,
  },
});
```

Le paquet génère un sel et un IV neufs à chaque écriture chiffrée. `keySize` et un `salt` littéral ne sont pas des options de configuration. Gardez le même mot de passe utilisateur pour les lectures suivantes ; chaque enregistrement porte le sel et le nombre d’itérations nécessaires au déchiffrement.

## Chiffrement selon la plateforme {#platform-specific-encryption}

Le chiffrement Web Crypto passe par l’instance Strata configurée. Une application Capacitor peut utiliser à la place l’adaptateur natif `secure`, une fois enregistré :

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('session_token', token, { storage: 'secure' });
```

Le comportement natif demande une vérification sur des appareils iOS et Android. Cette API n’expose ni demande biométrique ni réglage d’accessibilité du Keychain par appel.

## Chiffrement sélectif {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});
```

Une instance configurée chiffre chaque écriture par défaut : une valeur volontairement en clair demande donc `encrypt: false`.

## Gestion des clés {#key-management}

Il faut fournir de nouveau le mot de passe pour lire une valeur chiffrée. Si l’application le perd, Strata ne peut pas déchiffrer cette valeur. Laissez la gestion du compte ou de l’utilisateur s’occuper de la récupération du mot de passe ; le paquet n’en garde pas de copie de secours.

```typescript
try {
  const draft = await storage.get('private-draft', {
    encryptionPassword: password,
  });
  // Use draft only after the read succeeds.
} catch {
  // Show a local recovery path without logging the password or value.
}
```

## Exemples concrets {#real-world-examples}

Pour un brouillon privé, choisissez un stockage qui a assez de place et une expiration utile :

```typescript
await storage.set('draft:123', draft, {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
  ttl: 86_400_000,
});
```

Ne stockez pas un numéro de carte ou un secret d’authentification serveur juste parce qu’une option de chiffrement local existe. Laissez cela au service qui en est responsable.

## Bonnes pratiques {#best-practices}

- Activez le chiffrement sur l’instance avant la première écriture chiffrée.
- Utilisez l’API asynchrone ; les lectures et écritures synchrones ne peuvent ni chiffrer ni déchiffrer.
- Fournissez et protégez le mot de passe hors du paquet.
- Vérifiez un aller-retour écriture-lecture sur chaque plateforme prévue.
- N’utilisez l’adaptateur natif `secure` pour des identifiants gardés sur l’appareil qu’après avoir testé son chemin natif.

## Voir aussi {#see-also}

- [Guide du chiffrement](../../guides/features/encryption.md)
- [API de chiffrement](../../api/features/encryption.md)
- [Exemples de chiffrement de base](../encryption.md)
