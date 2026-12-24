---
description: "Vue 3 で Strata Storage を使う：プロバイダー不要のコンポーザブル、従来のプラグイン、useStorage での双方向バインディング、リアクティブなオブジェクトとクエリ。"
---

# Vue のサンプル

Vue 3 アプリで Strata Storage を使う方法です。

## インストール {#installation}

```bash
yarn add strata-storage
```

`vue` は任意のピア依存です（`>= 3.5.26`）。

## プロバイダー不要の使い方（推奨、2.5.0 以降） {#provider-free-usage-recommended-250}

プラグインのインストールは不要です。`defineStorage()` でインスタンスを 1 つ作り、`createStrataComposables()` でコンポーザブルを結び付ければ、どのコンポーネントの `setup()` でも使えます。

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

`useStorage(key, defaultValue?, options?)` は `{ value, loading, error, refresh, update, remove }` を返します。`value` はリアクティブな `Ref` で、`update(next)` は値を書き込みます（`next` が `null` なら削除します）。先に結び付けたくない場合は、組み込みのコンポーザブル（`useStorage`、`useStorageQuery`、`useStorageTTL`、`useStorageSize`）の最後の引数に、`Strata` のインスタンスを渡すこともできます。

インスタンスを直接使うこともできます。準備の呼び出しは不要で、すぐに動きます。

```typescript
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
```

## プラグインを使う準備（従来の方法） {#plugin-based-setup-classic}

依存性の注入を使いたいアプリでは、`StrataPlugin` もこれまでどおり動きます。一度インストールすれば、コンポーザブルは Vue の `provide`/`inject` からインスタンスを取得します。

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

## コンポーザブル {#composables}

### `useStorage` での双方向バインディング {#two-way-binding-with-usestorage}

`useStorage` が返すのは `{ value, update, ... }` です（ref だけではありません）。`v-model` で使うには、`computed` の getter/setter で包みます。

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

### `useStorage` でのリアクティブなオブジェクト {#reactive-object-state-with-usestorage}

設定のオブジェクト全体を 1 つのキーに保存し、`v-model` 用にローカルの `reactive` へ写します。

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

## プラグインのインストール {#plugin-installation}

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

## 高度なサンプル {#advanced-examples}

### リアクティブなクエリ {#reactive-queries}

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

### フォームの保存 {#form-persistence}

組み込みの `useStorage` コンポーザブルで下書きを保存します。保存したオブジェクトをローカルの `reactive` へ写し、編集のたびに書き戻します。（使い回せるラッパーは、[Vue コンポーザブルのサンプル](../vue-composables.md)の `useFormPersistence` コンポーザブルをご覧ください。）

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

## 関連項目 {#see-also}

- [Vue コンポーザブルのサンプル](../vue-composables.md)
- [React のサンプル](./react.md)
- [Angular のサンプル](./angular.md)