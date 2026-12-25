---
description: "Strata Storage के cookies अडैप्टर से छोटी, ग़ैर-संवेदनशील वैल्यू ब्राउज़र cookie में रखें, और जानें कि cookie कम डेटा के लिए ही क्यों ठीक हैं: वे हर रिक्वेस्ट के साथ जाती हैं।"
---

# Cookie अडैप्टर

छोटी, ग़ैर-संवेदनशील वैल्यू ब्राउज़र cookie में रखें।

:::info साझा स्टोरेज
यह अडैप्टर डिफ़ॉल्ट रूप से cookie के नाम में `strata_` प्रीफ़िक्स लगाता है। यह सिर्फ़ उन्हीं वैल्यू की सूची बनाता और उन्हें मिटाता है जो Strata के स्टोरेज रैपर में लिखी गई हों। [कीज़ किसकी हैं](../../../configuration.md#key-ownership) देखें।
:::

## सेटअप {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cookies: { secure: true, sameSite: 'lax' } },
});

await storage.set('language', 'en', {
  storage: 'cookies',
  ttl: 86_400_000,
});
const language = await storage.get<string>('language', { storage: 'cookies' });
```

`StrataConfig.adapters.cookies` में `secure` और `sameSite` (`'strict'`, `'lax'` या `'none'`) दिए जा सकते हैं। ये इंस्टेंस की सेटिंग हैं, `set()` या `get()` को दिए जाने वाले विकल्प नहीं। cookie के आकार की सीमा ब्राउज़र तय करता है; यह अडैप्टर हर cookie के लिए 4 KB की सीमा बताता है।

डोमेन या पाथ सेट करना हो, तो `CookieAdapter` ख़ुद बनाकर रजिस्टर करें:

```typescript
import { Strata, CookieAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['cookies'] });
storage.registerAdapter(new CookieAdapter('strata_', {
  domain: '.example.com',
  path: '/',
  secure: true,
  sameSite: 'lax',
}));
await storage.initialize();
```

JavaScript से लिखी cookie `HttpOnly` नहीं हो सकतीं, इसलिए सेशन की गुप्त जानकारी इस अडैप्टर में न रखें। सर्वर को `HttpOnly` सेशन cookie चाहिए, तो `Set-Cookie` हेडर उसे ख़ुद भेजना होगा।

## यह भी देखें {#see-also}

- [स्टोरेज अडैप्टर](../README.md)
- [कॉन्फ़िगरेशन](../../../configuration.md)
- [यूज़र के साइन इन का उदाहरण](../../../examples/user-auth.md)
