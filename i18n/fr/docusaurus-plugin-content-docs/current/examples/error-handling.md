---
title: "Traiter les erreurs de stockage"
topics: [examples, errors]
description: "Traitez les échecs de Strata Storage : interceptez une écriture ratée, essayez les adaptateurs persistants dans l’ordre et gérez les erreurs de chiffrement."
---

# Traiter les erreurs de stockage

`get()` renvoie `null` quand une clé est absente. Une opération de stockage peut aussi être rejetée parce que l’adaptateur est indisponible, que la valeur est invalide, que le quota est épuisé ou qu’une valeur chiffrée ne peut pas être lue. Interceptez l’erreur là où votre interface peut proposer de réessayer ou de récupérer.

- [Traiter une écriture ratée](#write)
- [Essayer les adaptateurs persistants dans l’ordre](#fallback)
- [Échecs de chiffrement](#encryption)

<a id="write"></a>
## ⚠️ Traiter une écriture ratée {#write}

```typescript
import {
  defineStorage,
  QuotaExceededError,
  ValidationError,
} from 'strata-storage';

const storage = defineStorage();

async function saveDraft(title: string): Promise<'saved' | 'retry'> {
  try {
    await storage.set('draft', { title }, { storage: 'indexedDB' });
    return 'saved';
  } catch (error) {
    if (error instanceof QuotaExceededError) {
      // Offer a way to free space or export the draft.
      return 'retry';
    }
    if (error instanceof ValidationError) {
      // Fix the invalid key or value at the call site.
      throw error;
    }
    throw error;
  }
}
```

Une lecture à `null` n’est pas une erreur d’écriture, et une écriture ratée ne doit pas être présentée comme enregistrée. Ne gardez un brouillon en mémoire que si le perdre au rechargement est acceptable.

<a id="fallback"></a>
## 🗂️ Essayer les adaptateurs persistants dans l’ordre {#fallback}

L’option `storage` peut lister des adaptateurs selon leur disponibilité, mais un échec d’écriture après la sélection ne promet pas un nouvel essai sur le stockage suivant. Pour traiter les échecs d’écriture, essayez vous-même chaque adaptateur :

```typescript
import type { StorageType } from 'strata-storage';

async function saveWithFallback(value: string): Promise<StorageType> {
  const choices: StorageType[] = ['indexedDB', 'localStorage'];
  for (const adapter of choices) {
    try {
      await storage.set('draft', value, { storage: adapter });
      return adapter;
    } catch {
      // Try the next persistent adapter.
    }
  }
  throw new Error('The draft could not be saved in this browser.');
}
```

Notez l’adaptateur renvoyé si des lectures ultérieures doivent viser le même endroit. Un navigateur peut refuser les deux.

<a id="encryption"></a>
## 🔐 Échecs de chiffrement {#encryption}

Une lecture chiffrée demande le même mot de passe utilisateur que celui de l’écriture. Configurez le chiffrement sur l’instance avant d’utiliser `encrypt: true` ; voir le [guide du chiffrement](../guides/features/encryption.md). `EncryptionError` vous permet de proposer une nouvelle saisie du mot de passe sans traiter la valeur comme absente.

Il n’y a pas de fonction de rappel `StrataConfig.onError` ni de `NotFoundError` pour une clé manquante. Branchez le signalement des erreurs dans votre propre bloc catch, et évitez de journaliser la valeur ou le mot de passe.
