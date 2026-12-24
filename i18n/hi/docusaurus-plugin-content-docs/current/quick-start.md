---
sidebar_position: 3
title: "क्विक स्टार्ट: वैल्यू लिखें और पढ़ें"
sidebar_label: "क्विक स्टार्ट"
description: "Strata Storage इंस्टॉल करें, साथ आने वाले वेब अडैप्टर से पहली वैल्यू लिखें, पढ़ें और हटाएँ, अपने ऐप के लिए एक इंस्टेंस कॉन्फ़िगर करें, फिर गाइड चुनें।"
---

# क्विक स्टार्ट

पहले `set()` को एक उपलब्ध अडैप्टर चाहिए। `strata-storage/default` का `storage` इंस्टेंस मानक वेब अडैप्टर रजिस्टर करता है और पहले इस्तेमाल पर शुरू होता है। उसे न बनाना पड़ता है, न शुरू करना।

<a id="install"></a>
## 📦 इंस्टॉल करें {#install}

```bash
yarn add strata-storage
```

पैकेज सिर्फ़ ESM है और टूलचेन में [Node 24.13 या नया](https://github.com/aoneahsan/strata-storage/blob/main/package.json) चाहिए। इसकी कोई रनटाइम डिपेंडेंसी नहीं है। React, Vue, Angular, Firebase और Capacitor वाले हिस्से वैकल्पिक सब-पाथ इंपोर्ट हैं, जिनकी अपनी peer dependency होती हैं।

<a id="write-and-read-a-value"></a>
## 🛠️ वैल्यू लिखें और पढ़ें {#write-and-read-a-value}

```typescript
import { storage } from 'strata-storage/default';

await storage.set('draft', { title: 'First pass' });
const draft = await storage.get<{ title: string }>('draft');

console.log(draft?.title); // First pass

await storage.remove('draft');
console.log(await storage.has('draft')); // false
```

पसंद का डिफ़ॉल्ट क्रम है `localStorage`, `indexedDB`, `sessionStorage`, फिर `memory`। इंस्टेंस `cookies` और `cache` भी रजिस्टर करता है; storage विकल्प के बिना `keys()`, `clear()` और `size()` रजिस्टर किए सभी अडैप्टर पर चलते हैं। `subscribe()` उन रजिस्टर अडैप्टर को सुनता है जिनमें बदलाव के इवेंट का सपोर्ट है। URL अडैप्टर एक्सपोर्ट होता है, पर उसे ख़ुद रजिस्टर करना होता है। बिना दायरे वाला `clear()` कॉल करने से पहले [स्टोरेज चुनना](/configuration#storage-selection) देखें।

`T` देने पर `get<T>()`, `T | null` लौटाता है; न देने पर नतीजा `unknown | null` होता है। टाइप पैरामीटर TypeScript को आपके डेटा का रूप बताता है। वह रनटाइम पर स्टोर किए डेटा को नहीं जाँचता।

<a id="configure-one-instance-for-your-app"></a>
## ⚙️ अपने ऐप के लिए एक इंस्टेंस कॉन्फ़िगर करें {#configure-one-instance-for-your-app}

अडैप्टर का अलग क्रम या अलग फ़ीचर चाहिए, तो `defineStorage()` इस्तेमाल करें। यह मानक वेब अडैप्टर रजिस्टर करता है और `storage` की तरह ही पहले इस्तेमाल पर शुरू होता है।

```typescript
import { defineStorage } from 'strata-storage';

export const appStorage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await appStorage.set('theme', 'dark');
const theme = await appStorage.get<string>('theme');
```

`defaultStorages` पसंद का क्रम तय करता है; इससे यह सीमित **नहीं** होता कि कौन-से अडैप्टर रजिस्टर हैं। किसी अडैप्टर को बाहर रखना हो, तो कॉन्फ़िगरेशन में `adapters: { <name>: false }` लिखें। अडैप्टर के विकल्प, और 3.0 से `localStorage` और `sessionStorage` में लगने वाला `strata:` प्रीफ़िक्स, [कॉन्फ़िगरेशन](/configuration) में समझाए गए हैं।

<a id="choose-a-framework-or-native-guide"></a>
## 📱 फ़्रेमवर्क या नेटिव गाइड चुनें {#choose-a-framework-or-native-guide}

कोर API बिना Provider के चलता है। फ़्रेमवर्क के लिए `defineStorage()` से इंस्टेंस बनाएँ और उसे जोड़ें:

- [React](/examples/frameworks/react): `createStrataHooks()` से hooks जोड़ें।
- [Vue](/examples/frameworks/vue): `createStrataComposables()` से कंपोज़ेबल जोड़ें।
- [Angular](/examples/frameworks/angular): `provideStrata()` से इंस्टेंस दें।

iOS और Android पर Capacitor अडैप्टर रजिस्टर करें, `yarn cap sync` चलाएँ, और डिवाइस पर पढ़ने-लिखने की जाँच करें। ब्राउज़र के टेस्ट से Keychain, Android Keystore एन्क्रिप्शन, SQLite या नेटिव फ़ाइल सिस्टम की जाँच नहीं होती। [डिवाइस पर जाँच की गाइड](/guides/platforms/device-verification) पर चलें।

<a id="explore-feature-guides-and-limits"></a>
## 🎛️ फ़ीचर की गाइड और सीमाएँ {#explore-feature-guides-and-limits}

- [एन्क्रिप्शन](/guides/features/encryption) और [कम्प्रेशन](/guides/features/compression) ज़रूरत पर चालू होते हैं और एसिंक्रोनस API इस्तेमाल करते हैं।
- [समय-सीमा](/api/features/ttl) में तय या खिसकता TTL चलता है।
- [क्वेरी](/guides/features/queries) स्टोर की हुई वैल्यू छाँटती है; Strata Storage फिर भी क्लाइंट का की-वैल्यू स्टोरेज ही है, कई यूज़र वाला डेटाबेस नहीं।
- [की के प्रीफ़िक्स का माइग्रेशन](/configuration#key-prefix) 2.x की योग्य `localStorage` और `sessionStorage` कीज़ को पढ़े जाने पर ले जाता है, सब एक साथ नहीं।
- किसी एक ब्राउज़र ऐप को सिर्फ़ `localStorage` चाहिए, तो उसे सीधे इस्तेमाल करें।

<a id="api-reference"></a>
## ➡️ API रेफ़रेंस {#api-reference}

मेथड और विकल्पों के नियम [API रेफ़रेंस](/api/core/strata) में देखें, या लिखकर वापस पढ़ने का एक और उदाहरण [बुनियादी इस्तेमाल](/examples/basic-usage) में आज़माएँ।
