---
description: "استخدام Strata Storage في Vue 3: دوال تركيبية بلا Provider، والإضافة التقليدية، والربط ثنائي الاتجاه بـ useStorage، وحالة كائن واستعلامات تفاعلية."
---

# أمثلة إطار Vue

استخدام Strata Storage مع تطبيقات Vue 3.

## التثبيت {#installation}

```bash
yarn add strata-storage
```

`vue` اعتمادية نظيرة اختيارية (`>= 3.5.26`).

## الاستخدام بلا Provider (موصى به، 2.5.0+) {#provider-free-usage-recommended-250}

لا حاجة إلى تثبيت إضافة. يُنشأ مثيل واحد بـ `defineStorage()` وتُربط به الدوال التركيبية عبر `createStrataComposables()`، ثم تُستخدم في `setup()` لأي مكوّن.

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

تعيد `useStorage(key, defaultValue?, options?)` ‏`{ value, loading, error, refresh, update, remove }`؛ و`value` هي `Ref` تفاعلي، وتكتب `update(next)` القيمة (أو تزيلها عندما تكون `next` هي `null`). وتقبل الدوال التركيبية المدمجة (`useStorage` و`useStorageQuery` و`useStorageTTL` و`useStorageSize`) أيضًا مثيل `Strata` اختياريًا كمعامل أخير، لمن يفضّل عدم ربطها مسبقًا.

يمكن أيضًا استخدام المثيل مباشرة؛ فهو يعمل فورًا بلا استدعاء إعداد:

```typescript
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
```

## إعداد قائم على الإضافة (تقليدي) {#plugin-based-setup-classic}

لا تزال `StrataPlugin` تعمل للتطبيقات التي تفضّل حقن الاعتماديات. تُثبَّت مرة واحدة؛ ثم تحصل الدوال التركيبية على المثيل من `provide`/`inject` في Vue.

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

## الدوال التركيبية {#composables}

### ربط ثنائي الاتجاه بـ `useStorage` {#two-way-binding-with-usestorage}

تعيد `useStorage` ‏`{ value, update, ... }` (لا ref مجردًا). تُغلَّف بـ `computed` فيها getter وsetter لتشغيل `v-model`.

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

### حالة كائن تفاعلية بـ `useStorage` {#reactive-object-state-with-usestorage}

يُخزَّن كائن الإعدادات كله تحت مفتاح واحد وينعكس في `reactive` محلي من أجل `v-model`.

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

## تثبيت الإضافة {#plugin-installation}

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

## أمثلة متقدمة {#advanced-examples}

### استعلامات تفاعلية {#reactive-queries}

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

### حفظ النماذج {#form-persistence}

تُحفظ المسودة بالدالة التركيبية المدمجة `useStorage`: ينعكس الكائن المخزّن في `reactive` محلي ويُكتب من جديد عند كل تعديل. (لغلاف قابل لإعادة الاستخدام، توجد الدالة `useFormPersistence` في [مثال دوال Vue التركيبية](../vue-composables.md).)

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

## انظر أيضًا {#see-also}

- [مثال دوال Vue التركيبية](../vue-composables.md)
- [أمثلة React](./react.md)
- [أمثلة Angular](./angular.md)