---
description: "JSON डेटा Strata Storage में कैश करें और बासी एंट्री TTL से हटने दें: पढ़ते समय भरने वाला कैश, मिलती-जुलती कीज़ एक साथ हटाना, और कैश का फ़ायदा मापना।"
---

# कैश संभालने के उदाहरण

कैश तभी काम का है जब वैल्यू न मिलने पर उसे दोबारा लाया जा सके। ये उदाहरण JSON डेटा को ब्राउज़र के अडैप्टर में कैश करते हैं और बासी एंट्री TTL से हटने देते हैं। Strata का Cache अडैप्टर JSON में बदला जा सकने वाला की/वैल्यू डेटा रखता है; यह ब्राउज़र का `Request`/`Response` कैश नहीं है।

## पढ़ते समय भरने वाला कैश {#read-through-cache}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'api-cache' });

type Profile = { id: string; name: string };

async function getProfile(id: string): Promise<Profile> {
  const key = `profile:${id}`;
  const cached = await storage.get<Profile>(key, { storage: 'indexedDB' });
  if (cached !== null) return cached;

  const response = await fetch(`/api/profiles/${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error('Profile request failed');
  const profile = await response.json() as Profile;

  await storage.set(key, profile, {
    storage: 'indexedDB',
    ttl: 5 * 60 * 1000,
  });
  return profile;
}
```

एंडपॉइंट और जवाब का रूप आपके ऐप का है। सर्वर के जवाब पर भरोसा करने से पहले उसे जाँचें, और नेटवर्क से पढ़ना या लोकल लिखाई विफल हो, तो एरर दिखाएँ। कैश की हुई प्रोफ़ाइल अपना TTL ख़त्म होने तक पुरानी हो सकती है; TTL अपने डेटा के हिसाब से चुनें।

## मिलती-जुलती कीज़ एक साथ हटाना {#invalidate-a-key-family}

```typescript
await storage.clear({ storage: 'indexedDB', prefix: 'profile:' });
```

`clear()` में `prefix`, `pattern` और `olderThan` जैसे फ़िल्टर चलते हैं। कॉलबैक वाला `filter` नहीं चलता। पहले कीज़ देखनी हों, तो `storage.keys(/^profile:/, { storage: 'indexedDB' })` इस्तेमाल करें।

## अपना कैश मापें {#measure-your-cache}

`query()` के नतीजे में `{ key, value }` होता है, TTL का मेटाडेटा नहीं। इससे यह पता नहीं चलता कि कितनी एंट्री की समय-सीमा ख़त्म हो चुकी है। यह आँकड़ा काम का हो, तो कैश से कितनी बार वैल्यू मिली और कितनी बार नहीं, यह अपने ऐप में गिनें। बाइट के अनुमान के लिए `storage.size(true)` अडैप्टर के जोड़ बताता है; क्षमता या समय को तय मानने के बजाय, इसका नतीजा उसी अडैप्टर और रनटाइम पर जाँचें जो आप रिलीज़ करते हैं।

service worker में HTTP के `Response` ऑब्जेक्ट कैश करने हों, तो ब्राउज़र का Cache API सीधे इस्तेमाल करें। Strata के Cache अडैप्टर को अभी `window` चाहिए और वह service worker के स्कोप में नहीं चलता।
