---
description: "Usa Strata Storage en Vue 3: composables sin provider, el plugin clásico, enlace bidireccional con useStorage, estado reactivo de objetos y consultas."
---

# Ejemplos con Vue

Cómo usar Strata Storage en aplicaciones Vue 3.

## Instalación {#installation}

```bash
yarn add strata-storage
```

`vue` es una dependencia peer opcional (`>= 3.5.26`).

## Uso sin provider (recomendado, 2.5.0+) {#provider-free-usage-recommended-250}

No hace falta instalar un plugin. Crea una instancia con `defineStorage()`, conéctale los composables con `createStrataComposables()` y úsalos en el `setup()` de cualquier componente.

```typescript
// storage.ts
import { defineStorage } from 'strata-storage';
import { createStrataComposables } from 'strata-storage/vue';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
export const { useStorage, useStorageQuery, useStorageTTL, useStorageSize } =
  createStrataComposables(storage);
```

```vue
<script setup lang="ts">
import { useStorage } from './storage';

// value is a reactive Ref<T | null>
const { value: theme, update, loading } = useStorage<string>('theme', 'light');
</script>

<template>
  <button v-if="!loading" @click="update(theme === 'light' ? 'dark' : 'light')">
    Theme: {{ theme }}
  </button>
</template>
```

`useStorage(key, defaultValue?, options?)` devuelve `{ value, loading, error, refresh, update, remove }`: `value` es un `Ref` reactivo y `update(next)` escribe (o quita la clave cuando `next` es `null`). Los composables incluidos (`useStorage`, `useStorageQuery`, `useStorageTTL`, `useStorageSize`) también aceptan una instancia de `Strata` opcional como último argumento, si prefieres no conectarlos antes.

También puedes usar la instancia directamente: funciona de inmediato, sin una llamada de preparación:

```typescript
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
```

## Preparación con plugin (clásica) {#plugin-based-setup-classic}

`StrataPlugin` sigue funcionando para las apps que prefieren la inyección de dependencias. Instálalo una vez; los composables obtienen entonces la instancia con `provide`/`inject` de Vue.

```typescript
import { createApp } from 'vue';
import { StrataPlugin } from 'strata-storage/vue';
import App from './App.vue';

createApp(App)
  .use(StrataPlugin, { defaultStorages: ['indexedDB', 'localStorage'] })
  .mount('#app');
```

```vue
<script setup lang="ts">
import { useStorage } from 'strata-storage/vue';

const { value: username, update } = useStorage<string>('username', 'Guest');
</script>
```

## Composables {#composables}

### Enlace bidireccional con `useStorage` {#two-way-binding-with-usestorage}

`useStorage` devuelve `{ value, update, ... }` (no una ref suelta). Envuélvelo en un getter/setter de `computed` para usarlo con `v-model`.

```vue
<template>
  <div>
    <input v-model="username" />
    <p>Stored: {{ value }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useStorage } from 'strata-storage/vue';

const { value, update } = useStorage<string>('username', 'Guest');

// Bridge the reactive value + update() into a v-model-friendly proxy
const username = computed({
  get: () => value.value ?? '',
  set: (next: string) => update(next),
});
</script>
```

### Estado reactivo de objetos con `useStorage` {#reactive-object-state-with-usestorage}

Guarda un objeto de ajustes completo bajo una sola clave y refléjalo en un `reactive` local para `v-model`.

```vue
<template>
  <div v-if="!loading">
    <h3>Settings</h3>
    <label>
      <input type="checkbox" v-model="settings.darkMode" />
      Dark Mode
    </label>
    <label>
      <input type="checkbox" v-model="settings.notifications" />
      Notifications
    </label>
  </div>
</template>

<script setup lang="ts">
import { reactive, watch } from 'vue';
import { useStorage } from 'strata-storage/vue';

interface Settings {
  darkMode: boolean;
  notifications: boolean;
}

const { value, update, loading } = useStorage<Settings>('app-settings', {
  darkMode: false,
  notifications: true,
});

// Local reactive copy for v-model; persisted back on every change
const settings = reactive<Settings>({ darkMode: false, notifications: true });
watch(value, (v) => v && Object.assign(settings, v), { immediate: true });
watch(settings, (next) => update({ ...next }), { deep: true });
</script>
```

## Instalación del plugin {#plugin-installation}

```javascript
// main.js
import { createApp } from 'vue';
import { StrataPlugin } from 'strata-storage/vue';

const app = createApp(App);

app.use(StrataPlugin, {
  namespace: 'my-app',
  defaultStorages: ['indexedDB', 'localStorage']
});

app.mount('#app');
```

## Ejemplos avanzados {#advanced-examples}

### Consultas reactivas {#reactive-queries}

```vue
<template>
  <div>
    <select v-model="filter">
      <option value="active">Active</option>
      <option value="inactive">Inactive</option>
    </select>
    
    <ul>
      <li v-for="user in users" :key="user.key">
        {{ user.value.name }} - {{ user.value.status }}
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useStorageQuery } from 'strata-storage/vue';

const filter = ref('active');
// query() matches the stored value's own fields with bare names (wrapper fields
// like `key`/`tags` are not queryable). Give user records a `status` field.
const users = useStorageQuery(
  computed(() => ({
    status: filter.value
  }))
);
</script>
```

### Persistencia de formularios {#form-persistence}

Conserva un borrador con el composable `useStorage` incluido: refleja el objeto guardado en un `reactive` local y vuelve a escribirlo con cada edición. (Para un envoltorio reutilizable, mira el composable `useFormPersistence` en el [ejemplo de composables de Vue](../vue-composables.md).)

```vue
<template>
  <form @submit.prevent="handleSubmit">
    <input v-model="form.name" placeholder="Name" />
    <input v-model="form.email" type="email" placeholder="Email" />
    <textarea v-model="form.message" placeholder="Message"></textarea>
    <button type="submit">Submit</button>
    <p v-if="loading">Saving draft…</p>
  </form>
</template>

<script setup lang="ts">
import { reactive, watch } from 'vue';
import { useStorage } from 'strata-storage/vue';

interface ContactForm {
  name: string;
  email: string;
  message: string;
}

const { value, update, remove, loading } = useStorage<ContactForm>('contact-form', {
  name: '',
  email: '',
  message: '',
});

// Local reactive mirror, auto-saved on every edit
const form = reactive<ContactForm>({ name: '', email: '', message: '' });
watch(value, (v) => v && Object.assign(form, v), { immediate: true });
watch(form, (next) => update({ ...next }), { deep: true });

const handleSubmit = async () => {
  await submitToAPI({ ...form });
  await remove(); // clear the saved draft
};
</script>
```

## Ver también {#see-also}

- [Ejemplo de composables de Vue](../vue-composables.md)
- [Ejemplos de React](./react.md)
- [Ejemplos de Angular](./angular.md)