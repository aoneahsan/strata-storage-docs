---
description: "Use o Strata Storage no Vue 3: composables sem provider, o plugin clássico, ligação bidirecional com useStorage, estado reativo de objetos e consultas."
---

# Exemplos para o framework Vue

Usar o Strata Storage em aplicações Vue 3.

## Instalação {#installation}

```bash
yarn add strata-storage
```

`vue` é uma dependência peer opcional (`>= 3.5.26`).

## Uso sem provider (recomendado, 2.5.0+) {#provider-free-usage-recommended-250}

Nenhum plugin precisa ser instalado. Crie uma instância com `defineStorage()`, ligue os composables a ela com `createStrataComposables()` e use-os no `setup()` de qualquer componente.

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

`useStorage(key, defaultValue?, options?)` retorna `{ value, loading, error, refresh, update, remove }`: `value` é uma `Ref` reativa e `update(next)` grava (ou remove, quando `next` é `null`). Os composables incluídos (`useStorage`, `useStorageQuery`, `useStorageTTL`, `useStorageSize`) também aceitam uma instância `Strata` opcional como último argumento, se você preferir não ligá-los antes.

Você também pode usar a instância diretamente; ela funciona na hora, sem chamada de configuração:

```typescript
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
```

## Configuração com plugin (clássica) {#plugin-based-setup-classic}

O `StrataPlugin` continua funcionando para apps que preferem injeção de dependências. Instale-o uma vez; os composables obtêm a instância pelo `provide`/`inject` do Vue.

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

### Ligação bidirecional com `useStorage` {#two-way-binding-with-usestorage}

`useStorage` retorna `{ value, update, ... }` (não uma ref simples). Envolva-o em um getter/setter `computed` para alimentar o `v-model`.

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

### Estado reativo de objetos com `useStorage` {#reactive-object-state-with-usestorage}

Armazene um objeto de ajustes inteiro sob uma chave e espelhe-o em um `reactive` local para o `v-model`.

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

## Instalação do plugin {#plugin-installation}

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

## Exemplos avançados {#advanced-examples}

### Consultas reativas {#reactive-queries}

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

### Persistência de formulários {#form-persistence}

Salve um rascunho com o composable `useStorage` incluído: espelhe o objeto armazenado em um `reactive` local e grave-o de volta a cada edição. (Para uma versão reutilizável, veja o composable `useFormPersistence` no [exemplo de composables do Vue](../vue-composables.md).)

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

## Veja também {#see-also}

- [Exemplo de composables do Vue](../vue-composables.md)
- [Exemplos para React](./react.md)
- [Exemplos para Angular](./angular.md)