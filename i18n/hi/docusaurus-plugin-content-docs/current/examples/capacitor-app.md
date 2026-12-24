---
description: "Capacitor ऐप के लिए Strata Storage का इंस्टेंस: नेटिव अडैप्टर रजिस्टर करें, हर प्लैटफ़ॉर्म के लिए स्टोर चुनें, ऐप की स्थिति बनाए रखें और iOS या Android फ़ोन पर जाँचें।"
---

# Capacitor ऐप के उदाहरण

नेटिव अडैप्टर रजिस्टर करने के बाद Capacitor ऐप वेब, iOS और Android पर वही `set()` और `get()` कॉल इस्तेमाल कर सकता है। ब्राउज़र बिल्ड से वेब अडैप्टर की जाँच होती है; नेटिव में डेटा टिकता है या नहीं, यह डिवाइस पर ही जाँचना होगा।

## Capacitor का बुनियादी सेटअप {#basic-capacitor-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  namespace: 'my-app',
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');
```

यह इंस्टेंस ऐप शुरू होते समय एक बार बनाएँ और सभी स्क्रीन के साथ साझा करें। पहले नेटिव काम से पहले `registerCapacitorAdapters()` कॉल करें।

## प्लैटफ़ॉर्म के हिसाब से स्टोरेज {#platform-specific-storage}

```typescript
if (native) {
  await storage.set('theme', 'dark', { storage: 'preferences' });
  await storage.set('offline-draft', draft, { storage: 'sqlite' });
  await storage.set('device-credential', credential, { storage: 'secure' });
} else {
  await storage.set('theme', 'dark', { storage: 'localStorage' });
  await storage.set('offline-draft', draft, { storage: 'indexedDB' });
}
```

नाम देकर चुना गया नेटिव स्टोरेज आम ब्राउज़र में उपलब्ध नहीं होता। साझा कोड के लिए ब्राउज़र का फ़ॉलबैक चुनें; नेटिव उपलब्धता और लिखकर वापस पढ़ना, दोनों डिवाइस पर जाँचें।

## बायोमेट्रिक पुष्टि {#biometric-authentication}

Strata के `secure` अडैप्टर में न बायोमेट्रिक का संदेश है, न `biometricOnly` विकल्प। ऐप को बायोमेट्रिक जाँच चाहिए, तो उसे पुष्टि का अलग तरीक़ा चुनना और परखना होगा। उस जाँच से यह पक्का नहीं होता कि Strata से लिखी वैल्यू बाद में पढ़ते समय भी बायोमेट्रिक के पीछे रहेगी।

## ऐप की स्थिति बनाए रखना {#app-state-persistence}

```typescript
import { App } from '@capacitor/app';

const listener = await App.addListener('appStateChange', async ({ isActive }) => {
  if (!isActive) {
    await storage.set('lastPauseAt', Date.now(), {
      storage: native ? 'preferences' : 'localStorage',
    });
  }
});

// Remove the listener when the app shell is disposed.
await listener.remove();
```

दोबारा शुरू करने पर डेटा टिकता है या नहीं, और हर अडैप्टर ठीक चलता है या नहीं, यह [डिवाइस पर जाँच की गाइड](../guides/platforms/device-verification.md) से परखें। डेटा टिकना ज़रूरी हो, तो लिखाई पूरी होने का इंतज़ार करें; ऐप की स्थिति बदलने का इवेंट उसकी जगह नहीं लेता।

## यह भी देखें {#see-also}

- [Capacitor प्लैटफ़ॉर्म गाइड](../guides/platforms/capacitor.md)
- [नेटिव अडैप्टर का रेफ़रेंस](../api/adapters/README.md)
