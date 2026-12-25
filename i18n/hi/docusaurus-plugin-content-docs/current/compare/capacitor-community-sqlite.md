---
title: "@capacitor-community/sqlite से माइग्रेट करें"
sidebar_label: "@capacitor-community/sqlite से"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "@capacitor-community/sqlite का डेटाबेस कब असल में की-वैल्यू टेबल होता है: SQL कॉल और Strata Storage में उनके विकल्प, टेबल कॉपी करना, और कब वहीं रहना।"
---

# @capacitor-community/sqlite से आना

यह प्लगइन इस्तेमाल करने वाले ज़्यादातर ऐप को इसी पर रहना चाहिए। इसमें SQL, जॉइन, SQLCipher और Electron का सपोर्ट है, और Strata के `sqlite` अडैप्टर में इनमें से कुछ नहीं: उस पर SQL नहीं लिखा जा सकता। यह गाइड उस स्थिति के लिए है जब आपका डेटाबेस आख़िर में एक ही की-वैल्यू टेबल निकला हो।

## SQL स्टेटमेंट और की-वैल्यू में उनके विकल्प {#sql-statements-and-their-key-value-stand-ins}

| @capacitor-community/sqlite | Strata Storage |
|---|---|
| `db.run('INSERT OR REPLACE ...', [key, value])` | `storage.set(key, value, { storage: 'sqlite' })` |
| `db.query('SELECT value ... WHERE key = ?', [key])` | `storage.get(key, { storage: 'sqlite' })` |
| `db.run('DELETE ... WHERE key = ?', [key])` | `storage.remove(key, { storage: 'sqlite' })` |
| `db.query('SELECT key ...')` | `storage.keys(undefined, { storage: 'sqlite' })` |
| `db.query('SELECT ... WHERE field = ?')` | `storage.query({ field }, { storage: 'sqlite' })`, जो हर वैल्यू पढ़कर देखता है |

## टेबल कॉपी करें {#copy-the-table}

यहाँ माना गया है कि `kv` नाम की टेबल में `key` और `value` नाम के टेक्स्ट कॉलम हैं और उनमें JSON है। SQL को अपनी टेबल के हिसाब से बदल लें।

```ts
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveKeyValueTable(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:sqlite', { storage: 'sqlite' })) return;
  const sqlite = new SQLiteConnection(CapacitorSQLite);
  const db = await sqlite.createConnection('app', false, 'no-encryption', 1, false);
  await db.open();
  const { values = [] } = await db.query('SELECT key, value FROM kv');
  for (const row of values as { key: string; value: string }[]) {
    await storage.set(row.key, JSON.parse(row.value), { storage: 'sqlite' });
  }
  await sqlite.closeConnection('app', false);
  await storage.set('moved:sqlite', true, { storage: 'sqlite' });
}
```

Strata अपने अलग डेटाबेस में लिखता है, जिसका नाम `strata_storage` है जब तक आप कोई और कॉन्फ़िगर न करें। इसलिए पुरानी फ़ाइल तब तक जैसी की तैसी रहती है जब तक आप उसे मिटाएँ नहीं। पुराना डेटाबेस SQLCipher से एन्क्रिप्ट है, तो उसे सही मोड और पासफ़्रेज़ से खोलें, और पहले यह तय करें कि दूसरी तरफ़ वैल्यू की सुरक्षा कैसे होगी: Strata का [एन्क्रिप्शन](../guides/features/encryption.md) SQLCipher नहीं है। वह क्या स्टोर करता है, यह [sqlite अडैप्टर](../api/adapters/capacitor/sqlite.md) में देखें।

प्लगइन हटाने से पहले [हर डिवाइस](../guides/platforms/device-verification.md) पर कॉपी की हुई कोई की पढ़कर देखें।

## प्लगइन के पेज, संक्षेप में {#the-plugins-pages-briefly}

हमने 24 दिसंबर 2026 को प्लगइन के पेज और npm एंट्री देखी। जिन क्षमताओं की हम तुलना करते हैं, उनमें से वे एक ही बात बताते हैं: यह jeep-sqlite पर निर्भर है। वेब स्टोर, URL, Keychain, Android का सुरक्षित स्टोरेज, नेटिव प्राथमिकताएँ और वेब व नेटिव का साझा API, इन पर वहाँ कुछ नहीं कहा गया, इसलिए टेबल में सिर्फ़ वही एक पंक्ति है। बाक़ी को "नहीं" न समझें, उनका जवाब मिला ही नहीं। [@capacitor-community/sqlite को ख़ुद देखें](https://github.com/capacitor-community/sqlite), या [आमने-सामने वाला पेज](https://stratastorage.aoneahsan.com/compare/capacitor-community-sqlite) खोलें।

| स्टोर या क्षमता | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| कोई रनटाइम डिपेंडेंसी नहीं | नहीं। jeep-sqlite पर निर्भर है ([स्रोत](https://registry.npmjs.org/@capacitor-community/sqlite/latest), 24 दिसंबर 2026) | हाँ |

| पैकेज के बारे में | @capacitor-community/sqlite | Strata Storage |
|---|---|---|
| लाइसेंस | MIT ([स्रोत](https://registry.npmjs.org/@capacitor-community/sqlite/latest)) | MIT ([स्रोत](https://registry.npmjs.org/strata-storage/latest)) |
| npm वर्शन | 9.0.0 | 5.0.1 |
| बंडल का आकार | gzip के बाद 3,776 बाइट, मिनिफ़ाई 23,530, वर्शन 9.0.0, 24 दिसंबर 2026। सिर्फ़ JavaScript वाला हिस्सा; नेटिव कोड नहीं गिना गया | gzip के बाद 23,285 बाइट, मिनिफ़ाई 83,954, वर्शन 5.0.1, 25 दिसंबर 2026 |
| साप्ताहिक डाउनलोड | 344,870, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/@capacitor-community/sqlite)) | 220, 16 दिसंबर 2026 से 22 दिसंबर 2026 ([स्रोत](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

दोनों आकार हमने ख़ुद 24 दिसंबर 2026 को मापे: esbuild 0.28.2, पूरा मुख्य एंट्री पॉइंट, मिनिफ़ाई किया हुआ, peer dependency छोड़कर, फिर gzip।
