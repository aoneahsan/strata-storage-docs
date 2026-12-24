---
description: "Chiffrez des valeurs Strata Storage avec Web Crypto : activez-le sur l’instance, donnez le mot de passe par appel ou par instance, et choisissez les clés."
---

# Exemples de chiffrement

Strata utilise Web Crypto pour les valeurs chiffrées. Créez une instance avec le chiffrement activé, puis fournissez un mot de passe au niveau de l’opération ou de l’instance. Une simple instance `defineStorage()` n’initialise pas le gestionnaire de chiffrement, même si un `set()` ultérieur passe `encrypt: true`.

## Chiffrement simple {#basic-encryption}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ encryption: { enabled: true } });
const password = await askUserForPassword();

await storage.set('private-draft', { text: 'A draft' }, {
  encryptionPassword: password,
});
const draft = await storage.get<{ text: string }>('private-draft', {
  encryptionPassword: password,
});
```

Le mot de passe doit être de nouveau disponible pour déchiffrer la valeur. Ne l’écrivez pas en dur et ne l’enregistrez pas à côté des données chiffrées.

## Chiffrement global {#global-encryption}

```typescript
const storage = defineStorage({
  encryption: { enabled: true, password },
});

await storage.set('private-draft', { text: 'A draft' });
const draft = await storage.get('private-draft');
```

Le mot de passe configuré s’applique aux opérations chiffrées de cette instance. Protégez-le dans l’application appelante.

## Chiffrement sélectif {#selective-encryption}

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

await storage.set('theme', 'dark', { encrypt: false });
await storage.set('private-draft', draft, {
  encrypt: true,
  encryptionPassword: password,
});

const savedTheme = await storage.get('theme');
const savedDraft = await storage.get('private-draft', {
  encryptionPassword: password,
});
```

Quand le chiffrement est activé globalement, marquez chaque écriture volontairement en clair avec `encrypt: false`.

## Gestion du mot de passe {#password-management}

Utilisez une étape de déverrouillage gérée par l’application. Ne prenez pas l’absence d’une valeur de vérification pour un déverrouillage réussi. Par exemple, créez un marqueur quand l’utilisateur définit son mot de passe pour la première fois, puis exigez ce marqueur aux déverrouillages suivants :

```typescript
const storage = defineStorage({ encryption: { enabled: true } });

async function createPassword(password: string): Promise<void> {
  await storage.set('_verification', 'ready', { encryptionPassword: password });
}

async function unlock(password: string): Promise<boolean> {
  try {
    return await storage.get<string>('_verification', {
      encryptionPassword: password,
    }) === 'ready';
  } catch {
    return false;
  }
}
```

Ce code vérifie si le mot de passe fourni déchiffre le marqueur. C’est un exemple local, pas un système d’authentification de compte.

## Dérivation de clé {#key-derivation}

Strata dérive une clé de chiffrement du mot de passe fourni avec PBKDF2. La configuration `encryption` accepte `iterations`, `saltLength`, `keyLength` et `algorithm`. Un sel neuf est généré à chaque écriture chiffrée : l’application n’a donc pas à hacher elle-même le mot de passe.

```typescript
const storage = defineStorage({
  encryption: {
    enabled: true,
    iterations: 600_000,
    saltLength: 16,
    keyLength: 256,
    algorithm: 'AES-GCM',
  },
});
```

## Stockage de fichiers chiffrés {#encrypted-file-storage}

Un `File` n’est pas stocké comme objet vivant du navigateur. Convertissez ses octets en une valeur sérialisable avant d’écrire, et tenez compte du quota de l’adaptateur choisi :

```typescript
const bytes = new Uint8Array(await file.arrayBuffer());
await storage.set(`file:${file.name}`, Array.from(bytes), {
  storage: 'indexedDB',
  encrypt: true,
  encryptionPassword: password,
});
```

## Données de formulaire protégées {#secure-form-data}

```typescript
async function saveDraft(formId: string, value: unknown, password: string) {
  await storage.set(`form:${formId}`, value, {
    encrypt: true,
    encryptionPassword: password,
    ttl: 3_600_000,
  });
}
```

Gardez le mot de passe disponible pour une lecture ultérieure, et supprimez le brouillon quand l’utilisateur l’abandonne.

## Voir aussi {#see-also}

- [Guide du chiffrement](../guides/features/encryption.md)
- [API de chiffrement](../api/features/encryption.md)
