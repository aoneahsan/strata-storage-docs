---
title: "Vue का स्टोरेज कंपोज़ेबल"
topics: [examples, vue]
description: "एक Strata Storage इंस्टेंस पर Vue कंपोज़ेबल: छोटी वैल्यू localStorage में रखें, टैब के बीच सिंक करें, mount पर वापस लाएँ और unmount पर सब्सक्रिप्शन बंद करें।"
---

# Vue का स्टोरेज कंपोज़ेबल

Vue कंपोज़ेबल ब्राउज़र की छोटी स्थिति के लिए एक Strata इंस्टेंस को लपेट सकता है। यह उदाहरण `localStorage` चुनता है, टैब के बीच सिंक चालू करता है, mount पर वैल्यू वापस लाता है और unmount पर सब्सक्रिप्शन बंद करता है। यह सर्वर का सेशन या कई यूज़र वाला डेटाबेस नहीं है।

- [कंपोज़ेबल](#composable)
- [इस्तेमाल और सीमाएँ](#usage)

<a id="composable"></a>
## 🧩 कंपोज़ेबल {#composable}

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
## 🔄 इस्तेमाल और सीमाएँ {#usage}

कंपोनेंट के `setup()` से `useStoredValue('draft-title', '')` कॉल करें और लौटी हुई `value` को `save()` से बदलें। `shallowRef` पूरी वैल्यू बदलने पर नज़र रखता है, ऑब्जेक्ट के अंदर हुए बदलाव पर नहीं। `ready` true होने तक इंतज़ार की स्थिति दिखाएँ, और `error` आने पर दोबारा कोशिश का विकल्प।

सिर्फ़ सब्सक्रिप्शन से टैब के बीच सिंक चालू नहीं होता; ऊपर का इंस्टेंस `sync.enabled` कॉन्फ़िगर करता है। `localStorage` अडैप्टर लोकल और दूसरे टैब, दोनों के बदलाव भेजता है। कोई और अडैप्टर चुनना हो, तो उसके नाम के लिए सार्वजनिक `StorageType` टाइप इस्तेमाल करें और जाँच लें कि वह बदलाव पर नज़र रखता है या नहीं। `indexedDB` अडैप्टर अभी `observable: false` बताता है, इसलिए सब्सक्रिप्शन का यह तरीक़ा उस पर जैसा का तैसा कॉपी न करें।
