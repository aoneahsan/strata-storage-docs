---
title: "Vue 存储组合式函数"
topics: [examples, vue]
description: "基于一个 Strata Storage 实例的 Vue 组合式函数：在 localStorage 中保存小型值，跨标签页同步，挂载时恢复，卸载时取消订阅。"
---

# Vue 存储组合式函数

Vue 组合式函数可以包装一个 Strata 实例，用于少量的浏览器状态。这个示例选择 `localStorage`，开启跨标签页同步，在挂载时恢复值，在卸载时取消订阅。它不是服务器会话，也不是多用户数据库。

- [组合式函数](#composable)
- [用法和限制](#usage)

<a id="composable"></a>
## 🧩 组合式函数 {#composable}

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
## 🔄 用法和限制 {#usage}

在组件的 `setup()` 中调用 `useStoredValue('draft-title', '')`，并通过 `save()` 替换返回的 `value`。`shallowRef` 跟踪的是整体替换，不是对象深层的修改。请在 `ready` 变为 true 之前显示等待状态，并在 `error` 有值时显示重试。

仅有订阅不会开启跨标签页同步；上面的实例配置了 `sync.enabled`。`localStorage` 适配器会发出本地和远程变更。如果选择其他适配器，请用公开的 `StorageType` 类型表示它的名称，并确认该适配器能否监听变化。`indexedDB` 适配器目前报告 `observable: false`，所以不能把这种订阅写法原样用在它上面。
