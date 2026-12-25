---
title: "कैशिंग के पैटर्न"
topics: [cache, ttl, web]
description: "Strata Storage से वैल्यू कैश करें: पहले कैश से पढ़ना, TTL से ताज़गी, स्रोत बदलने पर एंट्री हटाना, Cache API अडैप्टर और प्लैटफ़ॉर्म के स्टोरेज की सीमाएँ।"
---

# Strata Storage से कैशिंग के पैटर्न

कैश की हर एंट्री के पास एक की, ताज़गी की सीमा और स्रोत बदलने पर उसे हटाने का तरीक़ा होना चाहिए। Strata Storage की-वैल्यू के काम और TTL देता है; कैश की हुई वैल्यू इस्तेमाल करना कब ठीक है, यह आपका ऐप तय करता है।

## पहले कैश, फिर स्रोत {#cache-aside-pattern}

```typescript
import { defineStorage } from 'strata-storage';

const cache = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

async function getCached<T>(
  key: string,
  fetchFresh: () => Promise<T>,
  ttl: number,
): Promise<T> {
  const cached = await cache.get<T>(key);
  if (cached !== null) return cached;

  const value = await fetchFresh();
  await cache.set(key, value, { ttl });
  return value;
}
```

`defineStorage()` वेब अडैप्टर रजिस्टर करता है। `defaultStorages` का पहला उपलब्ध नाम डिफ़ॉल्ट बनता है। समय-सीमा पार कर चुकी की पढ़ने पर `null` आता है; अगली रिक्वेस्ट `fetchFresh` कॉल करती है।

## कैश की एंट्री हटाना {#invalidation}

```typescript
await cache.remove('product:123');

const keys = await cache.keys(/^product:/);
for (const key of keys) {
  await cache.remove(key);
}
```

एक Strata इंस्टेंस में कई अडैप्टर रजिस्टर हों और ठीक उसी स्टोरेज पर काम करना हो, तो हर कॉल पर `{ storage: 'indexedDB' }` दें। की का namespace और असली प्रीफ़िक्स, कैश हटाने के पैटर्न से अलग चीज़ें हैं।

## Cache API अडैप्टर {#cache-api-adapter}

Strata का `cache` अडैप्टर ब्राउज़र के Cache स्टोरेज में **स्ट्रिंग की वाली, JSON में बदली जा सकने वाली वैल्यू** रखता है। ब्राउज़र के अपने `Request` या `Response` ऑब्जेक्ट इससे वापस नहीं मिलते। HTTP रिक्वेस्ट/जवाब का मिलान चाहिए, तो ब्राउज़र का Cache API सीधे इस्तेमाल करें, या जवाब की सामग्री को Strata में सीरियलाइज़ हो सकने वाली वैल्यू बनाकर रखें।

```typescript
await cache.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});
```

अडैप्टर सपोर्ट वाले ब्राउज़र के उस पेज में उपलब्ध है जहाँ `window.caches` हो; मौजूदा कोड service worker के ग्लोबल स्कोप में नहीं चलता।

## प्लैटफ़ॉर्म की सीमाएँ {#platform-limits}

यह पैकेज क्लाइंट पर चलने वाला की-वैल्यू स्टोरेज है। इसमें सर्वर का साझा कैश या Node का SQLite स्टोरेज नहीं है। Capacitor ऐप में `sqlite` या `preferences` चुनने से पहले नेटिव अडैप्टर रजिस्टर करें; [Capacitor गाइड](../platforms/capacitor.md) देखें।

## यह भी देखें {#see-also}

- [TTL गाइड](../features/ttl.md)
- [Cache अडैप्टर](../../api/adapters/web/cache.md)
- [स्टोरेज के काम को मापना](../../examples/performance.md)
