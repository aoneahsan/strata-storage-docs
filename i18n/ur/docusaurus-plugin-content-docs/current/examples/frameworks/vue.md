---
description: "Vue 3 میں Strata Storage: provider کے بغیر کمپوزیبلز، پرانا پلگ اِن، useStorage سے دو طرفہ بائنڈنگ، reactive آبجیکٹ کی حالت اور reactive کوئریز۔"
---

# Vue فریم ورک کی مثالیں

Vue 3 ایپس میں Strata Storage کا استعمال۔

## انسٹالیشن {#installation}

```bash
yarn add strata-storage
```

`vue` اختیاری peer ڈیپنڈنسی ہے (`>= 3.5.26`)۔

## provider کے بغیر استعمال (یہی تجویز کیا جاتا ہے، 2.5.0+) {#provider-free-usage-recommended-250}

پلگ اِن انسٹال کرنے کی ضرورت نہیں۔ `defineStorage()` سے ایک انسٹنس بنائیں، `createStrataComposables()` سے کمپوزیبلز اس کے ساتھ جوڑیں، پھر انہیں کسی بھی کمپونینٹ کے `setup()` میں استعمال کریں۔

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

`useStorage(key, defaultValue?, options?)`، `{ value, loading, error, refresh, update, remove }` لوٹاتا ہے؛ `value` ایک reactive `Ref` ہے، اور `update(next)` لکھتا ہے (یا `next` کے `null` ہونے پر ہٹاتا ہے)۔ پہلے سے جوڑنا نہ چاہیں تو ساتھ آنے والے کمپوزیبلز (`useStorage`، `useStorageQuery`، `useStorageTTL`، `useStorageSize`) آخری آرگیومنٹ کے طور پر `Strata` انسٹنس بھی لیتے ہیں۔

آپ انسٹنس براہِ راست بھی استعمال کر سکتے ہیں؛ یہ سیٹ اپ کی کسی کال کے بغیر فوراً چلتا ہے:

```typescript
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
```

## پلگ اِن والا سیٹ اپ (پرانا طریقہ) {#plugin-based-setup-classic}

جو ایپس dependency injection پسند کرتی ہیں، ان کے لیے `StrataPlugin` اب بھی چلتا ہے۔ اسے ایک بار انسٹال کریں؛ پھر کمپوزیبلز Vue کے `provide`/`inject` سے انسٹنس لے لیتے ہیں۔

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

## کمپوزیبلز {#composables}

### `useStorage` سے دو طرفہ بائنڈنگ {#two-way-binding-with-usestorage}

`useStorage`، `{ value, update, ... }` لوٹاتا ہے (سادہ ref نہیں)۔ `v-model` چلانے کے لیے اسے getter/setter والے `computed` میں لپیٹیں۔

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

### `useStorage` سے آبجیکٹ کی reactive حالت {#reactive-object-state-with-usestorage}

سیٹنگز کا پورا آبجیکٹ ایک ہی کی پر رکھیں اور `v-model` کے لیے اس کی نقل مقامی `reactive` میں رکھیں۔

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

## پلگ اِن انسٹال کرنا {#plugin-installation}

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

## ایڈوانسڈ مثالیں {#advanced-examples}

### reactive کوئریز {#reactive-queries}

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

### فارم کا ڈیٹا برقرار رکھنا {#form-persistence}

ساتھ آنے والے `useStorage` کمپوزیبل سے ڈرافٹ برقرار رکھیں: محفوظ آبجیکٹ کی نقل مقامی `reactive` میں رکھیں اور ہر تبدیلی پر واپس لکھیں۔ (بار بار کام آنے والے ریپر کے لیے [Vue کمپوزیبلز کی مثال](../vue-composables.md) میں `useFormPersistence` دیکھیں۔)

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

## یہ بھی دیکھیں {#see-also}

- [Vue کمپوزیبلز کی مثال](../vue-composables.md)
- [React کی مثالیں](./react.md)
- [Angular کی مثالیں](./angular.md)