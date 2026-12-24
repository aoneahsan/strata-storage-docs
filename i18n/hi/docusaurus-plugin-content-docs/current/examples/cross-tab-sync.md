---
description: "Strata Storage के बदलाव के इवेंट से हर ब्राउज़र टैब में थीम ताज़ा रखें। सूचना से लिखाइयाँ एक साथ पूरी होने वाली नहीं बनतीं और साइन इन सेशन सिंक नहीं होता।"
---

# टैब के बीच बदलाव के उदाहरण

किसी साझा अडैप्टर में बदलाव हो और उसमें इसका सपोर्ट हो, तो Strata दूसरे ब्राउज़र टैब को ख़बर दे सकता है। इस ख़बर से स्क्रीन ताज़ा करने में मदद मिलती है; इससे एक ही समय की दो लिखाइयाँ आपस में सुलझ नहीं जातीं और साइन इन किया सेशन सिंक नहीं होता।

## थीम को ताज़ा रखना {#keep-a-theme-view-current}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  sync: { enabled: true, storages: ['localStorage'] },
});

async function applySavedTheme(): Promise<void> {
  const theme = await storage.get<'light' | 'dark'>('theme', {
    storage: 'localStorage',
  });
  document.documentElement.dataset.theme = theme ?? 'light';
}

const unsubscribe = storage.subscribe(change => {
  if (change.key === 'theme' && change.source === 'remote') {
    void applySavedTheme();
  }
});

await applySavedTheme();
await storage.set('theme', 'dark', { storage: 'localStorage' });
// Call unsubscribe() when this view is removed.
```

जिस टैब को दूसरे टैब का इवेंट मिलता है, वह वैल्यू फिर से पढ़ता है; इवेंट ख़ुद कोई टिकाऊ रिकॉर्ड नहीं है। अपने ब्राउज़र में दो असली टैब और एक रीलोड के साथ जाँचें।

## साइन इन की हद {#authentication-boundary}

लॉगिन जानकारी और सेशन सही है या नहीं, यह अपने सर्वर या पहचान देने वाली सेवा के पास रखें। साइन इन का टोकन `localStorage` में न रखें और Strata से दूसरे टैब को न भेजें। सेशन पहले से सर्वर के पास हो, तो ऐसा इशारा भेजा जा सकता है जिसमें कुछ गुप्त न हो, और दूसरे टैब सर्वर से फिर पूछ लें:

```typescript
const stopSessionHints = storage.subscribe(change => {
  if (change.key === 'session-check' && change.source === 'remote') {
    void refreshSessionFromServer();
  }
});

await storage.set('session-check', Date.now(), {
  storage: 'localStorage',
});
// Call stopSessionHints() when this view is removed.
```

इस इशारे से कोई टैब न साइन इन होता है, न साइन आउट। सेशन की स्थिति सिर्फ़ सर्वर के जवाब से तय होती है।

## सीमाएँ {#limits}

- मेमोरी एक पेज या प्रोसेस तक ही रहती है, इसलिए उससे टैब के बीच ख़बर नहीं पहुँचती।
- सब्सक्रिप्शन जिसने बनाया, उसके हटने पर सब्सक्रिप्शन भी बंद करना होगा।
- एक ही वैल्यू को कई टैब बदलें, तो टकराव अब भी हो सकता है। क्रम और एक ही बार होना ज़रूरी हो, तो सर्वर पर काम कराएँ या तालमेल का कोई और तरीक़ा रखें।
- `StorageOptions` में हर कॉल के लिए `syncEnabled` जैसा स्विच नहीं है। सिंक इंस्टेंस पर कॉन्फ़िगर करें और अडैप्टर सोच-समझकर चुनें।

कॉन्फ़िगरेशन में क्या-क्या है, यह [सिंक का रेफ़रेंस](../api/features/sync.md) में देखें।
