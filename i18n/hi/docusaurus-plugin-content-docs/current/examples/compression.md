---
description: "Strata Storage में कम्प्रेशन के उदाहरण: साथ आने वाला LZ कोडेक इंस्टेंस पर चालू करें, सीमा से ऊपर अपने आप या हर कॉल पर कम्प्रेस करें, और देखें कि कितनी जगह बची।"
---

# कम्प्रेशन के उदाहरण

Strata के साथ आने वाला LZ कोडेक तब चलता है जब इंस्टेंस में `compression.enabled: true` हो। बिना कॉन्फ़िगर किए इंस्टेंस पर `compress: true` देने से कम्प्रेसर शुरू नहीं होता।

## बुनियादी कम्प्रेशन {#basic-compression}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ compression: { enabled: true } });
await storage.set('large-dataset', largeData, { compress: true });
const restored = await storage.get('large-dataset');
```

कम्प्रेस और डीकम्प्रेस एसिंक्रोनस API से होते हैं।

## अपने आप कम्प्रेशन {#automatic-compression}

```typescript
const storage = defineStorage({
  compression: {
    enabled: true,
    threshold: 1024,
    algorithm: 'lz',
  },
});

await storage.set('user-list', largeUserArray);
await storage.set('small-config', { theme: 'dark' });
```

कॉन्फ़िगर की हुई सीमा तय करती है कि डेटा कम्प्रेस करने लायक बड़ा है या नहीं। कम्प्रेशन से हर वैल्यू का आकार घटे, यह ज़रूरी नहीं।

## चुनकर कम्प्रेस करना {#selective-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });

await storage.set('api-response', jsonData, { compress: true });
await storage.set('small-config', { theme: 'dark' }, { compress: false });
```

कम्प्रेशन और एन्क्रिप्शन साथ चाहिए, तो इंस्टेंस पर दोनों चालू करें और एन्क्रिप्शन का पासवर्ड दें। Strata पहले कम्प्रेस करता है, फिर एन्क्रिप्ट:

```typescript
const storage = defineStorage({
  compression: { enabled: true },
  encryption: { enabled: true },
});

await storage.set('private-draft', draft, {
  compress: true,
  encrypt: true,
  encryptionPassword: password,
});
```

## कम्प्रेशन के आँकड़े {#compression-stats}

`CompressionManager.compress()` उसी वैल्यू का नतीजा लौटाता है जो आप उसे देते हैं; पूरे डेटाबेस में कितने बाइट बचे, यह नहीं बताता। ऐप को आकार की तुलना चाहिए, तो असली जैसा इनपुट और सच में स्टोर हुआ डेटा, दोनों मापें।

## शर्त के साथ कम्प्रेशन {#conditional-compression}

```typescript
const storage = defineStorage({ compression: { enabled: true } });
const shouldCompress = JSON.stringify(value).length >= 1024;
await storage.set('result', value, { compress: shouldCompress });
```

## एक साथ कई पर कम्प्रेशन {#bulk-compression}

सारी मौजूदा कीज़ दोबारा लिखने से उनका स्टोर किया रूप और समय-सीमा का मेटाडेटा बदल जाता है। पढ़ना, लिखना और फिर पढ़ना, और TTL की ज़रूरतें जाँच लेने के बाद ही माइग्रेट करें, और वह भी जानी-पहचानी कीज़ के सीमित समूह को।

## यह भी देखें {#see-also}

- [कम्प्रेशन गाइड](../guides/features/compression.md)
- [कॉन्फ़िगरेशन](./configuration.md)
