---
title: "store2 से Strata Storage पर आना"
sidebar_label: "store2 से"
description: "store2 के store.get और store.set की जगह Strata Storage की सिंक्रोनस कॉल लगाएँ, namespace मिलाएँ, और Strata की अपनी कीज़ छुए बिना localStorage की वैल्यू कॉपी करें।"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# store2 से आना

store2 सिंक्रोनस है, और Strata की `localStorage` व `sessionStorage` की कॉल भी, इसलिए यहाँ ज़्यादातर काम नाम बदलने का है। जो साइट सिर्फ़ इन्हीं दो जगहों को छूती है, उसके लिए store2 छोटा पैकेज है और बदलने से कुछ नहीं मिलता। बदलना तभी काम का है जब वैल्यू को IndexedDB, cookie, URL या नेटिव स्टोर में भी रखना हो।

## नाम बदलना, एक-एक कॉल {#the-rename-call-by-call}

| store2 | Strata Storage |
|---|---|
| `store.set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage' })` |
| `store.get(key)` | `storage.getSync(key, { storage: 'localStorage' })` |
| `store.remove(key)` | `storage.removeSync(key, { storage: 'localStorage' })` |
| `store.has(key)` | `storage.hasSync(key, { storage: 'localStorage' })` |
| `store.keys()` | `storage.keysSync(undefined, { storage: 'localStorage' })` |
| `store.session.set(key, value)` | `storage.setSync(key, value, { storage: 'sessionStorage' })` |
| `store.namespace('cart').set(key, value)` | `storage.setSync(key, value, { storage: 'localStorage', namespace: 'cart' })` |

सिंक्रोनस कॉल एन्क्रिप्ट या कम्प्रेस नहीं कर सकतीं। उसके लिए एसिंक्रोनस `set()` और `get()` चाहिए।

## जो मौजूद है, उसे कॉपी करें {#copy-whats-there}

store2 आपकी की के नीचे सादी JSON स्ट्रिंग रखता है। Strata `strata:` प्रीफ़िक्स के नीचे अपने रैपर में लिखता है, इसलिए कॉपी करते समय दोनों `localStorage` में साथ रह सकते हैं। `store.getAll()` को उस जगह की हर की दिखती है, Strata की भी, इसलिए उन्हें छोड़ दें।

```ts
import store from 'store2';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export function moveFromStore2(): void {
  if (storage.getSync<boolean>('moved:store2')) return;
  for (const [key, value] of Object.entries(store.getAll())) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) storage.setSync(key, value);
  }
  storage.setSync('moved:store2', true);
}
```

पुरानी कीज़ तब तक अपनी जगह रहती हैं जब तक आप उन्हें हटाएँ नहीं। उनमें से कुछ किसी और कोड की हो सकती हैं, इसलिए जिन्हें मिटाना है, उनके नाम लिखकर मिटाएँ। Strata किसे छुएगा और किसे नहीं, यह [कीज़ किसकी हैं](../configuration.md#key-ownership) में समझाया गया है।

एक ही कदम में कोई सीधी वैल्यू लाकर मूल एंट्री हटानी हो, तो `storage.importRawSync('theme', 'theme', { storage: 'localStorage' })` यही करता है। पर वह स्ट्रिंग को जैसी है वैसी ही रखता है, इसलिए वापस मिली वैल्यू पर `JSON.parse` ख़ुद चलाना होगा।

## store2, उसके अपने शब्दों में {#store2s-own-description}

store2 के README और npm एंट्री से, 24 दिसंबर 2026 को पढ़ा गया: localStorage, sessionStorage, और कोई रनटाइम डिपेंडेंसी नहीं। main ब्रांच का README अब 3.0.0 के रिलीज़ कैंडिडेट के लिए cookie वाली और एसिंक्रोनस IndexedDB वाली जगह का भी ज़िक्र करता है; `npm install store2` से जो 2.14.4 मिलता है, उसमें ये नहीं हैं। URL, नेटिव स्टोर या वेब और नेटिव पर एक ही API का ज़िक्र नहीं, इसलिए वे पंक्तियाँ यहाँ छिपी हैं। ज़िक्र न होने का मतलब यह नहीं कि चीज़ है ही नहीं। [store2 को ख़ुद देखें](https://github.com/nbubna/store), या [आमने-सामने वाला पेज](https://stratastorage.aoneahsan.com/compare/store2) खोलें।

| स्टोर या क्षमता | store2 | Strata Storage |
|---|---|---|
| localStorage | हाँ ([स्रोत](https://github.com/nbubna/store/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| IndexedDB | आंशिक। main ब्रांच के README में एसिंक्रोनस IndexedDB वाली जगह `store2/indexeddb` का ज़िक्र है, npm के `next` टैग पर मौजूद 3.0.0 रिलीज़ कैंडिडेट के साथ; `latest` रिलीज़ 2.14.4 में यह नहीं लिखा ([स्रोत](https://github.com/nbubna/store/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| sessionStorage | हाँ ([स्रोत](https://github.com/nbubna/store/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| Cookies | आंशिक। main ब्रांच के README में cookie की दो जगहों, `store2/cookie` और `store2/cookies`, का ज़िक्र है, npm के `next` टैग पर मौजूद 3.0.0 रिलीज़ कैंडिडेट के साथ; `latest` रिलीज़ 2.14.4 में यह नहीं लिखा ([स्रोत](https://github.com/nbubna/store/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| कोई रनटाइम डिपेंडेंसी नहीं | हाँ ([स्रोत](https://registry.npmjs.org/store2/latest), 24 दिसंबर 2026) | हाँ |

| पैकेज के बारे में | store2 | Strata Storage |
|---|---|---|
| लाइसेंस | MIT ([स्रोत](https://registry.npmjs.org/store2/latest)) | MIT ([स्रोत](https://registry.npmjs.org/strata-storage/latest)) |
| npm वर्शन | 2.14.4 | 5.0.1 |
| बंडल का आकार | gzip के बाद 1,984 बाइट, मिनिफ़ाई 5,096, वर्शन 2.14.4, 24 दिसंबर 2026 | gzip के बाद 23,285 बाइट, मिनिफ़ाई 83,954, वर्शन 5.0.1, 25 दिसंबर 2026 |
| साप्ताहिक डाउनलोड | 2,905,942, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/store2)) | 220, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

दोनों आकार हमने ख़ुद 24 दिसंबर 2026 को मापे: esbuild 0.28.2, पूरा मुख्य एंट्री पॉइंट, मिनिफ़ाई किया हुआ, peer dependency छोड़कर, फिर gzip।
