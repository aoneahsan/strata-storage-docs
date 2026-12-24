---
description: "مزامنة Strata Storage بين الأجهزة والمستخدمين عبر Cloud Firestore أو Realtime Database: التثبيت، والبدء السريع، وFirebaseSyncConfig، والسلوك والتنبيهات."
---

# دليل المزامنة عبر Firebase

مزامنة Strata Storage بين الأجهزة والمستخدمين عبر **Firebase**، إما **Cloud Firestore** أو **Realtime Database**. وFirebase **اعتمادية نظيرة اختيارية**: لا تُحمَّل إلا ديناميكيًا عند استدعاء `enableFirebaseSync`، فلا تضيف شيئًا إلى حزمة التطبيق ما لم تُستخدم. وتبقى الحزمة الأساسية بلا اعتماديات وقت التشغيل.

## التثبيت {#installation}

```bash
# the package itself
yarn add strata-storage

# Firebase is an OPTIONAL peer dependency — install it only if you use this feature
yarn add firebase
```

تُستورد دوال Firebase المساعدة من نقطة الدخول المخصصة:

```typescript
import { enableFirebaseSync, isFirebaseAvailable } from 'strata-storage/firebase';
```

## البدء السريع (Firestore) {#quick-start-firestore}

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

## البدء السريع (Realtime Database) {#quick-start-realtime-database}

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

يمكن تفعيل **الاثنين** معًا (`firestore: true, realtimeDatabase: true`)؛ ويسجل كل منهما محوّله الخاص (`firestore` / `realtime`).

## الإعدادات: ‏`FirebaseSyncConfig` {#configuration--firebasesyncconfig}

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

تهيئ `enableFirebaseSync` تطبيق Firebase إذا لم يكن مهيأ، ثم تسجل المحوّل المطلوب أو المحوّلين على مثيل `Strata` عبر `registerAdapter`. ويُستهدفان صراحةً بـ `{ storage: 'firestore' }` أو `{ storage: 'realtime' }`، أو يُضافان إلى ترتيب `defaultStorages`.

## سلوك المحوّلين {#how-the-adapters-behave}

| | `firestore` | `realtime` |
|---|---|---|
| الدوام | ✅ بعيد | ✅ بعيد |
| قابلية المراقبة (`subscribe`) | ✅ عبر `onSnapshot` | ✅ عبر `onValue` |
| قابل للاستعلام | ✅ | ❌ |
| تنظيم التخزين | مستند واحد لكل مفتاح في `collectionName` | `strata-storage/<key>` |
| `size()` | يعيد `{ total: 0, count: 0 }` (غير محسوب) | تقدير تقريبي |

تصل التغييرات البعيدة عبر دالة `subscribe(...)` بصيغة `source: 'remote'`، فيمكن تمييزها من الكتابات المحلية.

## التحقق من التوفر {#checking-availability}

```typescript
import { isFirebaseAvailable } from 'strata-storage/firebase';

if (await isFirebaseAvailable()) {
  await enableFirebaseSync(storage, config);
}
```

تنتهي `isFirebaseAvailable()` إلى `true` فقط عندما يمكن استيراد الاعتمادية الاختيارية `firebase`.

## التنبيهات وأفضل الممارسات {#caveats--best-practices}

- **لا يشفّر Strata بيانات هذين المحوّلين في مكان تخزينها** ‏(`encrypted: false`). تُخزَّن البيانات في Firebase كما هي. وعند الحاجة إلى السرية، يُجمع ذلك مع [ميزة التشفير](../features/encryption.md) (تشفير القيم قبل مغادرتها الجهاز) و/أو يُعتمد على Firebase Security Rules للتحكم في الوصول.
- **تأمين مشروع Firebase** بـ Auth وSecurity Rules؛ فلا يدير Strata المصادقة ولا الصلاحيات.
- `firestore.size()` تنفيذ شكلي (`{ total: 0, count: 0 }`)؛ فلا يُعتمد عليه في حساب الحصة.
- الأسعار والحصص تحددها Firebase لا Strata؛ وينبغي تصميم أنماط القراءة والكتابة على هذا الأساس.

## انظر أيضًا {#see-also}

- [أمثلة Firebase](../../examples/firebase.md)
- [ميزة المزامنة](../features/sync.md)
- [دليل التشفير](../features/encryption.md)
