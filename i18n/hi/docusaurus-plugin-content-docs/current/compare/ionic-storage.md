---
title: "@ionic/storage से माइग्रेट करें"
sidebar_label: "@ionic/storage से"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "@ionic/storage से Strata Storage पर आएँ: create() को छोड़कर हर कॉल का सीधा जोड़, मौजूदा कीज़ कॉपी करना, और नेटिव स्टोर व एन्क्रिप्शन की तुलना।"
---

# @ionic/storage से आना

`@ionic/storage`, localForage पर बना है और इसका की-वैल्यू रूप भी वही है, इसलिए हर कॉल का एक सीधा जोड़ मिलता है। Ionic के साथ उसका Angular मॉड्यूल चल रहा हो और Ionic Secure Storage इस्तेमाल करने की योजना हो, तो यहीं रहना ठीक है। Strata तब ज़्यादा काम का है जब एन्क्रिप्शन और नेटिव स्टोर एक ही पैकेज से चाहिए, बिना कोई ड्राइवर जोड़े।

## `create()` को छोड़कर हर कॉल का सीधा जोड़ {#one-to-one-apart-from-create}

| @ionic/storage | Strata Storage |
|---|---|
| `await store.create()` | ज़रूरत नहीं: इंस्टेंस पहले इस्तेमाल पर शुरू होता है |
| `store.set(key, value)` | `storage.set(key, value)` |
| `store.get(key)` | `storage.get(key)` |
| `store.remove(key)` | `storage.remove(key)` |
| `store.keys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.forEach(fn)` | लूप में `keys()` और `get()` |
| `store.length()` | `(await storage.keys()).length` |
| `defineDriver(CordovaSQLiteDriver)` | `registerCapacitorAdapters(storage)` |

## मौजूदा कीज़ कॉपी करें {#copy-the-existing-keys}

```ts
import { Storage } from '@ionic/storage';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage', 'memory'] });

export async function moveFromIonicStorage(): Promise<void> {
  if (await storage.get<boolean>('moved:ionic-storage')) return;
  const old = new Storage();
  await old.create();
  for (const key of await old.keys()) {
    await storage.set(key, await old.get(key));
  }
  await storage.set('moved:ionic-storage', true);
}
```

अपना `name`, `storeName` या `driverOrder` कॉन्फ़िगर किया था, तो वही विकल्प `new Storage()` को दें, नहीं तो ख़ाली स्टोर खुलेगा और कुछ कॉपी नहीं होगा। इसे डिवाइस पर ऐप के अंदर चलाएँ, क्योंकि पुराना डेटा वहीं है।

## नेटिव स्टोर और एन्क्रिप्शन {#native-stores-and-encryption}

नेटिव बिल्ड में अडैप्टर रजिस्टर करें और हर कॉल पर `sqlite`, `preferences` या `secure` चुनें ([Capacitor सेटअप](../migration.md#capacitor-setup))। एन्क्रिप्शन पैकेज में ही है और डिफ़ॉल्ट रूप से बंद है: `set()` पर `{ encrypt: true }` दें, और पासवर्ड इंस्टेंस के `encryption` कॉन्फ़िगरेशन में ([एन्क्रिप्शन गाइड](../guides/features/encryption.md))। इसका फ़ॉर्मैट Ionic Secure Storage से अलग है, इसलिए वहाँ एन्क्रिप्ट की हुई चीज़ पहले उसी प्रोडक्ट से पढ़नी होगी।

## @ionic/storage के README से {#read-from-ionicstorages-readme}

24 दिसंबर 2026 को जैसा पढ़ा गया। README और npm एंट्री में localStorage, IndexedDB, ड्राइवर वाला API और localforage डिपेंडेंसी की बात है। sessionStorage, cookies, URL, Keychain, Android के सुरक्षित स्टोरेज या नेटिव प्राथमिकताओं का ज़िक्र नहीं, इसलिए वे पंक्तियाँ यहाँ नहीं हैं। [@ionic/storage को ख़ुद देखें](https://github.com/ionic-team/ionic-storage), या [आमने-सामने वाले पेज](https://stratastorage.aoneahsan.com/compare/ionic-storage) पर तुलना करें।

| स्टोर या क्षमता | @ionic/storage | Strata Storage |
|---|---|---|
| localStorage | हाँ ([स्रोत](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| IndexedDB | हाँ ([स्रोत](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| वेब और नेटिव स्टोर एक ही API के पीछे | आंशिक। ड्राइवर के क्रम के साथ एक API; नेटिव SQLite के लिए अलग से इंस्टॉल किया Cordova ड्राइवर या Ionic Secure Storage चाहिए ([स्रोत](https://github.com/ionic-team/ionic-storage/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| कोई रनटाइम डिपेंडेंसी नहीं | नहीं। localforage पर निर्भर है ([स्रोत](https://registry.npmjs.org/@ionic/storage/latest), 24 दिसंबर 2026) | हाँ |

| पैकेज के बारे में | @ionic/storage | Strata Storage |
|---|---|---|
| लाइसेंस | MIT ([स्रोत](https://registry.npmjs.org/@ionic/storage/latest)) | MIT ([स्रोत](https://registry.npmjs.org/strata-storage/latest)) |
| npm वर्शन | 4.0.0 | 5.0.0 |
| बंडल का आकार | gzip के बाद 10,394 बाइट, मिनिफ़ाई 31,983, वर्शन 4.0.0, 24 दिसंबर 2026 | gzip के बाद 23,101 बाइट, मिनिफ़ाई 83,615, वर्शन 5.0.0, 24 दिसंबर 2026 |
| साप्ताहिक डाउनलोड | 149,004, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/@ionic/storage)) | 220, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

दोनों आकार हमने ख़ुद 24 दिसंबर 2026 को मापे: esbuild 0.28.2, पूरा मुख्य एंट्री पॉइंट, मिनिफ़ाई किया हुआ, peer dependency छोड़कर, फिर gzip।
