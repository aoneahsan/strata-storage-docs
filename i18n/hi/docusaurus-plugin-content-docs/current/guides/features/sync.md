---
title: "टैब के बीच सिंक"
topics: [sync, web]
description: "Strata Storage की वैल्यू बदलने पर दूसरे ब्राउज़र टैब को ख़बर दें: पहले BroadcastChannel, localStorage के लिए storage इवेंट का फ़ॉलबैक, कॉन्फ़िगरेशन और सीमाएँ।"
---

# टैब के बीच सिंक की गाइड

वैल्यू बदलने पर Strata Storage दूसरे ब्राउज़र टैब को ख़बर दे सकता है। मुख्य रास्ता `BroadcastChannel` है। ब्राउज़र का `storage` इवेंट `localStorage` के लिए फ़ॉलबैक है; `sessionStorage` उस इवेंट से दूसरे टैब तक नहीं पहुँचता।

## क्विक स्टार्ट {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['localStorage', 'memory'],
  sync: { enabled: true, storages: ['localStorage'] },
});

const unsubscribe = storage.subscribe((change) => {
  if (change.source === 'remote' && change.key === 'draft') {
    // Reload this key into your own UI state.
  }
});

await storage.set('draft', { title: 'First draft' }, {
  storage: 'localStorage',
});

// When the screen or app shell is removed:
unsubscribe();
```

जिस टैब को दूसरे टैब की ख़बर मिले, वह की को फिर से पढ़े। यह ख़बर एक ही समय की दो लिखाइयों को आपस में मिलाती नहीं है।

## कॉन्फ़िगरेशन {#configuration}

```typescript
const storage = defineStorage({
  sync: {
    enabled: true,
    storages: ['localStorage', 'indexedDB'],
    conflictResolution: 'latest',
  },
});
```

`sync` में `enabled`, `storages` और `conflictResolution` (`'latest'`, `'merge'` या कॉलबैक) चलते हैं। हर कॉल के लिए `syncEnabled` विकल्प या सबसे ऊपर के स्तर पर `onLog` hook नहीं है। किसी की को लोकल ही रखना हो, तो उसे ऐसे स्टोरेज में रखें जो सिंक की सूची में न हो, या अलग इंस्टेंस इस्तेमाल करें।

## सीमाएँ {#limits}

- `sessionStorage` एक टैब तक सीमित है; उसे टैब के बीच का फ़ॉलबैक न बनाएँ।
- `localStorage` पर storage इवेंट दूसरे टैब की लिखाई से आता है, मौजूदा टैब की लिखाई से नहीं।
- iOS और Android में नेटिव स्टोरेज के व्यवहार की जाँच डिवाइस पर करनी होगी; ब्राउज़र की यह गाइड डिवाइस के बीच सिंक का सबूत नहीं है।

## यह भी देखें {#see-also}

- [सिंक API रेफ़रेंस](../../api/features/sync.md)
- [वेब प्लैटफ़ॉर्म गाइड](../platforms/web.md)
- [लोकल शॉपिंग कार्ट](../../examples/shopping-cart.md)
- [React Hooks के उदाहरण](../../examples/react-hooks.md)
