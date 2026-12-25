---
title: "الانتقال من unstorage إلى Strata Storage"
sidebar_label: "من unstorage"
description: "استبدال getItem وsetItem في unstorage باستدعاءات Strata Storage في شيفرة العميل، ومقابلة المشغّلات بالمحوّلات، ومتى تعني مشغّلات الخادم أن البقاء أفضل."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# الانتقال من unstorage

البقاء على unstorage أفضل إذا كانت الشيفرة نفسها تعمل على خوادم أو بيئات تشغيل طرفية، أو كانت تركّب Redis أو S3 أو Cloudflare KV. ليس لدى Strata مشغّلات للخادم ولا يسعى إلى ذلك. فهو للتخزين الذي يعيش كله على الجهاز، حيث يُراد Keychain أو تشفير Android Keystore أو SQLite أو ملفات تعريف الارتباط أو عنوان URL.

## الأسماء نفسها في معظمها {#mostly-the-same-names}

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
| `store.mount('prefs', driver)` | `{ storage: 'preferences' }` في الاستدعاءات التي تحتاجه |

بدل تركيب مشغّل على مسار، يُسمّى المحوّل في الاستدعاء، أو يُضبط الترتيب مرة واحدة بـ `defaultStorages`.

## النسخ من مشغّل إلى محوّل {#copying-across-drivers}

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

يمنع فحص البادئة النسخَ من التقاط عناصر Strata نفسها عندما تتشارك المكتبتان `localStorage`. وتوحّد unstorage الفواصل إلى `:`، فالمفتاح المكتوب `a/b` يصل بصيغة `a:b`. وينبغي تحديث أي شيفرة تبني هذه المفاتيح يدويًا.

إذا كان المشغّل القديم يستخدم `base` فينبغي ضبطها هنا أيضًا، وإلا سُردت مفاتيح من خارج منطقة التطبيق. وتُقرأ مفاتيح حقيقية من جديد قبل إزالتها.

## مشغّلات unstorage كما هي موثّقة {#unstorages-drivers-as-documented}

قرأنا قائمة المشغّلات والدليل وصفحة npm في 24 ديسمبر 2026. أربعة صفوف لا تتناولها تلك الصفحات، وهذا مذكور فيها؛ وهو نقص في المكتوب، لا حكم على المكتبة. [التحقق من unstorage مباشرة](https://unstorage.unjs.io)، أو رؤية الاثنتين معًا في [صفحة المقارنة جنبًا إلى جنب](https://stratastorage.aoneahsan.com/compare/unstorage).

| المخزن أو القدرة | unstorage | Strata Storage |
|---|---|---|
| localStorage | نعم ([المصدر](https://unstorage.unjs.io/drivers)، 24 ديسمبر 2026) | نعم |
| IndexedDB | نعم. عبر idb-keyval ‏([المصدر](https://unstorage.unjs.io/drivers)، 24 ديسمبر 2026) | نعم |
| sessionStorage | نعم ([المصدر](https://unstorage.unjs.io/drivers)، 24 ديسمبر 2026) | نعم |
| ملفات تعريف الارتباط | غير مذكور في الصفحات التي راجعناها | نعم |
| معاملات URL كمخزن | غير مذكور في الصفحات التي راجعناها | نعم |
| ‏iOS Keychain | غير مذكور في الصفحات التي راجعناها | نعم |
| التخزين الآمن على Android (بدعم Keystore) | غير مذكور في الصفحات التي راجعناها | نعم |
| التفضيلات الأصلية (UserDefaults / SharedPreferences) | نعم. يتطلب تثبيت ‎@capacitor/preferences على حدة ([المصدر](https://unstorage.unjs.io/drivers/capacitor-preferences)، 24 ديسمبر 2026) | نعم |
| مخازن الويب والمخازن الأصلية خلف API واحد | نعم. تُركَّب المشغّلات على مثيل تخزين واحد؛ ولا يغطي المشغّل الأصلي إلا التفضيلات ([المصدر](https://unstorage.unjs.io/guide)، 24 ديسمبر 2026) | نعم |
| بلا اعتماديات وقت التشغيل | نعم. لا يوجد حقل للاعتماديات؛ وحزمة كل مشغّل يثبّتها المستخدم بنفسه ([المصدر](https://registry.npmjs.org/unstorage/latest)، 24 ديسمبر 2026) | نعم |

| معلومة عن الحزمة | unstorage | Strata Storage |
|---|---|---|
| الترخيص | MIT ([المصدر](https://registry.npmjs.org/unstorage/latest)) | MIT ([المصدر](https://registry.npmjs.org/strata-storage/latest)) |
| إصدار npm | 2.0.0-beta.0. كان وسم latest في السجل يشير إلى 2.0.0-beta.0 في 24 ديسمبر 2026 | 5.0.1 |
| حجم الحزمة | 5,594 بايت بعد gzip، و18,101 بعد التصغير، الإصدار 2.0.0-beta.0، 24 ديسمبر 2026 | 23,285 بايت بعد gzip، و83,954 بعد التصغير، الإصدار 5.0.1، 25 ديسمبر 2026 |
| التنزيلات الأسبوعية | 30,061,634، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/unstorage)) | 220، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

قسنا الحجمين بأنفسنا في 24 ديسمبر 2026: ‏esbuild 0.28.2، نقطة الدخول الرئيسية كاملة، مصغّرة، دون الاعتماديات النظيرة، ثم gzip.
