---
description: "Strata Storage dans Vue 3 : des composables sans provider, le plugin classique, la liaison bidirectionnelle avec useStorage et des requêtes réactives."
---

# Exemples pour le framework Vue

Utiliser Strata Storage dans des applications Vue 3.

## Installation {#installation}

```bash
yarn add strata-storage
```

`vue` est une dépendance peer facultative (`>= 3.5.26`).

## Utilisation sans provider (recommandée, 2.5.0+) {#provider-free-usage-recommended-250}

Aucun plugin à installer. Créez une instance avec `defineStorage()`, liez-y les composables avec `createStrataComposables()`, puis utilisez-les dans le `setup()` de n’importe quel composant.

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

`useStorage(key, defaultValue?, options?)` renvoie `{ value, loading, error, refresh, update, remove }` : `value` est une `Ref` réactive, `update(next)` écrit (ou supprime quand `next` vaut `null`). Les composables fournis (`useStorage`, `useStorageQuery`, `useStorageTTL`, `useStorageSize`) acceptent aussi une instance `Strata` facultative en dernier argument si vous préférez ne pas les lier d’avance.

Vous pouvez aussi utiliser l’instance directement : elle fonctionne tout de suite, sans appel de mise en place :

```typescript
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
```

## Mise en place par plugin (classique) {#plugin-based-setup-classic}

`StrataPlugin` fonctionne toujours pour les applications qui préfèrent l’injection de dépendances. Installez-le une fois ; les composables trouvent alors l’instance avec `provide`/`inject` de Vue.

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

### Liaison bidirectionnelle avec `useStorage` {#two-way-binding-with-usestorage}

`useStorage` renvoie `{ value, update, ... }` (pas une simple ref). Placez-le dans un `computed` avec getter et setter pour alimenter `v-model`.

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

### État d’objet réactif avec `useStorage` {#reactive-object-state-with-usestorage}

Stockez tout un objet de réglages sous une clé et recopiez-le dans un `reactive` local pour `v-model`.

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

## Installation du plugin {#plugin-installation}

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

## Exemples avancés {#advanced-examples}

### Requêtes réactives {#reactive-queries}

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

### Garder un formulaire {#form-persistence}

Gardez un brouillon avec le composable `useStorage` fourni : recopiez l’objet stocké dans un `reactive` local et réécrivez-le à chaque modification. (Pour une version réutilisable, voir le composable `useFormPersistence` dans l’[exemple de composables Vue](../vue-composables.md).)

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

## Voir aussi {#see-also}

- [Exemple de composables Vue](../vue-composables.md)
- [Exemples React](./react.md)
- [Exemples Angular](./angular.md)