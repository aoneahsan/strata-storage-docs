---
title: "دالة تركيبية للتخزين في Vue"
topics: [examples, vue]
description: "دالة تركيبية في Vue فوق مثيل Strata Storage واحد: حفظ قيمة صغيرة في localStorage ومزامنتها بين علامات التبويب واستعادتها وإلغاء الاشتراك."
---

# دالة تركيبية للتخزين في Vue

يمكن لدالة Vue التركيبية أن تغلّف مثيل Strata واحدًا لحالة صغيرة في المتصفح. يختار هذا المثال `localStorage`، ويفعّل المزامنة بين علامات التبويب، ويستعيد القيمة عند تركيب المكوّن، ويلغي الاشتراك عند إزالته. وهو ليس جلسة على خادم ولا قاعدة بيانات متعددة المستخدمين.

- [الدالة التركيبية](#composable)
- [الاستخدام والحدود](#usage)

<a id="composable"></a>
## 🧩 الدالة التركيبية {#composable}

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
## 🔄 الاستخدام والحدود {#usage}

تُستدعى `useStoredValue('draft-title', '')` من `setup()` في المكوّن، وتُستبدل `value` المعادة عبر `save()`. يتابع `shallowRef` الاستبدال، لا التعديلات العميقة داخل كائن. تُعرض حالة انتظار حتى تصبح `ready` هي true، وإعادة محاولة عندما يكون `error` مضبوطًا.

لا يفعّل الاشتراك وحده المزامنة بين علامات التبويب؛ فالمثيل أعلاه يضبط `sync.enabled`. ويرسل محوّل `localStorage` التغييرات المحلية والبعيدة. وعند اختيار محوّل آخر، يُستخدم النوع العام `StorageType` لاسمه ويُتحقق من أنه يراقب التغييرات. ويعلن محوّل `indexedDB` حاليًا `observable: false`، فلا يجوز نسخ نمط الاشتراك هذا إليه كما هو.
