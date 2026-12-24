---
title: "idb से Strata Storage पर आना"
sidebar_label: "idb से"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "idb के promise वाले IndexedDB की जगह Strata Storage की की-वैल्यू कॉल कब लगाएँ: स्टोर और की मिलकर एक स्ट्रिंग बनते हैं, ऑब्जेक्ट स्टोर कॉपी करना, और क्या छूटता है।"
---

# idb से आना

idb यानी promise के साथ IndexedDB: ऑब्जेक्ट स्टोर, इंडेक्स, कर्सर और ट्रांज़ैक्शन आपके हाथ में रहते हैं। Strata इन सबको छिपा देता है, इसलिए इनका इस्तेमाल सोच-समझकर हो रहा है, तो यह बदलाव आपके लिए नहीं है। यह तब ठीक है जब सिर्फ़ `get` और `put` ही कॉल होते हों, और आपको IndexedDB के ढंग से न सोचना हो या वही वैल्यू कहीं और भी चाहिए।

## स्टोर और की मिलकर एक स्ट्रिंग {#store-and-key-become-one-string}

| idb | Strata Storage |
|---|---|
| `db.put('drafts', value, key)` | `storage.set('drafts:' + key, value)` |
| `db.get('drafts', key)` | `storage.get('drafts:' + key)` |
| `db.delete('drafts', key)` | `storage.remove('drafts:' + key)` |
| `db.getAllKeys('drafts')` | `storage.keys(/^drafts:/)` |
| `db.getFromIndex(...)` | `storage.query({ field: value })`, जो बिना इंडेक्स के सब पढ़कर देखता है |
| `db.transaction(...)` | इसका कोई बराबर रूप नहीं: हर कॉल अपने आप में अलग है |
| `openDB` में `upgrade()` | ज़रूरत नहीं: यहाँ वर्शन रखने लायक कोई स्कीमा नहीं |

दो लिखाइयों का एक साथ सफल या विफल होना ज़रूरी हो, तो उस डेटा के लिए idb ही रखें। की पर प्रीफ़िक्स इसलिए है कि Strata में नाम वाले ऑब्जेक्ट स्टोर नहीं होते, हर अडैप्टर में सारी कीज़ एक ही जगह रहती हैं; उन्हें अलग करने का दूसरा तरीक़ा [`namespace`](../configuration.md) है।

## एक ऑब्जेक्ट स्टोर कॉपी करें {#copy-one-object-store}

```ts
import { openDB } from 'idb';
import { defineStorage } from 'strata-storage';

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:idb-drafts')) return;
  const db = await openDB('app');
  for (const key of await db.getAllKeys('drafts')) {
    await storage.set(`drafts:${String(key)}`, await db.get('drafts', key));
  }
  db.close();
  await storage.set('moved:idb-drafts', true);
}
```

वर्शन दिए बिना `openDB` कॉल करने पर डेटाबेस जैसा है वैसा ही खुलता है और कोई अपग्रेड नहीं चलता। Strata के अपने डेटाबेस का नाम अलग है, इसलिए आपका डेटाबेस तब तक वैसा ही रहता है जब तक आप idb का `deleteDB` कॉल न करें। यह बाद की किसी रिलीज़ में करें, जब असली कीज़ सही-सही वापस पढ़ी जा चुकी हों।

## idb के दस्तावेज़ में क्या है {#what-idb-documents}

हमने 24 दिसंबर 2026 को idb का README और npm एंट्री पढ़ी। उनमें IndexedDB और रनटाइम डिपेंडेंसी न होने की बात है, और बस इतना ही। बाक़ी वेब स्टोर, URL, नेटिव स्टोर और वेब व नेटिव के साझा API का ज़िक्र नहीं आता, इसलिए वे पंक्तियाँ इस टेबल में नहीं हैं। [idb को ख़ुद देखें](https://github.com/jakearchibald/idb), या [आमने-सामने वाले पेज](https://stratastorage.aoneahsan.com/compare/idb) पर तुलना करें।

| स्टोर या क्षमता | idb | Strata Storage |
|---|---|---|
| IndexedDB | हाँ ([स्रोत](https://github.com/jakearchibald/idb/blob/main/README.md), 24 दिसंबर 2026) | हाँ |
| कोई रनटाइम डिपेंडेंसी नहीं | हाँ ([स्रोत](https://registry.npmjs.org/idb/latest), 24 दिसंबर 2026) | हाँ |

| पैकेज के बारे में | idb | Strata Storage |
|---|---|---|
| लाइसेंस | ISC ([स्रोत](https://registry.npmjs.org/idb/latest)) | MIT ([स्रोत](https://registry.npmjs.org/strata-storage/latest)) |
| npm वर्शन | 8.0.4 | 5.0.0 |
| बंडल का आकार | gzip के बाद 1,488 बाइट, मिनिफ़ाई 3,599, वर्शन 8.0.4, 24 दिसंबर 2026 | gzip के बाद 23,101 बाइट, मिनिफ़ाई 83,615, वर्शन 5.0.0, 24 दिसंबर 2026 |
| साप्ताहिक डाउनलोड | 40,982,312, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/idb)) | 220, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

दोनों आकार हमने ख़ुद 24 दिसंबर 2026 को मापे: esbuild 0.28.2, पूरा मुख्य एंट्री पॉइंट, मिनिफ़ाई किया हुआ, peer dependency छोड़कर, फिर gzip।
