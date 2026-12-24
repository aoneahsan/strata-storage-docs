---
title: "Manejar errores de almacenamiento"
topics: [examples, errors]
description: "Trata los fallos de Strata Storage: captura una escritura fallida, prueba adaptadores persistentes en orden y recupérate de errores de cifrado."
---

# Manejar errores de almacenamiento

`get()` devuelve `null` cuando una clave no existe. Aun así, una operación de almacenamiento puede rechazarse porque el adaptador no está disponible, el valor no es válido, la cuota se agotó o un valor cifrado no se puede leer. Captura la operación donde tu interfaz pueda ofrecer un reintento o una forma de recuperarse.

- [Tratar una escritura fallida](#write)
- [Probar adaptadores persistentes en orden](#fallback)
- [Fallos de cifrado](#encryption)

<a id="write"></a>
## ⚠️ Tratar una escritura fallida {#write}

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

Una lectura `null` no es un error de escritura, y una escritura fallida no debe mostrarse como guardada. Guarda un borrador en memoria solo si es aceptable perderlo al recargar.

<a id="fallback"></a>
## 🗂️ Probar adaptadores persistentes en orden {#fallback}

La opción `storage` puede enumerar adaptadores según su disponibilidad, pero que falle una escritura después de la elección no promete un reintento en el siguiente almacén. Para tratar los fallos de escritura, intenta tú cada adaptador:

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

Anota el adaptador devuelto si las lecturas posteriores deben ir al mismo lugar. Un navegador puede negar ambas vías.

<a id="encryption"></a>
## 🔐 Fallos de cifrado {#encryption}

Una lectura cifrada necesita la misma contraseña del usuario que se usó al escribir. Configura el cifrado en la instancia antes de usar `encrypt: true`; consulta la [guía de cifrado](../guides/features/encryption.md). `EncryptionError` te permite ofrecer otro intento de contraseña sin tratar el valor como ausente.

No existe un callback `StrataConfig.onError` ni un `NotFoundError` para una clave ausente. Conecta el informe de errores en tu propio bloque catch y evita registrar el valor o la contraseña.
