---
title: "Composable de almacenamiento en Vue"
topics: [examples, vue]
description: "Un composable de Vue sobre una instancia de Strata Storage: guarda un valor en localStorage, sincronízalo entre pestañas y recupéralo al montar."
---

# Composable de almacenamiento en Vue

Un composable de Vue puede envolver una instancia de Strata para estado pequeño del navegador. Este ejemplo elige `localStorage`, activa la sincronización entre pestañas, recupera el valor al montar y cancela la suscripción al desmontar. No es una sesión del servidor ni una base de datos multiusuario.

- [Composable](#composable)
- [Uso y límites](#usage)

<a id="composable"></a>
## 🧩 Composable {#composable}

```typescript
import { onMounted, onUnmounted, ref, shallowRef } from 'vue';
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'vue-example',
  defaultStorages: ['localStorage'],
  sync: { enabled: true },
});
const options = { storage: 'localStorage' as const };

export function useStoredValue<T>(key: string, initial: T) {
  const value = shallowRef<T>(initial);
  const ready = ref(false);
  const error = shallowRef<unknown>(null);
  let active = true;
  let unsubscribe: (() => void) | undefined;

  onMounted(async () => {
    unsubscribe = storage.subscribe(change => {
      if (change.key !== key || change.source !== 'remote') return;
      void storage.get<T>(key, options).then(current => {
        if (active) value.value = current ?? initial;
      }).catch(cause => { if (active) error.value = cause; });
    }, options);

    try {
      const stored = await storage.get<T>(key, options);
      if (active && stored !== null) value.value = stored;
    } catch (cause) {
      if (active) error.value = cause;
    } finally {
      if (active) ready.value = true;
    }
  });

  onUnmounted(() => {
    active = false;
    unsubscribe?.();
  });

  async function save(next: T): Promise<void> {
    try {
      await storage.set(key, next, options);
      if (active) value.value = next;
    } catch (cause) {
      error.value = cause;
      throw cause;
    }
  }

  return { value, ready, error, save };
}
```

<a id="usage"></a>
## 🔄 Uso y límites {#usage}

Llama a `useStoredValue('draft-title', '')` desde el `setup()` de un componente y reemplaza el `value` devuelto mediante `save()`. `shallowRef` detecta el reemplazo, no los cambios internos de un objeto. Muestra un estado de espera hasta que `ready` sea true y un reintento cuando haya un `error`.

Una suscripción por sí sola no activa la sincronización entre pestañas; la instancia de arriba configura `sync.enabled`. El adaptador `localStorage` emite cambios locales y remotos. Si eliges otro adaptador, usa el tipo público `StorageType` para su nombre y verifica si ese adaptador observa cambios. El adaptador `indexedDB` indica por ahora `observable: false`, así que este patrón de suscripción no debe copiarse en él sin cambios.
