---
description: "Strata Storage во Vue 3: композаблы без провайдера, классический плагин, двусторонняя привязка через useStorage, реактивные объекты и реактивные запросы."
---

# Примеры для Vue

Strata Storage в приложениях на Vue 3.

## Установка {#installation}

```bash
yarn add strata-storage
```

`vue` — необязательная peer-зависимость (`>= 3.5.26`).

## Использование без провайдера (рекомендуется, 2.5.0+) {#provider-free-usage-recommended-250}

Плагин устанавливать не нужно. Создайте один экземпляр через `defineStorage()`, привяжите к нему композаблы через `createStrataComposables()` и используйте их в `setup()` любого компонента.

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

`useStorage(key, defaultValue?, options?)` возвращает `{ value, loading, error, refresh, update, remove }`: `value` — реактивный `Ref`, а `update(next)` записывает значение (или удаляет, если `next` равно `null`). Встроенные композаблы (`useStorage`, `useStorageQuery`, `useStorageTTL`, `useStorageSize`) принимают последним аргументом и необязательный экземпляр `Strata`, если вы не хотите привязывать их заранее.

Можно работать и с самим экземпляром: он готов сразу, без подготовительного вызова:

```typescript
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
```

## Подключение через плагин (классическое) {#plugin-based-setup-classic}

`StrataPlugin` по-прежнему работает для приложений, которым ближе внедрение зависимостей. Установите его один раз, и композаблы возьмут экземпляр из `provide`/`inject` во Vue.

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

## Композаблы {#composables}

### Двусторонняя привязка через `useStorage` {#two-way-binding-with-usestorage}

`useStorage` возвращает `{ value, update, ... }` (а не голый ref). Для `v-model` оберните его в `computed` с геттером и сеттером.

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

### Реактивное состояние объекта через `useStorage` {#reactive-object-state-with-usestorage}

Храните весь объект настроек под одним ключом и отражайте его в локальный `reactive` для `v-model`.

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

## Установка плагина {#plugin-installation}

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

## Сложные примеры {#advanced-examples}

### Реактивные запросы {#reactive-queries}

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

### Сохранение формы {#form-persistence}

Сохраняйте черновик встроенным композаблом `useStorage`: отразите сохранённый объект в локальный `reactive` и записывайте его обратно при каждой правке. (Готовая обёртка — композабл `useFormPersistence` в [примере композаблов Vue](../vue-composables.md).)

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

## См. также {#see-also}

- [Пример композаблов Vue](../vue-composables.md)
- [Примеры для React](./react.md)
- [Примеры для Angular](./angular.md)