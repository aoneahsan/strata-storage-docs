---
title: "الانتقال من ‎@capacitor/preferences"
sidebar_label: "من ‎@capacitor/preferences"
description: "استبدال استدعاءات Capacitor Preferences بمحوّل preferences في Strata Storage، والتوقف عن تحويل القيم إلى نصوص، ونسخ المفاتيح الموجودة على الجهاز."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# الانتقال من ‎@capacitor/preferences

تحفظ `@capacitor/preferences` قيمًا نصية في UserDefaults وSharedPreferences، وعلى الويب في `localStorage`. وهي أبسط خيار لبضعة إعدادات نصية، ويتولى صيانتها فريق Capacitor. يستحق الأمر التبديل عندما تصبح التفضيلات مخزنًا واحدًا بين عدة مخازن، أو بعد كثرة تكرار `JSON.stringify`.

## استدعاءات التفضيلات بلا غلاف `{ key }` {#preferences-calls-without-the--key--wrapper}

| ‎@capacitor/preferences | Strata Storage |
|---|---|
| `Preferences.set({ key, value })` | `storage.set(key, value, { storage: 'preferences' })` |
| تعيد `Preferences.get({ key })` ‏`{ value }` | تعيد `storage.get(key, { storage: 'preferences' })` القيمة |
| `Preferences.remove({ key })` | `storage.remove(key, { storage: 'preferences' })` |
| تعيد `Preferences.keys()` ‏`{ keys }` | تعيد `storage.keys(undefined, { storage: 'preferences' })` المصفوفة |
| `Preferences.clear()` | `storage.clear({ storage: 'preferences' })` |

لا يلزم أن تكون القيم نصوصًا. تدخل الكائنات وتعود كائنات.

## الإعداد والنسخ {#setup-and-copy}

تُسجَّل المحوّلات الأصلية وقت التشغيل، وتحتاج إلى `npx cap sync` بعد تثبيت الحزمة. ومن دونه لا تصل الوحدة الأصلية إلى مشروعي iOS وAndroid.

```ts
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const target = Capacitor.isNativePlatform() ? 'preferences' : 'localStorage';

export const storage = defineStorage({ defaultStorages: [target, 'memory'] });

export async function moveFromPreferences(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:preferences')) return;
  const { keys } = await Preferences.keys();
  for (const key of keys) {
    const { value } = await Preferences.get({ key });
    if (value !== null) await storage.set(key, value);
  }
  await storage.set('moved:preferences', true);
}
```

ينسخ هذا كل قيمة بالنص الذي كانت عليه. وإذا كان المخزَّن JSON، فينبغي استدعاء `JSON.parse` عليه أولًا حتى لا ينتقل التحويل إلى نص معه.

لا ينبغي افتراض أن المفاتيح القديمة والجديدة عناصر واحدة، حتى لو انتهى كلاهما في UserDefaults أو SharedPreferences. النسخ أولًا، ثم القراءة للتأكد.

## التحقق على جهاز {#check-it-on-a-device}

التشغيل في المتصفح يختبر `localStorage`، لا المسار الأصلي. يلزم تثبيت نسخة تحمل بيانات قديمة، والتحديث إلى الجديدة، وقراءة مفتاح منقول على iOS وAndroid معًا ([التحقق على الأجهزة](../guides/platforms/device-verification.md)). وتُزال الإضافة في إصدار لاحق.

## ما يقوله توثيق Capacitor {#what-the-capacitor-docs-say}

قُرئ في صفحة توثيق Capacitor وسجل npm، في 24 ديسمبر 2026. لا يتناولان IndexedDB ولا sessionStorage ولا ملفات تعريف الارتباط ولا URL ولا iOS Keychain ولا التخزين الآمن على Android، فتُركت تلك الصفوف. [التحقق من ‎@capacitor/preferences مباشرة](https://capacitorjs.com/docs/apis/preferences)، أو الاطلاع على [صفحة المقارنة جنبًا إلى جنب](https://stratastorage.aoneahsan.com/compare/capacitor-preferences).

| المخزن أو القدرة | ‎@capacitor/preferences | Strata Storage |
|---|---|---|
| localStorage | جزئيًا. يُستخدم بديلًا احتياطيًا عند التشغيل كتطبيق PWA، ولا يُختار مباشرة ([المصدر](https://capacitorjs.com/docs/apis/preferences)، 24 ديسمبر 2026) | نعم |
| التفضيلات الأصلية (UserDefaults / SharedPreferences) | نعم ([المصدر](https://capacitorjs.com/docs/apis/preferences)، 24 ديسمبر 2026) | نعم |
| مخازن الويب والمخازن الأصلية خلف API واحد | جزئيًا. API واحد فوق مخزن واحد لكل منصة، بقيم نصية فقط؛ وتقول الصفحة إنها ليست مخصصة للاستخدام كقاعدة بيانات محلية ([المصدر](https://capacitorjs.com/docs/apis/preferences)، 24 ديسمبر 2026) | نعم |
| بلا اعتماديات وقت التشغيل | نعم. ‏‎@capacitor/core اعتمادية نظيرة ([المصدر](https://registry.npmjs.org/@capacitor/preferences/latest)، 24 ديسمبر 2026) | نعم |

| معلومة عن الحزمة | ‎@capacitor/preferences | Strata Storage |
|---|---|---|
| الترخيص | MIT ([المصدر](https://registry.npmjs.org/@capacitor/preferences/latest)) | MIT ([المصدر](https://registry.npmjs.org/strata-storage/latest)) |
| إصدار npm | 9.0.3 | 5.0.1 |
| حجم الحزمة | 807 بايت بعد gzip، و1,641 بعد التصغير، الإصدار 9.0.3، 24 ديسمبر 2026. جانب JavaScript فقط؛ والشيفرة الأصلية غير محسوبة | 23,285 بايت بعد gzip، و83,954 بعد التصغير، الإصدار 5.0.1، 25 ديسمبر 2026 |
| التنزيلات الأسبوعية | 1,887,294، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/@capacitor/preferences)) | 220، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

قسنا الحجمين بأنفسنا في 24 ديسمبر 2026: ‏esbuild 0.28.2، نقطة الدخول الرئيسية كاملة، مصغّرة، دون الاعتماديات النظيرة، ثم gzip.
