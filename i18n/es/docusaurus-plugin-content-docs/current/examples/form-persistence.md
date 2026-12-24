---
title: "Conservar el borrador de un formulario"
topics: [examples, forms]
description: "Guarda, recupera y descarta el borrador de un formulario con Strata Storage, programa el guardado y deja fuera contraseñas y datos de pago."
---

# Conservar el borrador de un formulario

Un borrador local puede recuperar campos de texto pequeños después de una recarga. No envía el formulario ni guarda archivos en un servidor. Deja las contraseñas, los datos de pago y otros campos sensibles fuera de los borradores del navegador.

- [Operaciones del borrador](#draft)
- [Programar un guardado](#schedule)
- [Límite de la recuperación](#boundary)

<a id="draft"></a>
## 📝 Operaciones del borrador {#draft}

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

Llama a `loadDraft()` antes de llenar los campos del formulario. `null` significa que no hay un borrador guardado. Espera a `saveDraft()` antes de decirle al usuario que el borrador está guardado.

<a id="schedule"></a>
## ⏱️ Programar un guardado {#schedule}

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

Llama a `scheduleDraftSave()` después de que cambie un campo y a `stopDraftAutoSave()` cuando se cierre la vista del formulario. La Promise en cola pone las escrituras una tras otra, así que un guardado antiguo no termina después de uno más nuevo. Aun así, una escritura puede fallar; deja el formulario visible y ofrece reintentar en lugar de dar el guardado por hecho.

<a id="boundary"></a>
## ⚠️ Límite de la recuperación {#boundary}

La cuota y la disponibilidad de `localStorage` varían según el navegador. Prueba a recuperar después de una recarga y después de una escritura fallida. El envío del formulario lo confirma tu servidor, y subir un archivo necesita su propio ID de subida emitido por el servidor y un protocolo de reintento; un porcentaje de avance guardado no puede reanudar los bytes por sí solo.
