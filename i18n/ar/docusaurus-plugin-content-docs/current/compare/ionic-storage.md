---
title: "الانتقال من ‎@ionic/storage"
sidebar_label: "من ‎@ionic/storage"
topics: [migration, compare]
last_update:
  date: 2026-12-24
description: "الانتقال من ‎@ionic/storage إلى Strata Storage: الاستدعاءات متقابلة واحدًا لواحد ما عدا create()‎، ونسخ المفاتيح الموجودة، ومقارنة المخازن الأصلية والتشفير."
---

# الانتقال من ‎@ionic/storage

تقوم `@ionic/storage` على localForage ولها شكل المفاتيح والقيم نفسه، فالاستدعاءات متقابلة واحدًا لواحد. ومع Ionic ووحدة Angular الخاصة به وخطة لاستخدام Ionic Secure Storage، يكون البقاء معقولًا. ويناسب Strata أكثر من يفضّل الحصول على التشفير والمخازن الأصلية من حزمة واحدة بلا مشغّلات تُضاف.

## واحد لواحد، ما عدا `create()` {#one-to-one-apart-from-create}

| ‎@ionic/storage | Strata Storage |
|---|---|
| `await store.create()` | غير لازم: يبدأ المثيل عند أول استخدام |
| `store.set(key, value)` | `storage.set(key, value)` |
| `store.get(key)` | `storage.get(key)` |
| `store.remove(key)` | `storage.remove(key)` |
| `store.keys()` | `storage.keys()` |
| `store.clear()` | `storage.clear()` |
| `store.forEach(fn)` | `keys()` و`get()` في حلقة |
| `store.length()` | `(await storage.keys()).length` |
| `defineDriver(CordovaSQLiteDriver)` | `registerCapacitorAdapters(storage)` |

## نسخ المفاتيح الموجودة {#copy-the-existing-keys}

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

إذا كان `name` أو `storeName` أو `driverOrder` مضبوطًا بقيمة مخصصة، فتُمرر الخيارات نفسها إلى `new Storage()`، وإلا سيُفتح مخزن فارغ ولن يُنسخ شيء. يُشغَّل هذا داخل التطبيق على الجهاز، لأن البيانات القديمة موجودة هناك.

## المخازن الأصلية والتشفير {#native-stores-and-encryption}

في البناء الأصلي، تُسجَّل المحوّلات ويُختار `sqlite` أو `preferences` أو `secure` لكل استدعاء ([إعداد Capacitor](../migration.md#capacitor-setup)). التشفير جزء من الحزمة ومتوقف افتراضيًا: `{ encrypt: true }` في `set()`، مع كلمة مرور في إعدادات `encryption` للمثيل ([دليل التشفير](../guides/features/encryption.md)). وصيغته مختلفة عن Ionic Secure Storage، فكل ما شُفّر هناك يجب أن يُقرأ عبر ذلك المنتج أولًا.

## من README الخاص بـ ‎@ionic/storage {#read-from-ionicstorages-readme}

كما قُرئ في 24 ديسمبر 2026. يتناول README وصفحة npm ‏localStorage وIndexedDB والواجهة القائمة على المشغّلات والاعتماد على localforage. ولا يذكران sessionStorage ولا ملفات تعريف الارتباط ولا URL ولا Keychain ولا التخزين الآمن على Android ولا التفضيلات الأصلية، فتُركت تلك الصفوف. [التحقق من ‎@ionic/storage مباشرة](https://github.com/ionic-team/ionic-storage)، أو المقارنة في [صفحة المقارنة جنبًا إلى جنب](https://stratastorage.aoneahsan.com/compare/ionic-storage).

| المخزن أو القدرة | ‎@ionic/storage | Strata Storage |
|---|---|---|
| localStorage | نعم ([المصدر](https://github.com/ionic-team/ionic-storage/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| IndexedDB | نعم ([المصدر](https://github.com/ionic-team/ionic-storage/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| مخازن الويب والمخازن الأصلية خلف API واحد | جزئيًا. API واحد بترتيب للمشغّلات؛ وتحتاج SQLite الأصلية إلى مشغّل Cordova يُثبَّت على حدة أو إلى Ionic Secure Storage ([المصدر](https://github.com/ionic-team/ionic-storage/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| بلا اعتماديات وقت التشغيل | لا. تعتمد على localforage ([المصدر](https://registry.npmjs.org/@ionic/storage/latest)، 24 ديسمبر 2026) | نعم |

| معلومة عن الحزمة | ‎@ionic/storage | Strata Storage |
|---|---|---|
| الترخيص | MIT ([المصدر](https://registry.npmjs.org/@ionic/storage/latest)) | MIT ([المصدر](https://registry.npmjs.org/strata-storage/latest)) |
| إصدار npm | 4.0.0 | 5.0.1 |
| حجم الحزمة | 10,394 بايت بعد gzip، و31,983 بعد التصغير، الإصدار 4.0.0، 24 ديسمبر 2026 | 23,285 بايت بعد gzip، و83,954 بعد التصغير، الإصدار 5.0.1، 25 ديسمبر 2026 |
| التنزيلات الأسبوعية | 149,004، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/@ionic/storage)) | 220، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

قسنا الحجمين بأنفسنا في 24 ديسمبر 2026: ‏esbuild 0.28.2، نقطة الدخول الرئيسية كاملة، مصغّرة، دون الاعتماديات النظيرة، ثم gzip.
