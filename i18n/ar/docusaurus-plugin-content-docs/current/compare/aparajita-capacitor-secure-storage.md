---
title: "من ‎@aparajita/capacitor-secure-storage"
sidebar_label: "من ‎@aparajita/capacitor-secure-storage"
description: "استبدال استدعاءات SecureStorage بمحوّل secure في Strata Storage ونسخ قيم JSON، ومتى تعني مزامنة iCloud Keychain أن البقاء أفضل."
topics: [migration, compare]
last_update:
  date: 2026-12-24
---

# الانتقال من ‎@aparajita/capacitor-secure-storage

البقاء أفضل عند استخدام مزامنة iCloud Keychain أو ضبط الوصول إلى Keychain لكل عنصر. لا يقدم محوّل `secure` في Strata أيًا منهما، ولن ينقلهما النسخ. ومن دون هاتين الحاجتين، يكون الانتقال منطقيًا عندما يكون المخزن الآمن واحدًا من عدة مخازن يكتب فيها التطبيق.

## استدعاءات آمنة مع تسمية المخزن {#secure-calls-with-the-store-named}

| ‎@aparajita/capacitor-secure-storage | Strata Storage |
|---|---|
| `SecureStorage.set(key, data)` | `storage.set(key, data, { storage: 'secure' })` |
| `SecureStorage.get(key)` | `storage.get(key, { storage: 'secure' })` |
| `SecureStorage.remove(key)` | `storage.remove(key, { storage: 'secure' })` |
| `SecureStorage.keys()` | `storage.keys(undefined, { storage: 'secure' })` |
| `SecureStorage.clear()` | `storage.clear({ storage: 'secure' })` |
| `SecureStorage.setKeyPrefix(prefix)` | `{ namespace }` في كل استدعاء |

يقبل كلاهما بيانات بأسلوب JSON، فلا حاجة إلى تغيير شكل القيم.

## النسخ على الجهاز {#copy-on-the-device}

```ts
import { SecureStorage } from '@aparajita/capacitor-secure-storage';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

export const storage = defineStorage();

export async function moveSecrets(): Promise<void> {
  await registerCapacitorAdapters(storage);
  if (await storage.get<boolean>('moved:aparajita', { storage: 'secure' })) return;
  for (const key of await SecureStorage.keys()) {
    const value = await SecureStorage.get(key);
    if (value !== null) await storage.set(key, value, { storage: 'secure' });
  }
  await storage.set('moved:aparajita', true, { storage: 'secure' });
}
```

إذا كانت بادئة المفاتيح أو خيار المزامنة مضبوطين في الإضافة القديمة، فينبغي ضبطهما بالقيم نفسها قبل تشغيل هذا: لا تسرد `keys()` إلا البادئة الحالية.

## على الويب {#on-the-web}

يقول README الإضافة إنها ليست للاستخدام على الويب في الإنتاج. ومحوّل `secure` في Strata أصلي فقط أيضًا. لبناء ويب، يُختار مخزن من مخازن المتصفح ويُفعَّل [التشفير](../guides/features/encryption.md). يحتاج التشفير إلى كلمة مرور من مكان ما، وكلمة المرور المضمّنة في الحزمة لا تحمي شيئًا، فهذا قرار تصميم لا بد من اتخاذه.

ينبغي التحقق من القيم المنقولة على [كل جهاز](../guides/platforms/device-verification.md) قبل مسح العناصر القديمة في إصدار لاحق.

## ما يقوله README وصفحة npm {#what-the-readme-and-npm-entry-say}

جرى التحقق في 24 ديسمبر 2026 من README الإضافة وصفحتها على npm. وحيث يقول الصف «غير مذكور في الصفحات التي راجعناها»، فتلك الصفحات لم تذكر الأمر إثباتًا ولا نفيًا. [التحقق من ‎@aparajita/capacitor-secure-storage مباشرة](https://github.com/aparajita/capacitor-secure-storage)، أو الاطلاع على [صفحة المقارنة جنبًا إلى جنب](https://stratastorage.aoneahsan.com/compare/aparajita-capacitor-secure-storage).

| المخزن أو القدرة | ‎@aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| localStorage | جزئيًا. على الويب تُخزَّن البيانات بلا تشفير في localStorage للتصحيح فقط؛ ويقول README إنها ليست للاستخدام على الويب في الإنتاج ([المصدر](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| IndexedDB | غير مذكور في الصفحات التي راجعناها | نعم |
| sessionStorage | غير مذكور في الصفحات التي راجعناها | نعم |
| ملفات تعريف الارتباط | غير مذكور في الصفحات التي راجعناها | نعم |
| معاملات URL كمخزن | غير مذكور في الصفحات التي راجعناها | نعم |
| ‏iOS Keychain | نعم ([المصدر](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| التخزين الآمن على Android (بدعم Keystore) | نعم ([المصدر](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| التفضيلات الأصلية (UserDefaults / SharedPreferences) | غير مذكور في الصفحات التي راجعناها | نعم |
| مخازن الويب والمخازن الأصلية خلف API واحد | جزئيًا. API واحد للمخزن الآمن فقط ([المصدر](https://github.com/aparajita/capacitor-secure-storage/blob/main/README.md)، 24 ديسمبر 2026) | نعم |
| بلا اعتماديات وقت التشغيل | نعم. ‏‎@capacitor/core اعتمادية نظيرة منذ 9.0.0 ([المصدر](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest)، 24 ديسمبر 2026) | نعم |

| معلومة عن الحزمة | ‎@aparajita/capacitor-secure-storage | Strata Storage |
|---|---|---|
| الترخيص | MIT ([المصدر](https://registry.npmjs.org/@aparajita/capacitor-secure-storage/latest)) | MIT ([المصدر](https://registry.npmjs.org/strata-storage/latest)) |
| إصدار npm | 9.0.0 | 5.0.1 |
| حجم الحزمة | 1,684 بايت بعد gzip، و5,023 بعد التصغير، الإصدار 9.0.0، 24 ديسمبر 2026. جانب JavaScript فقط؛ والشيفرة الأصلية غير محسوبة | 23,285 بايت بعد gzip، و83,954 بعد التصغير، الإصدار 5.0.1، 25 ديسمبر 2026 |
| التنزيلات الأسبوعية | 677,217، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/@aparajita/capacitor-secure-storage)) | 220، من 16 ديسمبر 2026 إلى 22 ديسمبر 2026 ([المصدر](https://api.npmjs.org/downloads/point/last-week/strata-storage)) |

قسنا الحجمين بأنفسنا في 24 ديسمبر 2026: ‏esbuild 0.28.2، نقطة الدخول الرئيسية كاملة، مصغّرة، دون الاعتماديات النظيرة، ثم gzip.
