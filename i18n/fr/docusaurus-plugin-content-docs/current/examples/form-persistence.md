---
title: "Garder un brouillon de formulaire"
topics: [examples, forms]
description: "Enregistrez, restaurez et abandonnez un petit brouillon de formulaire avec Strata Storage, planifiez l’écriture, et excluez mots de passe et paiements."
---

# Garder un brouillon de formulaire

Un brouillon local peut restaurer de petits champs de texte après un rechargement. Il n’envoie pas le formulaire et n’enregistre pas de fichiers sur un serveur. Gardez les mots de passe, les données de paiement et les autres champs sensibles hors des brouillons du navigateur.

- [Opérations sur le brouillon](#draft)
- [Planifier l’enregistrement](#schedule)
- [La limite de la récupération](#boundary)

<a id="draft"></a>
## 📝 Opérations sur le brouillon {#draft}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'profile-form' });
const draftOptions = { storage: 'localStorage' as const };

type Fields = { displayName: string; bio: string };
type Draft = { fields: Fields; updatedAt: number };

async function saveDraft(fields: Fields): Promise<void> {
  await storage.set('draft', {
    fields,
    updatedAt: Date.now(),
  } satisfies Draft, draftOptions);
}

async function loadDraft(): Promise<Draft | null> {
  return storage.get<Draft>('draft', draftOptions);
}

async function discardDraft(): Promise<void> {
  await storage.remove('draft', draftOptions);
}
```

Appelez `loadDraft()` avant de remplir les champs du formulaire. `null` signifie qu’il n’y a pas de brouillon enregistré. Attendez la fin de `saveDraft()` avant de dire à l’utilisateur que le brouillon est enregistré.

<a id="schedule"></a>
## ⏱️ Planifier l’enregistrement {#schedule}

```typescript
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let writes: Promise<void> = Promise.resolve();

function scheduleDraftSave(
  fields: Fields,
  onFailure: (error: unknown) => void,
): void {
  clearTimeout(saveTimer);
  const snapshot = { ...fields };
  saveTimer = setTimeout(() => {
    writes = writes.then(() => saveDraft(snapshot)).catch(onFailure);
  }, 500);
}

function stopDraftAutoSave(): void {
  clearTimeout(saveTimer);
}
```

Appelez `scheduleDraftSave()` après le changement d’un champ et `stopDraftAutoSave()` à la fermeture du formulaire. La Promise en file met les écritures à la suite, pour qu’un enregistrement plus ancien ne se termine pas après un plus récent. Une écriture peut toujours échouer ; gardez le formulaire visible et proposez de réessayer au lieu d’annoncer un succès.

<a id="boundary"></a>
## ⚠️ La limite de la récupération {#boundary}

Le quota et la disponibilité de `localStorage` varient selon le navigateur. Testez la restauration après un rechargement et après une écriture ratée. C’est votre serveur qui confirme l’envoi du formulaire, et l’envoi d’un fichier demande son propre identifiant fourni par le serveur et son protocole de reprise ; un pourcentage d’avancement stocké ne peut pas reprendre les octets à lui seul.
