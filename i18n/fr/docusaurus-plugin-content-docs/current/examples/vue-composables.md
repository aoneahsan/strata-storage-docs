---
title: "Composable de stockage Vue"
topics: [examples, vue]
description: "Un composable Vue sur une instance Strata Storage : garder une petite valeur dans localStorage, la synchroniser, la restaurer au montage, se désabonner."
---

# Composable de stockage Vue

Un composable Vue peut envelopper une instance Strata pour un petit état du navigateur. Cet exemple choisit `localStorage`, active la synchronisation entre onglets, restaure la valeur au montage et se désabonne au démontage. Ce n’est ni une session serveur ni une base de données à plusieurs utilisateurs.

- [Composable](#composable)
- [Utilisation et limites](#usage)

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
## 🔄 Utilisation et limites {#usage}

Appelez `useStoredValue('draft-title', '')` depuis le `setup()` d’un composant et remplacez la `value` renvoyée par `save()`. `shallowRef` suit le remplacement, pas les modifications profondes d’un objet. Affichez un état d’attente jusqu’à ce que `ready` soit vrai, et proposez de réessayer quand `error` est défini.

Un abonnement seul n’active pas la synchronisation entre onglets ; l’instance ci-dessus configure `sync.enabled`. L’adaptateur `localStorage` émet les changements locaux et distants. Si vous choisissez un autre adaptateur, utilisez le type public `StorageType` pour son nom et vérifiez s’il observe les changements. L’adaptateur `indexedDB` indique pour l’instant `observable: false` : ce modèle d’abonnement ne doit donc pas y être copié tel quel.
