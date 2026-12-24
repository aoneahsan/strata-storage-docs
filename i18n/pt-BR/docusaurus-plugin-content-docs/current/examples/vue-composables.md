---
title: "Composable de armazenamento no Vue"
topics: [examples, vue]
description: "Um composable Vue sobre uma instância do Strata Storage: guarde um valor no localStorage, sincronize entre abas, restaure ao montar e cancele ao desmontar."
---

# Composable de armazenamento no Vue

Um composable do Vue pode envolver uma instância Strata para um pequeno estado no navegador. Este exemplo escolhe `localStorage`, ativa a sincronização entre abas, restaura o valor ao montar e cancela a assinatura ao desmontar. Não é uma sessão de servidor nem um banco de dados multiusuário.

- [Composable](#composable)
- [Uso e limites](#usage)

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
## 🔄 Uso e limites {#usage}

Chame `useStoredValue('draft-title', '')` no `setup()` de um componente e substitua o `value` retornado por meio de `save()`. `shallowRef` acompanha a substituição, não as mudanças internas de um objeto. Mostre um estado de espera até `ready` ser true e uma nova tentativa quando `error` estiver definido.

Uma assinatura, sozinha, não ativa a sincronização entre abas; a instância acima configura `sync.enabled`. O adaptador `localStorage` emite mudanças locais e remotas. Se você escolher outro adaptador, use o tipo público `StorageType` para o nome dele e verifique se ele observa mudanças. O adaptador `indexedDB` hoje informa `observable: false`; este padrão de assinatura não deve ser copiado para ele sem alterações.
