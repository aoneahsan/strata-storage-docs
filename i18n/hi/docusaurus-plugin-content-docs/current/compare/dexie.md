---
title: "Dexie.js से Strata Storage पर आना"
sidebar_label: "Dexie.js से"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "Dexie.js का डेटाबेस कब Strata Storage का की-वैल्यू डेटा बन सकता है: टेबल की कॉल से कीज़ तक, एक टेबल कॉपी करके वापस पढ़ना, और कब Dexie पर ही रहना।"
---

# Dexie.js से आना

Dexie.js एक डेटाबेस है: वर्शन वाले स्कीमा, इंडेक्स, एक साथ कई लिखाइयाँ, लाइव क्वेरी। Strata Storage एक की-वैल्यू लेयर है। आपकी क्वेरी इंडेक्स के भरोसे हों या टेबल में कई हज़ार पंक्तियाँ हों, तो Dexie पर ही रहें: `storage.query()` इंडेक्स इस्तेमाल करने के बजाय स्टोर की हर की पढ़कर डीकोड करता है। यह गाइड उस छोटी स्थिति के लिए है जहाँ Dexie में बस सेटिंग, ड्राफ़्ट और कैश रह गए हों और आपको नेटिव स्टोर भी चाहिए।

## टेबल की कॉल से कीज़ तक {#from-table-calls-to-keys}

| Dexie.js | Strata Storage |
|---|---|
| `db.table('drafts').put(row)` | `storage.set('draft:' + row.id, row)` |
| `db.table('drafts').get(id)` | `storage.get('draft:' + id)` |
| `db.table('drafts').delete(id)` | `storage.remove('draft:' + id)` |
| `db.table('drafts').where(...)` | `storage.query({ type: 'draft', ... })` |
| `liveQuery(...)` | `storage.subscribe(callback)` |
| `db.version(n).stores(...)` | इसका कोई बराबर रूप नहीं: यहाँ स्कीमा होता ही नहीं |

क्वेरी आपकी स्टोर की हुई वैल्यू के फ़ील्ड से मिलान करती है, उसकी की या टैग से नहीं। इसलिए एक तरह के रिकॉर्ड चुनने का तरीक़ा है हर वैल्यू में `type` फ़ील्ड रखना ([क्वेरी गाइड](../guides/features/queries.md))।

## एक टेबल कॉपी करें {#copy-one-table}

```ts
import Dexie from 'dexie';
import { defineStorage } from 'strata-storage';

interface Draft {
  id: number;
  title: string;
  updatedAt: number;
}

const db = new Dexie('app');
db.version(1).stores({ drafts: 'id,updatedAt' });

export const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });

export async function moveDrafts(): Promise<void> {
  if (await storage.get<boolean>('moved:dexie-drafts')) return;
  const rows = await db.table<Draft, number>('drafts').toArray();
  for (const row of rows) {
    await storage.set(`draft:${row.id}`, { ...row, type: 'draft' }, { tags: ['drafts'] });
  }
  await storage.set('moved:dexie-drafts', true);
}
```

## वापस पढ़ना {#reading-it-back}

```ts
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ defaultStorages: ['indexedDB', 'memory'] });
const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

const recent = await storage.query<{ title: string }>({ type: 'draft', updatedAt: { $gt: weekAgo } });
console.log(recent.map(({ key, value }) => `${key}: ${value.title}`));

await storage.clear({ tags: ['drafts'] });
```

नतीजे किसी इंडेक्स के क्रम में नहीं आते, इसलिए उन्हें ख़ुद क्रम में लगाएँ। Dexie का कोड हटाने से पहले, अपने डेटा की असली जैसी मात्रा पर एक क्वेरी का समय नापें।

## Dexie.js, उसके अपने पेजों से {#dexiejs-from-its-own-pages}

24 दिसंबर 2026 तक Dexie का README और npm एंट्री यह पुष्टि करते हैं कि यह IndexedDB पर चलता है और इसकी कोई रनटाइम डिपेंडेंसी नहीं। localStorage, sessionStorage, cookies, URL, Keychain, Android के सुरक्षित स्टोरेज, नेटिव प्राथमिकताओं या वेब और नेटिव स्टोर के एक ही API का उनमें ज़िक्र नहीं, इसलिए वे पंक्तियाँ यहाँ नहीं दिखाई गईं। किसी पेज का चुप रहना और लाइब्रेरी में वह चीज़ न होना, एक बात नहीं है: [Dexie.js को ख़ुद देखें](https://dexie.org), या [आमने-सामने वाला पेज](https://stratastorage.aoneahsan.com/compare/dexie) खोलें।

| स्टोर या क्षमता | Dexie.js | Strata Storage |
|---|---|---|
| IndexedDB | हाँ ([स्रोत](https://github.com/dexie/Dexie.js/blob/master/README.md), 24 दिसंबर 2026) | हाँ |
| कोई रनटाइम डिपेंडेंसी नहीं | हाँ ([स्रोत](https://registry.npmjs.org/dexie/latest), 24 दिसंबर 2026) | हाँ |

| पैकेज के बारे में | Dexie.js | Strata Storage |
|---|---|---|
| लाइसेंस | Apache-2.0 ([स्रोत](https://registry.npmjs.org/dexie/latest)) | MIT ([स्रोत](https://registry.npmjs.org/strata-storage/latest)) |
| npm वर्शन | 4.4.7 | 5.0.0 |
| बंडल का आकार | gzip के बाद 32,804 बाइट, मिनिफ़ाई 100,611, वर्शन 4.4.7, 24 दिसंबर 2026 | gzip के बाद 23,101 बाइट, मिनिफ़ाई 83,615, वर्शन 5.0.0, 24 दिसंबर 2026 |
| साप्ताहिक डाउनलोड | 3,783,372, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/dexie)) | 220, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

दोनों आकार हमने ख़ुद 24 दिसंबर 2026 को मापे: esbuild 0.28.2, पूरा मुख्य एंट्री पॉइंट, मिनिफ़ाई किया हुआ, peer dependency छोड़कर, फिर gzip।
