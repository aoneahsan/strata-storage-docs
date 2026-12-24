---
description: "Vue 3 में Strata Storage: बिना Provider के कंपोज़ेबल, पुराना प्लगइन, useStorage से दोतरफ़ा बाइंडिंग, ऑब्जेक्ट की रिएक्टिव स्थिति और रिएक्टिव क्वेरी।"
---

# Vue फ़्रेमवर्क के उदाहरण

Vue 3 ऐप में Strata Storage का इस्तेमाल।

## इंस्टॉलेशन {#installation}

```bash
yarn add strata-storage
```

`vue` वैकल्पिक peer dependency है (`>= 3.5.26`)।

## बिना Provider का इस्तेमाल (सुझाया गया, 2.5.0+) {#provider-free-usage-recommended-250}

प्लगइन इंस्टॉल करने की ज़रूरत नहीं। `defineStorage()` से एक इंस्टेंस बनाएँ, `createStrataComposables()` से कंपोज़ेबल को उससे जोड़ें, फिर उन्हें किसी भी कंपोनेंट के `setup()` में इस्तेमाल करें।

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

`useStorage(key, defaultValue?, options?)`, `{ value, loading, error, refresh, update, remove }` लौटाता है; `value` एक रिएक्टिव `Ref` है, और `update(next)` लिखता है (या `next` `null` हो तो हटाता है)। कंपोज़ेबल को पहले से न जोड़ना हो, तो साथ आने वाले कंपोज़ेबल (`useStorage`, `useStorageQuery`, `useStorageTTL`, `useStorageSize`) आख़िरी आर्ग्युमेंट में वैकल्पिक `Strata` इंस्टेंस भी लेते हैं।

इंस्टेंस सीधे भी इस्तेमाल हो सकता है; वह तुरंत चलता है, सेटअप की कोई कॉल नहीं चाहिए:

```typescript
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
```

## प्लगइन वाला सेटअप (पुराना तरीक़ा) {#plugin-based-setup-classic}

जिन ऐप को डिपेंडेंसी इंजेक्शन पसंद है, उनके लिए `StrataPlugin` अब भी चलता है। इसे एक बार इंस्टॉल करें; फिर कंपोज़ेबल Vue के `provide`/`inject` से इंस्टेंस ले लेते हैं।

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

## कंपोज़ेबल {#composables}

### `useStorage` से दोतरफ़ा बाइंडिंग {#two-way-binding-with-usestorage}

`useStorage`, `{ value, update, ... }` लौटाता है (सीधा ref नहीं)। `v-model` चलाने के लिए इसे `computed` के getter/setter में लपेटें।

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

### `useStorage` से ऑब्जेक्ट की रिएक्टिव स्थिति {#reactive-object-state-with-usestorage}

सेटिंग का पूरा ऑब्जेक्ट एक की में रखें और `v-model` के लिए उसकी नक़ल लोकल `reactive` में बनाएँ।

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

## प्लगइन इंस्टॉल करना {#plugin-installation}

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

## उन्नत उदाहरण {#advanced-examples}

### रिएक्टिव क्वेरी {#reactive-queries}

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

### फ़ॉर्म का डेटा बनाए रखना {#form-persistence}

साथ आने वाले `useStorage` कंपोज़ेबल से ड्राफ़्ट बनाए रखें: स्टोर किए ऑब्जेक्ट की नक़ल लोकल `reactive` में बनाएँ और हर बदलाव पर उसे वापस लिखें। (बार-बार इस्तेमाल होने वाले रूप के लिए [Vue कंपोज़ेबल के उदाहरण](../vue-composables.md) में `useFormPersistence` कंपोज़ेबल देखें।)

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

## यह भी देखें {#see-also}

- [Vue कंपोज़ेबल का उदाहरण](../vue-composables.md)
- [React के उदाहरण](./react.md)
- [Angular के उदाहरण](./angular.md)