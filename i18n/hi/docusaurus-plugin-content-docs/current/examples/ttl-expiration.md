---
title: "लोकल वैल्यू की समय-सीमा"
topics: [examples, ttl]
description: "Strata Storage में समय-सीमा के उदाहरण: सापेक्ष और तय TTL, खिसकती समय-सीमा, और किसी की की समय-सीमा देखना या बदलना; यह सर्वर के सेशन का नियम नहीं है।"
---

# लोकल वैल्यू की समय-सीमा

TTL स्टोर की हुई वैल्यू को ख़त्म होने का समय देता है। उस समय के बाद Strata `null` लौटाता है और अडैप्टर से ऐसे रिकॉर्ड साफ़ कर सकता है। समय-सीमा लोकल कैश का नियम है, सर्वर के सेशन या अधिकार की हद नहीं।

- [सापेक्ष और तय समय-सीमा](#expiry)
- [खिसकती समय-सीमा](#sliding)
- [समय-सीमा देखना और बदलना](#inspect)

<a id="expiry"></a>
## ⏱️ सापेक्ष और तय समय-सीमा {#expiry}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const options = { storage: 'memory' as const };

await storage.set('preview', { title: 'Working copy' }, {
  ...options,
  ttl: 5 * 60 * 1000,
});

await storage.set('event-data', { count: 3 }, {
  ...options,
  expireAt: Date.now() + 60 * 60 * 1000,
});

const preview = await storage.get<{ title: string }>('preview', options);
// After its expiry, preview is null.
```

`ttl` लिखने के समय से गिनी गई मिलीसेकंड की अवधि है। `expireAt` आगे की कोई `Date` या epoch मिलीसेकंड वाला टाइमस्टैंप है। बीता हुआ `expireAt` आगे की समय-सीमा नहीं बनाता; उदाहरण को अगले साल भी चलना हो, तो आज से गिनकर समय निकालें।

<a id="sliding"></a>
## 🔄 खिसकती समय-सीमा {#sliding}

```typescript
const slidingStorage = defineStorage({
  defaultStorages: ['memory'],
  ttl: {
    defaultTTL: 30 * 60 * 1000,
    slidingTTL: true,
  },
});

await slidingStorage.set('draft', 'In progress', {
  storage: 'memory',
});
const draft = await slidingStorage.get<string>('draft', {
  storage: 'memory',
});
```

`slidingTTL` और कॉन्फ़िगर किए `defaultTTL` के साथ, जिस वैल्यू का समय अभी बाक़ी है, उसकी हर सफल रीड पर समय-सीमा फिर से शुरू होती है। किसी एक लिखाई पर सिर्फ़ `sliding: true` देने से वह अवधि नहीं मिलती जो बाद की रीड को उसे बढ़ाने के लिए चाहिए।

<a id="inspect"></a>
## 🔎 समय-सीमा देखना और बदलना {#inspect}

```typescript
const remainingMs = await storage.getTTL('preview', options);
const soon = await storage.getExpiring(10 * 60 * 1000, options);
for (const item of soon) {
  const key = item.key;
  const expiresInMs = item.expiresIn;
  // Use key and expiresInMs in your UI.
}

await storage.extendTTL('preview', 5 * 60 * 1000, options);
await storage.persist('preview', options);
```

की पर समय-सीमा न हो या की ही न हो, तो `getTTL()` `null` लौटाता है। `getExpiring()`, `{ key, expiresIn }` लौटाता है, `{ key, ttl }` नहीं। `extendTTL()` मौजूदा समय-सीमा में समय जोड़ता है; `persist()` समय-सीमा हटा देता है, पर memory की वैल्यू रीलोड पर फिर भी मिट जाती है। समय-सीमा पार कर चुके रिकॉर्ड अगली रीड या तय सफ़ाई का इंतज़ार किए बिना तुरंत हटाने हों, तो `cleanupExpired(options)` चलाएँ।

कॉन्फ़िगरेशन और अडैप्टर के व्यवहार के लिए [TTL गाइड](../guides/features/ttl.md) देखें।
