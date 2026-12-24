---
title: "دليل منصة Android"
topics: [android, capacitor]
description: "Strata Storage على Android: تثبيت إضافة Capacitor وإعدادها، والاختيار بين preferences وsecure وsqlite وfilesystem، والتحقق من القراءة على جهاز."
---

# دليل منصة Android

توفر إضافة Capacitor في Strata Storage محوّلات `preferences` ‏(SharedPreferences) و`secure` (تفضيلات مشفّرة) و`sqlite` و`filesystem` على Android.

## التثبيت {#installation}

```bash
yarn add strata-storage
yarn cap sync android
```

يستهدف Strata Storage 5.x ‏Capacitor 9. تُصرَّف مكتبة Android الخاصة به على API 37 وتتطلب API 26 أو أحدث. ويشفّر محوّل `secure` بـ AES-256-GCM وبمفاتيح محفوظة في Android Keystore؛ وتنتقل القيم التي كتبها 4.x إلى الملف الجديد عند أول قراءة لكل منها. وتأتي المكتبة بقواعد R8 للتطبيقات التي تستخدمها. ويختار التطبيق المضيف target SDK الخاص به؛ وينبغي فحص الإعدادات المدمجة قبل الإصدار.

## الإعداد الأصلي {#native-setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['sqlite', 'preferences', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('draft:1', { title: 'First draft' }, { storage: 'sqlite' });
await storage.set('token', token, { storage: 'secure' });
```

تتطلب المحوّلات الأصلية تطبيق Capacitor يعمل على Android. ويستخدم محوّل Filesystem المجلد الداخلي للتطبيق، فلا تتطلب هذه الواجهة أذونات واسعة للتخزين الخارجي. لا ينبغي إضافة `MANAGE_EXTERNAL_STORAGE` ولا أذونات القراءة/الكتابة القديمة من أجل عمليات هذه المحوّلات.

## خيارات التخزين {#storage-choices}

| المحوّل | يُستخدم لـ | الحد |
|---|---|---|
| `preferences` | إعدادات التطبيق الصغيرة | غير مشفّر |
| `secure` | بيانات مفتاح/قيمة حساسة | لا خيار لنافذة مصادقة حيوية عبر `StorageOptions` |
| `sqlite` | مجموعات مفتاح/قيمة منظمة أكبر | لا توجد في `Strata` على المستوى الأعلى واجهة `transaction()` ذرية |
| `filesystem` | قيمة JSON واحدة في ملف لكل مفتاح | لا خيار للمجلد لكل استدعاء |

حقلا الإعدادات `adapters.preferences` و`adapters.secure` قيمتان منطقيتان. أما خيارات لكل استدعاء مثل `directory` و`allowBackup` و`keyAlias` و`userAuthenticationRequired` فليست في واجهة TypeScript العامة. تُدار سياسة النسخ الاحتياطي في Android من الإعدادات الأصلية للتطبيق المضيف، لا بخيار في `set()`.

## التحقق {#verification}

تُشغَّل [مصفوفة الأجهزة الأصلية](./device-verification.md) بعد مزامنة الحزمة. وتُفحص القراءة والكتابة، والدوام بعد الإيقاف الإجباري، وعزل SQLite، والعمليات القائمة على الملفات على جهاز أو محاكٍ. فمتصفح الويب لا يختبر الجسر الأصلي.

## انظر أيضًا {#see-also}

- [دليل Capacitor](./capacitor.md)
- [محوّل SQLite](../../api/adapters/capacitor/sqlite.md)
- [محوّل Secure](../../api/adapters/capacitor/secure.md)
