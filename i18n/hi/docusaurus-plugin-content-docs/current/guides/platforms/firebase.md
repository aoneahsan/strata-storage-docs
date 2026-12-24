---
description: "Cloud Firestore या Realtime Database से Strata Storage को डिवाइस और यूज़र के बीच सिंक करें: इंस्टॉल, क्विक स्टार्ट, FirebaseSyncConfig, व्यवहार और सावधानियाँ।"
---

# Firebase सिंक गाइड

**Firebase** से, यानी **Cloud Firestore** या **Realtime Database** से, Strata Storage को डिवाइस और यूज़र के बीच सिंक करें। Firebase **वैकल्पिक peer dependency** है: वह तभी लोड होता है जब आप `enableFirebaseSync` कॉल करें, इसलिए इस्तेमाल न हो तो आपके बंडल में कुछ नहीं जुड़ता। कोर पैकेज में अब भी कोई रनटाइम डिपेंडेंसी नहीं है।

## इंस्टॉलेशन {#installation}

```bash
# the package itself
yarn add strata-storage

# Firebase is an OPTIONAL peer dependency — install it only if you use this feature
yarn add firebase
```

Firebase के सहायक फ़ंक्शन उनके अलग एंट्री पॉइंट से इंपोर्ट करें:

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';
```

## क्विक स्टार्ट (Firestore) {#quick-start-firestore}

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

## क्विक स्टार्ट (Realtime Database) {#quick-start-realtime-database}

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

**दोनों** एक साथ चालू हो सकते हैं (`firestore: true, realtimeDatabase: true`); हर एक अपना अडैप्टर रजिस्टर करता है (`firestore` / `realtime`)।

## कॉन्फ़िगरेशन: `FirebaseSyncConfig` {#configuration--firebasesyncconfig}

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

Firebase ऐप पहले से शुरू न हो, तो `enableFirebaseSync` उसे शुरू करता है, फिर माँगे गए अडैप्टर को `registerAdapter` से आपके `Strata` इंस्टेंस पर रजिस्टर करता है। उन्हें `{ storage: 'firestore' }` या `{ storage: 'realtime' }` से नाम देकर चुनें, या अपने `defaultStorages` के क्रम में जोड़ें।

## अडैप्टर का व्यवहार {#how-the-adapters-behave}

| | `firestore` | `realtime` |
|---|---|---|
| टिकाऊपन | ✅ रिमोट | ✅ रिमोट |
| बदलाव पर नज़र (`subscribe`) | ✅ `onSnapshot` से | ✅ `onValue` से |
| क्वेरी होती है | ✅ | ❌ |
| स्टोर करने का ढाँचा | `collectionName` में हर की का एक दस्तावेज़ | `strata-storage/<key>` |
| `size()` | `{ total: 0, count: 0 }` लौटाता है (गिना नहीं जाता) | मोटा अनुमान |

रिमोट के बदलाव आपके `subscribe(...)` कॉलबैक में `source: 'remote'` के साथ आते हैं, इसलिए उन्हें लोकल लिखाई से अलग पहचाना जा सकता है।

## उपलब्धता जाँचना {#checking-availability}

```typescript
import { isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
}
```

`isFirebaseAvailable()` तभी `true` देता है जब वैकल्पिक `firebase` डिपेंडेंसी इंपोर्ट हो सके।

## सावधानियाँ और अच्छे तरीक़े {#caveats--best-practices}

- **Strata इन अडैप्टर में रखा डेटा एन्क्रिप्ट नहीं करता** (`encrypted: false`)। डेटा Firebase में जैसा है वैसा ही रहता है। गोपनीयता चाहिए, तो इसके साथ [एन्क्रिप्शन फ़ीचर](../features/encryption.md) रखें (वैल्यू डिवाइस से निकलने से पहले एन्क्रिप्ट हों) और/या पहुँच के नियंत्रण के लिए Firebase Security Rules पर भरोसा करें।
- **अपने Firebase प्रोजेक्ट को** Auth + Security Rules से **सुरक्षित करें**; Strata साइन इन या अधिकार नहीं संभालता।
- `firestore.size()` असली गिनती नहीं है (`{ total: 0, count: 0 }`); कोटे का हिसाब इस पर न टिकाएँ।
- क़ीमत और कोटा Firebase तय करता है, Strata नहीं; पढ़ने और लिखने का ढंग उसी हिसाब से बनाएँ।

## यह भी देखें {#see-also}

- [Firebase के उदाहरण](../../examples/firebase.md)
- [सिंक फ़ीचर](../features/sync.md)
- [एन्क्रिप्शन गाइड](../features/encryption.md)
