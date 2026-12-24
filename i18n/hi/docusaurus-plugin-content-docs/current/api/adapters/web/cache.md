---
description: "Strata Storage के cache अडैप्टर से JSON वैल्यू ब्राउज़र के Cache Storage में रखें: सेटअप, उपलब्धता, कैश के नाम, और रिक्वेस्ट कैश करने से इसका फ़र्क़।"
---

# Cache अडैप्टर

Strata का की/वैल्यू डेटा ब्राउज़र के Cache API में रखें।

## सेटअप {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cache: { cacheName: 'myapp-data-v1' } },
});

await storage.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});

const cached = await storage.get<{ items: string[] }>('api:/items', {
  storage: 'cache',
});
```

यह अडैप्टर **स्ट्रिंग कीज़ और JSON में बदली जा सकने वाली वैल्यू** इस्तेमाल करता है। डेटा Cache API के जवाबों के अंदर JSON बनकर रहता है; `storage.get()` से मिलने वाली वैल्यू के तौर पर `Request` या `Response` स्टोर नहीं होता। HTTP रिक्वेस्ट का मिलान या `Response` ऑब्जेक्ट चाहिए, तो ब्राउज़र का Cache API सीधे इस्तेमाल करें।

## उपलब्धता और व्यवहार {#availability-and-behavior}

मौजूदा अडैप्टर को `window` और `window.caches` चाहिए। यह सपोर्ट वाले ब्राउज़र के पेज से उपलब्ध है, service worker के ग्लोबल स्कोप से नहीं। Cache API की उपलब्धता और स्टोरेज का कोटा ब्राउज़र और ऑरिजिन पर निर्भर है। वैल्यू की समय-सीमा Strata का TTL संभालता है; समय-सीमा पार कर चुकी वैल्यू पुराने जवाब वाला फ़ॉलबैक नहीं है।

`StrataConfig.adapters.cache` में `cacheName` दिया जा सकता है। हर कॉल के `StorageOptions` में Cache API के मिलान वाले फ़्लैग, जैसे `ignoreSearch`, `ignoreMethod` या `ignoreVary`, नहीं चलते।

```typescript
const keys = await storage.keys(/^api:/, { storage: 'cache' });
for (const key of keys) {
  await storage.remove(key, { storage: 'cache' });
}
```

## यह भी देखें {#see-also}

- [ऑफ़लाइन सपोर्ट का उदाहरण](../../../examples/offline-support.md)
- [TTL गाइड](../../../guides/features/ttl.md)
