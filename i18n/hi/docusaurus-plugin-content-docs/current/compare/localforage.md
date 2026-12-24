---
title: "localForage से Strata Storage पर आना"
sidebar_label: "localForage से"
description: "localForage के getItem और setItem की जगह Strata Storage की कॉल लगाएँ, IndexedDB की मौजूदा वैल्यू कॉपी करें, और पुराना स्टोर साफ़ करने से पहले उन्हें जाँचें।"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# localForage से आना

localForage और Strata Storage, दोनों IndexedDB पर एसिंक्रोनस की-वैल्यू कॉल देते हैं। आपका ऐप हमेशा सिर्फ़ ब्राउज़र में ही चलता है और localForage से काम ठीक चल रहा है, तो बदलने की कोई वजह नहीं। फ़ायदा तब शुरू होता है जब वही कोड Capacitor में भी जाए, या `sessionStorage`, cookies या URL भी उसी कॉल से चाहिए।

## localForage की कॉल, नए नामों से {#localforage-calls-renamed}

| localForage | Strata Storage |
|---|---|
| `localforage.setItem(key, value)` | `storage.set(key, value)` |
| `localforage.getItem(key)` | `storage.get(key)` |
| `localforage.removeItem(key)` | `storage.remove(key)` |
| `localforage.keys()` | `storage.keys()` |
| `localforage.clear()` | `storage.clear()` |
| `localforage.config({ driver })` | `defineStorage({ defaultStorages })` |

`iterate()` नहीं है: `keys()` और `get()` को लूप में चलाएँ, या वैल्यू के किसी फ़ील्ड से छाँटना हो तो [`query()`](../guides/features/queries.md) इस्तेमाल करें।

## मौजूदा वैल्यू साथ लाएँ {#carry-existing-values-over}

दोनों लाइब्रेरी का डेटाबेस साझा नहीं है। Strata का IndexedDB अडैप्टर अपना डेटाबेस खोलता है (`dbName` कॉन्फ़िगर न करें तो `StrataStorage`), इसलिए मौजूदा वैल्यू एक बार कॉपी करनी होंगी। इसे ऐप शुरू होते ही चलाएँ, इससे पहले कि कोई नई जगह की कीज़ पढ़े।

```ts
import localforage from 'localforage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromLocalForage(): Promise<void> {
  if (await storage.get<boolean>('moved:localforage')) return;
  for (const key of await localforage.keys()) {
    await storage.set(key, await localforage.getItem(key));
  }
  await storage.set('moved:localforage', true);
}
```

फ़्लैग सबसे आख़िर में लिखा जाता है, इसलिए टैब बीच में बंद हो जाए, तो अगली शुरुआत पर कॉपी दोबारा चलती है और बचा हुआ डेटा छूटता नहीं।

## पुराना स्टोर साफ़ करने से पहले {#before-you-clear-the-old-store}

कुछ असली कीज़ `storage.get()` से वापस पढ़ें। `Blob` वैल्यू रखी हों, तो उनमें से भी एक पढ़ें: IndexedDB उसे रख सकता है, पर फ़ॉलबैक में आया `localStorage` नहीं। तसल्ली हो जाए, तब `await localforage.clear()` को बाद की किसी रिलीज़ में भेजें, ताकि पिछले वर्शन पर लौटना पड़े तो उसका डेटा वहीं मिले।

नेटिव स्टोर जोड़ना अलग चरण है: [Capacitor सेटअप](../migration.md#capacitor-setup) देखें और [डिवाइस](../guides/platforms/device-verification.md) पर पढ़कर जाँचें।

## localForage के पेज क्या कहते हैं {#what-localforages-pages-say}

24 दिसंबर 2026 को localForage के README और उसकी npm एंट्री से पढ़ा गया। sessionStorage, cookies, URL, iOS Keychain, Android के सुरक्षित स्टोरेज या नेटिव प्राथमिकताओं के बारे में दोनों कुछ नहीं कहते, इसलिए वे पंक्तियाँ यहाँ नहीं हैं; Strata में इन सबके लिए अडैप्टर है। उनकी चुप्पी इस बात का सबूत नहीं कि लाइब्रेरी यह नहीं कर सकती। पुष्टि के लिए [localForage को ख़ुद देखें](https://github.com/localForage/localForage), या [आमने-सामने वाले पेज](https://stratastorage.aoneahsan.com/compare/localforage) पर तुलना करें।

| स्टोर या क्षमता | localForage | Strata Storage |
|---|---|---|
| localStorage | हाँ ([स्रोत](https://github.com/localForage/localForage/blob/master/README.md), 24 दिसंबर 2026) | हाँ |
| IndexedDB | हाँ ([स्रोत](https://github.com/localForage/localForage/blob/master/README.md), 24 दिसंबर 2026) | हाँ |
| वेब और नेटिव स्टोर एक ही API के पीछे | नहीं। README के मुताबिक यह ब्राउज़र में चलने के लिए बना है; किसी नेटिव स्टोर का ज़िक्र नहीं ([स्रोत](https://github.com/localForage/localForage/blob/master/README.md), 24 दिसंबर 2026) | हाँ |
| कोई रनटाइम डिपेंडेंसी नहीं | नहीं। lie पर निर्भर है ([स्रोत](https://registry.npmjs.org/localforage/latest), 24 दिसंबर 2026) | हाँ |

| पैकेज के बारे में | localForage | Strata Storage |
|---|---|---|
| लाइसेंस | Apache-2.0 ([स्रोत](https://registry.npmjs.org/localforage/latest)) | MIT ([स्रोत](https://registry.npmjs.org/strata-storage/latest)) |
| npm वर्शन | 1.10.0 | 5.0.0 |
| बंडल का आकार | gzip के बाद 9,904 बाइट, मिनिफ़ाई 30,559, वर्शन 1.10.0, 24 दिसंबर 2026 | gzip के बाद 23,101 बाइट, मिनिफ़ाई 83,615, वर्शन 5.0.0, 24 दिसंबर 2026 |
| साप्ताहिक डाउनलोड | 10,120,037, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/localforage)) | 220, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

दोनों आकार हमने ख़ुद 24 दिसंबर 2026 को मापे: esbuild 0.28.2, पूरा मुख्य एंट्री पॉइंट, मिनिफ़ाई किया हुआ, peer dependency छोड़कर, फिर gzip।
