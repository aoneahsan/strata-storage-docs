---
description: "Cloud Firestore یا Realtime Database سے Strata Storage کو ڈیوائسز اور صارفین کے درمیان سنک کریں: انسٹال، فوری آغاز، FirebaseSyncConfig، رویہ اور احتیاط۔"
---

# Firebase سنک گائیڈ

Strata Storage کو **Firebase** کے ذریعے ڈیوائسز اور صارفین کے درمیان سنک کریں، یا تو **Cloud Firestore** سے یا **Realtime Database** سے۔ Firebase **اختیاری peer ڈیپنڈنسی** ہے: یہ تبھی لوڈ ہوتی ہے جب آپ `enableFirebaseSync` کال کریں، اس لیے استعمال نہ کریں تو آپ کے بنڈل میں کچھ نہیں بڑھتا۔ مرکزی پیکیج میں اب بھی کوئی رن ٹائم ڈیپنڈنسی نہیں ہے۔

## انسٹالیشن {#installation}

```bash
# the package itself
yarn add strata-storage

# Firebase is an OPTIONAL peer dependency — install it only if you use this feature
yarn add firebase
```

Firebase کے مددگار فنکشنز ان کے الگ انٹری پوائنٹ سے امپورٹ کریں:

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';
```

## فوری آغاز (Firestore) {#quick-start-firestore}

```typescript
import { defineStorage } from 'strata-storage';
import { enableFirebaseSync } from 'strata-storage/firebase';

const storage = defineStorage();

await enableFirebaseSync(storage, {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'your-app.firebaseapp.com',
  projectId: 'your-app',
  appId: 'YOUR_APP_ID',
  firestore: true,            // register the Firestore adapter
  collectionName: 'strata-storage', // optional (this is the default)
});

// Use it like any other store — writes go to Firestore, and onSnapshot pushes
// remote changes back into your subscribers.
await storage.set('profile', { name: 'Ada' }, { storage: 'firestore' });
const profile = await storage.get('profile', { storage: 'firestore' });
```

## فوری آغاز (Realtime Database) {#quick-start-realtime-database}

```typescript
await enableFirebaseSync(storage, {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'your-app.firebaseapp.com',
  projectId: 'your-app',
  appId: 'YOUR_APP_ID',
  realtimeDatabase: true, // register the Realtime Database adapter
});

await storage.set('counter', 1, { storage: 'realtime' });
```

آپ **دونوں** ایک ساتھ آن کر سکتے ہیں (`firestore: true, realtimeDatabase: true`)؛ ہر ایک اپنا اڈاپٹر رجسٹر کرتا ہے (`firestore` / `realtime`)۔

## کنفیگریشن: `FirebaseSyncConfig` {#configuration--firebasesyncconfig}

```typescript
interface FirebaseSyncConfig {
  apiKey: string;            // required — Firebase web API key
  authDomain: string;        // required
  projectId: string;         // required
  appId: string;             // required
  storageBucket?: string;
  messagingSenderId?: string;
  realtimeDatabase?: boolean; // register the Realtime Database adapter
  firestore?: boolean;        // register the Firestore adapter
  collectionName?: string;    // Firestore collection only (default: 'strata-storage'); the RTDB root is always 'strata-storage'
  syncInterval?: number;
}
```

Firebase ایپ پہلے سے شروع نہ ہوئی ہو تو `enableFirebaseSync` اسے شروع کرتا ہے، پھر `registerAdapter` سے مانگے گئے اڈاپٹرز آپ کے `Strata` انسٹنس پر رجسٹر کرتا ہے۔ انہیں `{ storage: 'firestore' }` یا `{ storage: 'realtime' }` سے نام دے کر چنیں، یا اپنی `defaultStorages` کی ترتیب میں شامل کریں۔

## اڈاپٹرز کا رویہ {#how-the-adapters-behave}

| | `firestore` | `realtime` |
|---|---|---|
| پائیداری | ✅ ریموٹ | ✅ ریموٹ |
| تبدیلی پر نظر (`subscribe`) | ✅ `onSnapshot` کے ذریعے | ✅ `onValue` کے ذریعے |
| کوئری ہو سکتی ہے | ✅ | ❌ |
| اسٹوریج کی ترتیب | `collectionName` میں ہر کی کے لیے ایک دستاویز | `strata-storage/<key>` |
| `size()` | `{ total: 0, count: 0 }` لوٹاتا ہے (حساب نہیں لگاتا) | موٹا سا اندازہ |

دوسری جگہوں کی تبدیلیاں آپ کے `subscribe(...)` کال بیک میں `source: 'remote'` کے ساتھ آتی ہیں، اس لیے آپ انہیں مقامی لکھائی سے الگ پہچان سکتے ہیں۔

## دستیابی جانچنا {#checking-availability}

```typescript
import { isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
}
```

`isFirebaseAvailable()` صرف تبھی `true` دیتا ہے جب اختیاری `firebase` ڈیپنڈنسی امپورٹ ہو سکے۔

## احتیاط اور اچھے طریقے {#caveats--best-practices}

- **Strata ان اڈاپٹرز کا محفوظ ڈیٹا انکرپٹ نہیں کرتا** (`encrypted: false`)۔ ڈیٹا Firebase میں جوں کا توں رکھا جاتا ہے۔ رازداری چاہیے تو اس کے ساتھ [انکرپشن کی خصوصیت](../features/encryption.md) استعمال کریں (ویلیوز ڈیوائس سے نکلنے سے پہلے انکرپٹ کریں) اور/یا رسائی کی روک کے لیے Firebase Security Rules پر انحصار کریں۔
- **اپنا Firebase پراجیکٹ محفوظ بنائیں**: Auth + Security Rules سے۔ Strata لاگ اِن کی تصدیق یا اجازتیں نہیں سنبھالتا۔
- `firestore.size()` ابھی اصل حساب نہیں لگاتا (`{ total: 0, count: 0 }`)؛ کوٹے کے حساب کے لیے اس پر انحصار نہ کریں۔
- قیمتیں اور کوٹے Strata نہیں، Firebase طے کرتا ہے؛ پڑھنے اور لکھنے کا طریقہ اسی حساب سے بنائیں۔

## یہ بھی دیکھیں {#see-also}

- [Firebase کی مثالیں](../../examples/firebase.md)
- [سنک کی خصوصیت](../features/sync.md)
- [انکرپشن گائیڈ](../features/encryption.md)
