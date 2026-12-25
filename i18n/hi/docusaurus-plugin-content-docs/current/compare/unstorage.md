---
title: "unstorage से Strata Storage पर आना"
sidebar_label: "unstorage से"
description: "क्लाइंट कोड में unstorage के getItem और setItem की जगह Strata Storage की कॉल लगाएँ, ड्राइवर को अडैप्टर से मिलाएँ, और जानें कि सर्वर ड्राइवर की वजह से कब वहीं रहना चाहिए।"
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# unstorage से आना

वही कोड सर्वर या edge रनटाइम पर भी चलता हो, या Redis, S3 या Cloudflare KV माउंट होते हों, तो unstorage पर ही रहें। Strata में सर्वर के ड्राइवर नहीं हैं और वह इसकी कोशिश भी नहीं करता। Strata उस स्टोरेज के लिए है जो पूरा डिवाइस पर रहता है, और जहाँ आपको Keychain, Android Keystore एन्क्रिप्शन, SQLite, cookies या URL चाहिए।

## ज़्यादातर नाम वही हैं {#mostly-the-same-names}

| unstorage | Strata Storage |
|---|---|
| `store.setItem(key, value)` | `storage.set(key, value)` |
| `store.getItem(key)` | `storage.get(key)` |
| `store.hasItem(key)` | `storage.has(key)` |
| `store.removeItem(key)` | `storage.remove(key)` |
| `store.getKeys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.watch(callback)` | `storage.subscribe(callback)` |
| `driver: localStorageDriver()` | `{ storage: 'localStorage' }` |
| `driver: indexedDbDriver()` | `{ storage: 'indexedDB' }` |
| `store.mount('prefs', driver)` | जिन कॉल को ज़रूरत हो, उन पर `{ storage: 'preferences' }` |

किसी पाथ पर ड्राइवर माउंट करने के बजाय यहाँ कॉल पर अडैप्टर का नाम दिया जाता है, या `defaultStorages` से क्रम एक बार तय कर दिया जाता है।

## एक ड्राइवर से दूसरे में कॉपी {#copying-across-drivers}

```ts
import { createStorage } from 'unstorage';
import localStorageDriver from 'unstorage/drivers/localstorage';
import { DEFAULT_WEB_KEY_PREFIX, defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['localStorage', 'memory'] });

export async function moveFromUnstorage(): Promise<void> {
  if (await storage.get<boolean>('moved:unstorage')) return;
  const old = createStorage({ driver: localStorageDriver({}) });
  for (const key of await old.getKeys()) {
    if (!key.startsWith(DEFAULT_WEB_KEY_PREFIX)) await storage.set(key, await old.getItem(key));
  }
  await storage.set('moved:unstorage', true);
}
```

दोनों लाइब्रेरी एक ही `localStorage` इस्तेमाल करें, तो प्रीफ़िक्स की जाँच Strata की अपनी एंट्री को कॉपी में आने से रोकती है। unstorage सेपरेटर को बदलकर `:` कर देता है, इसलिए `a/b` के नाम से लिखी की `a:b` बनकर आती है। जो कोड ये कीज़ बनाता है, उसे ख़ुद ठीक करें।

पुराने ड्राइवर पर `base` रखा था, तो वही यहाँ भी दें, नहीं तो सूची में आपकी जगह से बाहर की कीज़ भी आ जाएँगी। हटाने से पहले असली कीज़ वापस पढ़ें।

## unstorage के ड्राइवर, दस्तावेज़ के मुताबिक {#unstorages-drivers-as-documented}

हमने 24 दिसंबर 2026 को ड्राइवर की सूची, गाइड और npm एंट्री पढ़ी। चार पंक्तियों की बात उन पेजों पर नहीं है और टेबल में यही लिखा है; यह लिखी हुई जानकारी में कमी है, कोई फ़ैसला नहीं। [unstorage को ख़ुद देखें](https://unstorage.unjs.io), या दोनों को [आमने-सामने वाले पेज](https://stratastorage.aoneahsan.com/compare/unstorage) पर देखें।

| स्टोर या क्षमता | unstorage | Strata Storage |
|---|---|---|
| localStorage | हाँ ([स्रोत](https://unstorage.unjs.io/drivers), 24 दिसंबर 2026) | हाँ |
| IndexedDB | हाँ। idb-keyval के ज़रिए ([स्रोत](https://unstorage.unjs.io/drivers), 24 दिसंबर 2026) | हाँ |
| sessionStorage | हाँ ([स्रोत](https://unstorage.unjs.io/drivers), 24 दिसंबर 2026) | हाँ |
| Cookies | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| स्टोर के रूप में URL पैरामीटर | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| iOS Keychain | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| Android का सुरक्षित स्टोरेज (Keystore पर आधारित) | जाँचे गए पेजों पर नहीं लिखा | हाँ |
| नेटिव प्राथमिकताएँ (UserDefaults / SharedPreferences) | हाँ। @capacitor/preferences अलग से इंस्टॉल करना पड़ता है ([स्रोत](https://unstorage.unjs.io/drivers/capacitor-preferences), 24 दिसंबर 2026) | हाँ |
| वेब और नेटिव स्टोर एक ही API के पीछे | हाँ। ड्राइवर एक ही स्टोरेज इंस्टेंस पर माउंट होते हैं; नेटिव ड्राइवर सिर्फ़ प्राथमिकताओं तक पहुँचता है ([स्रोत](https://unstorage.unjs.io/guide), 24 दिसंबर 2026) | हाँ |
| कोई रनटाइम डिपेंडेंसी नहीं | हाँ। dependencies फ़ील्ड नहीं है; हर ड्राइवर का बैकएंड पैकेज आपको ख़ुद इंस्टॉल करना होता है ([स्रोत](https://registry.npmjs.org/unstorage/latest), 24 दिसंबर 2026) | हाँ |

| पैकेज के बारे में | unstorage | Strata Storage |
|---|---|---|
| लाइसेंस | MIT ([स्रोत](https://registry.npmjs.org/unstorage/latest)) | MIT ([स्रोत](https://registry.npmjs.org/strata-storage/latest)) |
| npm वर्शन | 2.0.0-beta.0। 24 दिसंबर 2026 को रजिस्ट्री का latest टैग 2.0.0-beta.0 पर था | 5.0.1 |
| बंडल का आकार | gzip के बाद 5,594 बाइट, मिनिफ़ाई 18,101, वर्शन 2.0.0-beta.0, 24 दिसंबर 2026 | gzip के बाद 23,285 बाइट, मिनिफ़ाई 83,954, वर्शन 5.0.1, 25 दिसंबर 2026 |
| साप्ताहिक डाउनलोड | 30,061,634, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/unstorage)) | 220, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

दोनों आकार हमने ख़ुद 24 दिसंबर 2026 को मापे: esbuild 0.28.2, पूरा मुख्य एंट्री पॉइंट, मिनिफ़ाई किया हुआ, peer dependency छोड़कर, फिर gzip।
