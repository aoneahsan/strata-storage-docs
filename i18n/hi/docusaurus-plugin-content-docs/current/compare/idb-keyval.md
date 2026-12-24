---
title: "idb-keyval से Strata Storage पर आना"
sidebar_label: "idb-keyval से"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "idb-keyval से Strata Storage पर आएँ: वही get, set और del जैसी कॉल, मौजूदा एंट्री साथ लाना, और समय-सीमा व एन्क्रिप्शन के बदले आकार कितना बढ़ता है।"
---

# idb-keyval से आना

idb-keyval का आकार Strata Storage के एक छोटे-से हिस्से जितना है (आँकड़े नीचे हैं)। आपको बस IndexedDB में की-वैल्यू चाहिए, तो इसे रहने दें। बदलने की वजह है समय-सीमा, एन्क्रिप्शन या टैब के बीच सिंक, जो नहीं तो इसके ऊपर ख़ुद लिखना पड़ता, या ऐसी वैल्यू जिन्हें नेटिव स्टोर तक भी पहुँचना हो।

## वही कॉल, बस एक विकल्प ज़्यादा {#same-verbs-one-extra-option}

| idb-keyval | Strata Storage |
|---|---|
| `set(key, value)` | `storage.set(key, value, { storage: 'indexedDB' })` |
| `get(key)` | `storage.get(key, { storage: 'indexedDB' })` |
| `del(key)` | `storage.remove(key, { storage: 'indexedDB' })` |
| `keys()` | `storage.keys(undefined, { storage: 'indexedDB' })` |
| `clear()` | `storage.clear({ storage: 'indexedDB' })` |
| `createStore(db, store)` | `defineStorage({ adapters: { indexedDB: { dbName } } })` |

`defaultStorages: ['indexedDB']` रखने से हर कॉल पर `storage` विकल्प दोहराना नहीं पड़ता। `setMany`, `getMany` और `update` का सीधा बराबर रूप नहीं है: `set()` और `get()` को लूप में चलाएँ।

## मौजूदा एंट्री साथ लाएँ {#carry-existing-entries-over}

idb-keyval में IndexedDB की कोई भी सही की चलती है: स्ट्रिंग के अलावा संख्या, तारीख़ और सूची भी। Strata की कीज़ स्ट्रिंग होती हैं, इसलिए तय करें कि बाक़ी क्या बनेंगी। यह कोड स्ट्रिंग को वैसे ही रखता है और संख्या को स्ट्रिंग बना देता है।

```ts
import { entries } from 'idb-keyval';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveFromIdbKeyval(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-keyval')) return;
  for (const [key, value] of await entries()) {
    if (typeof key === 'string' || typeof key === 'number') {
      await storage.set(String(key), value);
    }
  }
  await storage.set('moved:idb-keyval', true);
}
```

## बदले में क्या बढ़ता है {#what-you-take-on}

830 बाइट की जगह आप एक बड़ा पैकेज ले रहे हैं; नीचे की टेबल में दोनों के माप हैं। [TTL](../guides/features/ttl.md) और [एन्क्रिप्शन](../guides/features/encryption.md) जैसे फ़ीचर तब तक बंद रहते हैं जब तक आप उन्हें न माँगें, इसलिए सादा `set()` पहले जैसा ही चलता है।

पुराना डेटाबेस idb-keyval के `clear()` से बाद की किसी रिलीज़ में मिटाएँ, जब असली कीज़ वापस पढ़कर देख ली हों।

## idb-keyval, जैसा उसका README बताता है {#idb-keyval-as-its-readme-puts-it}

जाँच: 24 दिसंबर 2026। idb-keyval का README IndexedDB के बारे में है और उसकी npm एंट्री में कोई डिपेंडेंसी नहीं है। localStorage, sessionStorage, cookies, URL, किसी नेटिव स्टोर या वेब और नेटिव पर एक ही API का वहाँ ज़िक्र नहीं, इसलिए वे आठ पंक्तियाँ यहाँ नहीं हैं। पुष्टि के लिए [idb-keyval को ख़ुद देखें](https://github.com/jakearchibald/idb-keyval); [आमने-सामने वाले पेज](https://stratastorage.aoneahsan.com/compare/idb-keyval) पर दोनों लाइब्रेरी का पूरा ब्योरा है।

| स्टोर या क्षमता | idb-keyval | Strata Storage |
|---|---|---|
| IndexedDB | हाँ ([स्रोत](https://github.com/jakearchibald/idb-keyval/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| कोई रनटाइम डिपेंडेंसी नहीं | हाँ ([स्रोत](https://registry.npmjs.org/idb-keyval/latest), 24 दिसंबर 2026) | हाँ |

| पैकेज के बारे में | idb-keyval | Strata Storage |
|---|---|---|
| लाइसेंस | Apache-2.0 ([स्रोत](https://registry.npmjs.org/idb-keyval/latest)) | MIT ([स्रोत](https://registry.npmjs.org/strata-storage/latest)) |
| npm वर्शन | 6.3.0 | 5.0.0 |
| बंडल का आकार | gzip के बाद 830 बाइट, मिनिफ़ाई 2,085, वर्शन 6.3.0, 24 दिसंबर 2026 | gzip के बाद 23,101 बाइट, मिनिफ़ाई 83,615, वर्शन 5.0.0, 24 दिसंबर 2026 |
| साप्ताहिक डाउनलोड | 18,711,336, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/idb-keyval)) | 220, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

दोनों आकार हमने ख़ुद 24 दिसंबर 2026 को मापे: esbuild 0.28.2, पूरा मुख्य एंट्री पॉइंट, मिनिफ़ाई किया हुआ, peer dependency छोड़कर, फिर gzip।
