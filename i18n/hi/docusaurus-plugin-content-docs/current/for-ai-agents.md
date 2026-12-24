---
slug: /ai
sidebar_label: "AI एजेंट के लिए"
sidebar_position: 99
title: "AI एजेंट और LLM के लिए"
keywords: [AI, LLM, agent, integration, strata-storage, machine-readable, recipes]
description: "AI कोडिंग एजेंट के लिए strata-storage का एक पेज का नक्शा: एंट्री पॉइंट, हर अडैप्टर और वैकल्पिक फ़ीचर, फ़्रेमवर्क, तैयार नुस्ख़े और सबसे ज़्यादा काम आने वाली API कॉल।"
---

# AI एजेंट और LLM के लिए

यह पेज AI कोडिंग एजेंट (Claude Code, Cursor, Copilot वगैरह) के लिए `strata-storage` का एक ही स्क्रीन में समाया, घना नक्शा है। मक़सद यह है कि पूरी साइट पढ़े बिना, प्रोजेक्ट की ज़रूरतों को सही अडैप्टर और फ़ीचर से मिलाकर पैकेज **किसी भी** प्रोजेक्ट में जोड़ा जा सके।

> **पैकेज:** `strata-storage` · मौजूदा मेजर **5.x** · MIT · **कोई रनटाइम डिपेंडेंसी नहीं**। इंस्टॉल: `npm i strata-storage` (या `yarn add strata-storage`)। Node ≥ 24.13।

> मशीन के पढ़ने लायक साथी फ़ाइलें: [`/llms.txt`](https://stratastorage-docs.aoneahsan.com/llms.txt) (सूची) और [`/llms-full.txt`](https://stratastorage-docs.aoneahsan.com/llms-full.txt) (एक बार में पढ़ने के लिए सारे डॉक्स एक फ़ाइल में)। npm पैकेज के अंदर [`AI-INTEGRATION-GUIDE.md`](https://www.npmjs.com/package/strata-storage) भी साथ आती है।

## यह क्या है {#what-it-is}

कई तरह के स्टोरेज पर एक ही **एसिंक्रोनस + सिंक्रोनस** की-वैल्यू API: वेब (localStorage, IndexedDB, cookies, Cache API, memory, URL), Capacitor के ज़रिए नेटिव मोबाइल (Preferences, Keychain/Keystore, SQLite, Filesystem), और वैकल्पिक रिमोट (Firebase)। **कोई रनटाइम डिपेंडेंसी नहीं**; फ़्रेमवर्क, नेटिव और Firebase की डिपेंडेंसी वैकल्पिक peer dependency हैं। फ़ीचर (एन्क्रिप्शन, कम्प्रेशन, TTL, क्वेरी, सिंक, इंटीग्रिटी/रिकवरी) ज़रूरत पर चालू होते हैं और किसी भी स्टोरेज पर साथ-साथ चलते हैं।

## एंट्री पॉइंट (इंपोर्ट का नक्शा) {#entry-points-import-map}

| इंपोर्ट | क्या मिलता है |
|--------|----------|
| `strata-storage` | `Strata`, `defineStorage`, सभी वेब अडैप्टर, `URLAdapter`, फ़ीचर के सहायक फ़ंक्शन। |
| `strata-storage/default` | बना-बनाया `storage` इंस्टेंस और `ensureInitialized`। |
| `strata-storage/capacitor` | `PreferencesAdapter`, `SecureAdapter`, `SqliteAdapter`, `FilesystemAdapter`. |
| `strata-storage/firebase` | `enableFirebaseSync`, `isFirebaseAvailable`. |
| `strata-storage/react` | `createStrataHooks` (बिना Provider) + `<StrataProvider>`। |
| `strata-storage/vue` | `createStrataComposables` + `StrataPlugin`. |
| `strata-storage/angular` | `provideStrata` / `StrataService` (RxJS)। |

## अडैप्टर (`{ storage: '...' }` से चुनें) {#adapters-pick-by--storage--}

| `storage` | प्लैटफ़ॉर्म | सिंक्रोनस API? | बदलाव पर नज़र | क्वेरी होती है | कब इस्तेमाल करें |
|-----------|----------|-----------|------------|-----------|----------|
| `memory` | सभी | ✅ | ✅ | ✅ | टेस्ट, थोड़ी देर का कैश |
| `localStorage` | वेब | ✅ | ✅ | ✅ | छोटा टिकाऊ डेटा |
| `sessionStorage` | वेब | ✅ | ✅ | ✅ | एक सेशन का डेटा |
| `indexedDB` | वेब | ❌ | ❌ | ✅ | बड़ा / बनावट वाला डेटा |
| `cookies` | वेब | ✅ | ❌ | ✅ | छोटा डेटा, जिसे सर्वर पढ़ सके |
| `cache` | वेब | ❌ | ❌ | ✅ | ऑफ़लाइन फ़ाइलें / बड़े blob |
| `url` | वेब | ✅ | ✅ | ✅ | URL में शेयर की जा सकने वाली UI स्थिति |
| `preferences` | Capacitor | ❌ | ❌ | ✅ | आसान नेटिव सेटिंग |
| `secure` | Capacitor | ❌ | ❌ | ✅ | गुप्त जानकारी (Keychain/Keystore) |
| `sqlite` | Capacitor | ❌ | ❌ | ✅ | बनावट वाला डेटा / कई स्टोर (`database`+`table`) |
| `filesystem` | Capacitor | ❌ | ❌ | ✅ | दस्तावेज़ जैसी वैल्यू |
| `firestore` | Firebase | ❌ | ✅ | ✅ | डिवाइस/यूज़र के बीच दस्तावेज़ का सिंक |
| `realtime` | Firebase | ❌ | ✅ | ❌ | कम देरी वाली साझा स्थिति |

सिंक्रोनस API वाले अडैप्टर में `getSync/setSync/...` चलते हैं; बाक़ी सिर्फ़ एसिंक्रोनस हैं। [अडैप्टर का रेफ़रेंस](./api/adapters/README.md) देखें।

`defineStorage()` वेब अडैप्टर अपने आप रजिस्टर करता है, **`url` को छोड़कर**; `{ storage: 'url' }` इस्तेमाल करने से पहले `storage.registerAdapter(new URLAdapter())` कॉल करें (`strata-storage` से इंपोर्ट)। नेटिव अडैप्टर के लिए `registerCapacitorAdapters()` चाहिए; `firestore`/`realtime` के लिए `enableFirebaseSync()`।

## फ़ीचर (ज़रूरत पर चालू, हर स्टोरेज पर साथ चलते हैं) {#features-opt-in-compose-on-any-backend}

| फ़ीचर | कैसे चालू करें |
|---------|-------------|
| एन्क्रिप्शन | कॉन्फ़िगरेशन में `encryption: { enabled, password, algorithm }`, या हर काम पर `{ encrypt: true, encryptionPassword }` |
| कम्प्रेशन | `{ compress: true }` (एल्गोरिदम `'lz'`) |
| TTL / समय-सीमा | `{ ttl: ms }`; `getTTL`/`extendTTL`/`persist` |
| क्वेरी | `query(condition)` स्टोर की हुई वैल्यू के अपने सीधे फ़ील्ड मिलाता है (MongoDB जैसे ऑपरेटर) |
| टैग | `{ tags: [...] }` वैल्यू के समूह बनाता है; `clear({ tags })` से छाँटें (`query()` से टैग पर क्वेरी नहीं होती) |
| टैब के बीच सिंक | `sync: { enabled: true, storages: ['localStorage'] }` |
| डिवाइस के बीच सिंक | `enableFirebaseSync(storage, config)` |
| इंटीग्रिटी / रिकवरी | `{ integrity, durableWrites, mirror, autoBackup }`; `snapshot()`/`restore()` |
| namespace से अलग रखना | `namespace` (कॉन्फ़िगरेशन में या हर काम पर) कीज़ को अलग रखता है |

एन्क्रिप्शन (2.7.0): `AES-GCM` (डिफ़ॉल्ट, AEAD) या `AES-CBC` (Encrypt-then-MAC से पुष्टि); PBKDF2 का डिफ़ॉल्ट 600,000 इटरेशन है। [एन्क्रिप्शन API](./api/features/encryption.md) देखें।

## फ़्रेमवर्क के साथ (बिना Provider) {#framework-bindings-provider-free}

```ts
// React
import { createStrataHooks } from 'strata-storage/react';
export const { useStorage } = createStrataHooks(defineStorage());

// Vue
import { createStrataComposables } from 'strata-storage/vue';
export const { useStorage } = createStrataComposables(defineStorage());

// Angular
import { provideStrata } from 'strata-storage/angular'; // providers: [provideStrata(defineStorage())]
```

## तैयार नुस्ख़े {#recipes}

**वेब ऐप, तेज़ टिकाऊ स्टोर**
```ts
import { defineStorage } from 'strata-storage';
export const storage = defineStorage({ defaultStorages: ['indexedDB', 'localStorage'] });
await storage.set('cart', items);
```

**मोबाइल पर सुरक्षित वैल्यू (Capacitor)**
```ts
import { defineStorage } from 'strata-storage';
import { SecureAdapter } from 'strata-storage/capacitor';
const storage = defineStorage();
storage.registerAdapter(new SecureAdapter());
await storage.set('token', jwt, { storage: 'secure' });
```

**डिवाइस के बीच सिंक (Firebase)**
```ts
import { enableFirebaseSync } from 'strata-storage/firebase';
await enableFirebaseSync(storage, { apiKey, authDomain, projectId, appId, firestore: true });
await storage.set('profile', data, { storage: 'firestore' });
```

**एन्क्रिप्ट की हुई गुप्त वैल्यू, समय-सीमा के साथ**
```ts
await storage.set('otp', code, { encrypt: true, encryptionPassword: pw, ttl: 300_000 });
```

**स्टोर की हुई वैल्यू में क्वेरी** (शर्त वैल्यू के अपने सीधे फ़ील्ड से मिलती है)
```ts
const rows = await storage.query({ status: 'active', score: { $gte: 10 } });
// => Array<{ key: string; value: T }>
```

## पैकेज और संपर्क {#package--contact}

- **डॉक्स:** <https://stratastorage-docs.aoneahsan.com> · **मार्केटिंग साइट:** <https://stratastorage.aoneahsan.com> · **npm:** <https://www.npmjs.com/package/strata-storage>
- **Strata Storage टीम** का ❤️ से बनाया हुआ; देखभाल [Ahsan Mahmood](https://aoneahsan.com) के हाथ में।
- सवाल, गड़बड़ी या जोड़ने में मदद: **aoneahsan@gmail.com**।

> एजेंट के लिए सावधानियाँ: ब्राउज़र में एन्क्रिप्शन के लिए `crypto.subtle` को **सुरक्षित context** (HTTPS/localhost) चाहिए; सिर्फ़ एसिंक्रोनस अडैप्टर पर और एन्क्रिप्ट या कम्प्रेस की हुई वैल्यू पर `getSync`/`setSync` एरर देते हैं; वहाँ एसिंक्रोनस API इस्तेमाल करें।

## सबसे ज़्यादा काम आने वाला API {#most-used-api}

`get<T>` · `set<T>` · `remove` · `has` · `keys` · `clear` · `query<T>` · `subscribe` · `getSync`/`setSync`/… · `snapshot`/`restore` · `getTTL`/`extendTTL`/`persist` · `cleanupExpired` · `registerAdapter`। पूरे सिग्नेचर: [कोर API](./api/core/strata.md)।

## यह भी देखें {#see-also}

- [इंस्टॉलेशन](./installation.md) · [क्विक स्टार्ट](./quick-start.md) · [कॉन्फ़िगरेशन](./configuration.md)
- [Capacitor](./guides/platforms/capacitor.md) · [Firebase](./guides/platforms/firebase.md)
- [चेंजलॉग](./reference/changelog.md)
