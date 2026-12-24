---
title: "समय-सीमा (TTL) की गाइड"
topics: [ttl, expiry]
description: "Strata Storage की कीज़ को सापेक्ष TTL, तय तारीख़ या खिसकती समय-सीमा दें, किसी की की समय-सीमा देखें और बदलें, और सफ़ाई कॉन्फ़िगर करें।"
---

# समय-सीमा (TTL) की गाइड

`ttl` मिलीसेकंड में अवधि है। `expireAt` कोई `Date` या epoch मिलीसेकंड वाला तय टाइमस्टैंप है। समय-सीमा पार कर चुकी की पढ़ने पर `null` आता है।

## क्विक स्टार्ट {#quick-start}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  ttl: { autoCleanup: true, cleanupInterval: 60_000 },
});

await storage.set('draft', { title: 'First draft' }, {
  ttl: 3_600_000,
});
const draft = await storage.get<{ title: string }>('draft');
```

`defineStorage()` वेब अडैप्टर रजिस्टर करता है और पहले इस्तेमाल पर शुरू होता है। Capacitor ऐप में नेटिव अडैप्टर चुनने से पहले `registerCapacitorAdapters(storage)` कॉल करें।

## समय-सीमा के विकल्प {#expiration-options}

```typescript
await storage.set('short_cache', data, { ttl: 300_000 });
await storage.set('daily_cache', data, {
  expireAt: new Date('2027-01-01T00:00:00Z'),
});
await storage.set('active_session', data, {
  ttl: 1_800_000,
  sliding: true,
});
```

`sliding: true` इस्तेमाल होने पर चीज़ की समय-सीमा बढ़ाता है। `expireAfter`, **तय समय** वाले `expireAt` का ही पुराना नाम है, जो अब भी चलता है; अभी से गिनी अवधि के लिए `ttl` इस्तेमाल करें।

## समय-सीमा देखना और बदलना {#inspect-and-change-expiry}

```typescript
const remainingMs = await storage.getTTL('short_cache');
await storage.extendTTL('short_cache', 60_000);
const expiring = await storage.getExpiring(300_000);
await storage.persist('short_cache');
const removed = await storage.cleanupExpired();
```

की पर समय-सीमा न हो, तो `getTTL()` `null` लौटाता है। `extendTTL()` के लिए की पहले से होनी चाहिए। `persist()` उसकी समय-सीमा हटाता है। `getExpiring()` माँगी गई अवधि के अंदर ख़त्म होने वाली कीज़ और उनके `expiresIn` लौटाता है। `cleanupExpired()` बताता है कि कितनी चीज़ें हटीं। सार्वजनिक `Strata` इंस्टेंस पर `setTTL()` नाम का मेथड नहीं है; नई समय-सीमा चाहिए, तो वैल्यू को नए `ttl` या `expireAt` के साथ फिर से लिखें।

## सफ़ाई का कॉन्फ़िगरेशन {#cleanup-configuration}

`StrataConfig.ttl` में `defaultTTL`, `cleanupInterval`, `autoCleanup`, `batchSize`, `slidingTTL` और `onExpire` चलते हैं। सफ़ाई का डिफ़ॉल्ट अंतराल 60 सेकंड है; `autoCleanup: false` समय-समय की सफ़ाई बंद करता है। तब भी पढ़ते समय वैल्यू को ख़त्म हो चुकी माना जा सकता है।

## यह भी देखें {#see-also}

- [TTL API रेफ़रेंस](../../api/features/ttl.md)
- [कैशिंग के पैटर्न](../patterns/caching.md)
