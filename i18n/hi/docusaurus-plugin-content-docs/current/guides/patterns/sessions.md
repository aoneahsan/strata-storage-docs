---
title: "सेशन की स्थिति के पैटर्न"
topics: [session, ttl, web]
description: "क्लाइंट पर सेशन की स्थिति Strata Storage में रखें, एक टैब तक या रीलोड के बाद भी, साइन आउट पर साफ़ करें, और साइन इन व अधिकार सर्वर पर छोड़ें।"
---

# सेशन की स्थिति के पैटर्न

Strata Storage **क्लाइंट की स्थिति** एक ब्राउज़र टैब तक या रीलोड के बाद भी रख सकता है। यह सर्वर के साइन इन सेशन को न बनाता है, न जाँचता है, न रद्द करता है, न सिंक करता है। साइन इन और अधिकार सर्वर पर रखें; ऐप को ब्राउज़र के सेशन की लॉगिन जानकारी चाहिए, तो सर्वर से `HttpOnly` cookie दें।

## एक टैब की स्थिति {#tab-scoped-state}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  namespace: 'checkout-draft',
  defaultStorages: ['sessionStorage', 'memory'],
});

await storage.set('step', 2, {
  storage: 'sessionStorage',
  ttl: 1_800_000,
});
const step = await storage.get<number>('step', {
  storage: 'sessionStorage',
});
```

`sessionStorage` उसी टैब में रीलोड के बाद भी रहता है, पर उसी टैब तक सीमित है। टैब बंद होने के बाद भी स्थिति चाहिए, तो `localStorage` या `indexedDB` साफ़-साफ़ चुनें और ध्यान रखें कि डेटा ज़्यादा समय तक रहेगा।

## साइन आउट पर सफ़ाई {#sign-out-cleanup}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'sessionStorage' });
for (const key of keys) {
  await storage.remove(key, { storage: 'sessionStorage' });
}
```

सर्वर साइन इन सेशन ख़त्म कर दे, उसके बाद साइन आउट पर ऐप की स्थिति साफ़ करें। मेल खाने वाली सारी कीज़ इसी इंस्टेंस की हों, तो `clear({ storage: 'sessionStorage', prefix: 'draft:' })` भी चलेगा।

## नेटिव स्थिति {#native-state}

Capacitor ऐप `registerCapacitorAdapters(storage)` कॉल करने के बाद संवेदनशील लोकल वैल्यू के लिए `secure` चुन सकता है। सार्वजनिक `StorageOptions` में बायोमेट्रिक का संदेश या Keychain की पहुँच का विकल्प नहीं है; सपोर्ट की हद [iOS](../platforms/ios.md) और [Android](../platforms/android.md) गाइड में लिखी है। नेटिव में डेटा टिकता है या नहीं, यह डिवाइस पर जाँचें।

## यह भी देखें {#see-also}

- [TTL गाइड](../features/ttl.md)
- [सिंक गाइड](../features/sync.md)
- [यूज़र के साइन इन का उदाहरण](../../examples/user-auth.md)
- [लोकल शॉपिंग कार्ट](../../examples/shopping-cart.md)
