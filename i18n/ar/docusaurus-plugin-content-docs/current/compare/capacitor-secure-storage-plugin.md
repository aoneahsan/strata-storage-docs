---
title: "من capacitor-secure-storage-plugin"
sidebar_label: "من capacitor-secure-storage-plugin"
description: "استبدال استدعاءات SecureStoragePlugin بمحوّل secure في Strata Storage ونسخ الأسرار على الجهاز، مع حدود ذلك المحوّل."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# الانتقال من capacitor-secure-storage-plugin

تؤدي هذه الإضافة مهمة واحدة: أسرار نصية في Keychain وفي تفضيلات يدعمها Keystore. إذا كان هذا كل ما يخزّنه التطبيق، فالبقاء عليها أفضل. ويحين التبديل عندما يجاور المخزن الآمن مخازن أخرى ويُراد شكل استدعاء واحد لها جميعًا.

## فك غلاف `{ value }` {#unwrapping--value-}

| capacitor-secure-storage-plugin | Strata Storage |
|---|---|
| `SecureStoragePlugin.set({ key, value })` | `storage.set(key, value, { storage: 'secure' })` |
| تعيد `SecureStoragePlugin.get({ key })` ‏`{ value }` | تعيد `storage.get(key, { storage: 'secure' })` القيمة |
| `SecureStoragePlugin.remove({ key })` | `storage.remove(key, { storage: 'secure' })` |
| تعيد `SecureStoragePlugin.keys()` ‏`{ value }` | تعيد `storage.keys(undefined, { storage: 'secure' })` المصفوفة |
| `SecureStoragePlugin.clear()` | `storage.clear({ storage: 'secure' })` |

تعيد `get()` هنا `null` للمفتاح الغائب. وإذا كانت الشيفرة تلتقط رفضًا من الإضافة لاكتشاف غياب المفتاح، فينبغي تغيير ذلك الفحص.

## النسخ على الجهاز {#copy-on-the-device}

```ts
import { SecureStoragePlugin } from 'capacitor-secure-storage-plugin';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:secure-plugin', { storage: 'secure' })) return;
  const { value: keys } = await SecureStoragePlugin.keys();
  for (const key of keys) {
    const { value } = await SecureStoragePlugin.get({ key });
    await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:secure-plugin', true, { storage: 'secure' });
}
```

لا ينبغي تسجيل هذه القيم في السجلات أثناء اختبار النسخ. ويلزم تشغيل `npx cap sync` بعد التثبيت، وإلا لن تصل الوحدة الأصلية إلى المشاريع.

## حدود تُقرأ أولًا {#limits-to-read-first}

لا يتيح محوّل `secure` ضبط إتاحة Keychain ولا اشتراط القياسات الحيوية ولا نافذة مصادقة ([محوّل secure](../api/adapters/capacitor/secure.md)). وهو أصلي فقط أيضًا. لن يختبره التشغيل في المتصفح، فينبغي التحقق من القراءة على [كل جهاز](../guides/platforms/device-verification.md)، وبعدها فقط تُزال عناصر الإضافة بـ `SecureStoragePlugin.clear()` في إصدار لاحق.

## الإضافة حسب README الخاص بها {#the-plugin-per-its-readme}

من README وصفحة npm، في 24 ديسمبر 2026. تقول خمسة صفوف «غير مذكور في الصفحات التي راجعناها»: لا تطرحها صفحات الإضافة، وهذا لا يخبر بشيء عن قدرتها عليها. [التحقق من capacitor-secure-storage-plugin مباشرة](https://github.com/martinkasa/capacitor-secure-storage-plugin)، أو فتح [صفحة المقارنة جنبًا إلى جنب](https://stratastorage.aoneahsan.com/compare/capacitor-secure-storage-plugin).

| المخزن أو القدرة | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| localStorage | جزئيًا. على الويب تذهب القيم إلى localStorage بترميز base64؛ ويقول README إن المتصفح ليس فيه تخزين آمن ([المصدر](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)، 24 ديسمبر 2026) | نعم |
| IndexedDB | غير مذكور في الصفحات التي راجعناها | نعم |
| sessionStorage | غير مذكور في الصفحات التي راجعناها | نعم |
| ملفات تعريف الارتباط | غير مذكور في الصفحات التي راجعناها | نعم |
| معاملات URL كمخزن | غير مذكور في الصفحات التي راجعناها | نعم |
| ‏iOS Keychain | نعم ([المصدر](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)، 24 ديسمبر 2026) | نعم |
| التخزين الآمن على Android (بدعم Keystore) | نعم ([المصدر](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)، 24 ديسمبر 2026) | نعم |
| التفضيلات الأصلية (UserDefaults / SharedPreferences) | غير مذكور في الصفحات التي راجعناها | نعم |
| مخازن الويب والمخازن الأصلية خلف API واحد | جزئيًا. API واحد للمخزن الآمن فقط، بقيم نصية ([المصدر](https://github.com/martinkasa/capacitor-secure-storage-plugin/blob/master/README.md)، 24 ديسمبر 2026) | نعم |
| بلا اعتماديات وقت التشغيل | نعم. ‏‎@capacitor/core اعتمادية نظيرة ([المصدر](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest)، 24 ديسمبر 2026) | نعم |

| معلومة عن الحزمة | capacitor-secure-storage-plugin | Strata Storage |
|---|---|---|
| الترخيص | MIT ([المصدر](https://registry.npmjs.org/capacitor-secure-storage-plugin/latest)) | MIT ([المصدر](https://registry.npmjs.org/strata-storage/latest)) |
| إصدار npm | 0.15.0 | 5.0.1 |
| حجم الحزمة | 657 بايت بعد gzip، و1,424 بعد التصغير، الإصدار 0.15.0، 24 ديسمبر 2026. جانب JavaScript فقط؛ والشيفرة الأصلية غير محسوبة | 23,285 بايت بعد gzip، و83,954 بعد التصغير، الإصدار 5.0.1، 25 ديسمبر 2026 |
| التنزيلات الأسبوعية | 360,708، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/capacitor-secure-storage-plugin)) | 220، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

قسنا الحجمين بأنفسنا في 24 ديسمبر 2026: ‏esbuild 0.28.2، نقطة الدخول الرئيسية كاملة، مصغّرة، دون الاعتماديات النظيرة، ثم gzip.
