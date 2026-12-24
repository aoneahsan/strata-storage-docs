---
description: "在 Vue 3 中使用 Strata Storage：不需要 provider 的组合式函数、经典插件、用 useStorage 双向绑定、响应式对象状态和响应式查询。"
---

# Vue 框架示例

在 Vue 3 应用中使用 Strata Storage。

## 安装 {#installation}

```bash
yarn add strata-storage
```

`vue` 是可选的 peer 依赖（`>= 3.5.26`）。

## 不需要 provider 的用法（推荐，2.5.0+） {#provider-free-usage-recommended-250}

不需要安装插件。用 `defineStorage()` 创建一个实例，用 `createStrataComposables()` 把组合式函数绑定到它，然后在任何组件的 `setup()` 中使用。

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

`useStorage(key, defaultValue?, options?)` 返回 `{ value, loading, error, refresh, update, remove }`，其中 `value` 是响应式的 `Ref`，`update(next)` 执行写入（`next` 为 `null` 时则删除）。如果不想预先绑定，内置的组合式函数（`useStorage`、`useStorageQuery`、`useStorageTTL`、`useStorageSize`）也接受可选的 `Strata` 实例作为最后一个参数。

你也可以直接使用实例，它立即可用，不需要任何设置调用：

```typescript
import { storage } from './storage';

await storage.set('lastSeen', Date.now());
```

## 基于插件的设置（经典） {#plugin-based-setup-classic}

对于更喜欢依赖注入的应用，`StrataPlugin` 仍然有效。安装一次之后，组合式函数会从 Vue 的 `provide`/`inject` 中取得实例。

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

## 组合式函数 {#composables}

### 用 `useStorage` 双向绑定 {#two-way-binding-with-usestorage}

`useStorage` 返回 `{ value, update, ... }`（不是单独的 ref）。请把它包进带 getter/setter 的 `computed`，以便用于 `v-model`。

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

### 用 `useStorage` 管理响应式对象状态 {#reactive-object-state-with-usestorage}

把整个设置对象存在一个键下，并映射到本地的 `reactive` 中，供 `v-model` 使用。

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

## 安装插件 {#plugin-installation}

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

## 进阶示例 {#advanced-examples}

### 响应式查询 {#reactive-queries}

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

### 保存表单 {#form-persistence}

用内置的组合式函数 `useStorage` 保存草稿：把存储的对象映射到本地的 `reactive`，并在每次编辑时写回。（可复用的包装见 [Vue 组合式函数示例](../vue-composables.md)中的 `useFormPersistence`。）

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

## 另请参阅 {#see-also}

- [Vue 组合式函数示例](../vue-composables.md)
- [React 示例](./react.md)
- [Angular 示例](./angular.md)