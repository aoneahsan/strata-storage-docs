---
title: "Vue اسٹوریج کمپوزیبل"
topics: [examples, vue]
description: "ایک Strata Storage انسٹنس پر Vue کمپوزیبل: چھوٹی ویلیو localStorage میں رکھیں، ٹیبز میں سنک کریں، mount پر واپس لائیں اور unmount پر سبسکرپشن بند کریں۔"
---

# Vue اسٹوریج کمپوزیبل

براؤزر کی چھوٹی حالت کے لیے Vue کمپوزیبل ایک Strata انسٹنس کو لپیٹ سکتا ہے۔ یہ مثال `localStorage` چنتی ہے، ٹیبز کے درمیان سنک آن کرتی ہے، mount پر ویلیو واپس لاتی ہے اور unmount پر سبسکرپشن بند کرتی ہے۔ یہ سرور کا سیشن یا کئی صارفین کا ڈیٹابیس نہیں ہے۔

- [کمپوزیبل](#composable)
- [استعمال اور حدود](#usage)

<a id="composable"></a>
## 🧩 کمپوزیبل {#composable}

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
## 🔄 استعمال اور حدود {#usage}

کمپونینٹ کے `setup()` سے `useStoredValue('draft-title', '')` کال کریں اور لوٹائی گئی `value` کو `save()` سے بدلیں۔ `shallowRef` ویلیو کے بدلے جانے کو پہچانتا ہے، آبجیکٹ کے اندر کی تبدیلیوں کو نہیں۔ `ready` کے true ہونے تک انتظار کی حالت دکھائیں، اور `error` آنے پر دوبارہ کوشش کا بٹن۔

صرف سبسکرپشن سے ٹیبز کے درمیان سنک آن نہیں ہوتا؛ اوپر کے انسٹنس میں `sync.enabled` کنفیگر ہے۔ `localStorage` اڈاپٹر مقامی اور دوسرے ٹیبز کی تبدیلیوں کی خبر دیتا ہے۔ کوئی اور اڈاپٹر چنیں تو اس کے نام کے لیے عوامی `StorageType` ٹائپ استعمال کریں اور دیکھ لیں کہ وہ تبدیلیوں پر نظر رکھتا ہے یا نہیں۔ `indexedDB` اڈاپٹر ابھی `observable: false` بتاتا ہے، اس لیے سبسکرپشن کا یہ طریقہ اس پر جوں کا توں کاپی نہ کریں۔
