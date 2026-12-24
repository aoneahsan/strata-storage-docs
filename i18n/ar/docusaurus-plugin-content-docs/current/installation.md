---
title: "تثبيت Strata Storage"
sidebar_position: 2
topics: [installation, capacitor]
description: "تثبيت Strata Storage 5.0.0 مع Node 24.13 أو أحدث، والتحقق من كتابة في المتصفح، ثم إضافة ربط إطار عمل أو محوّلات Capacitor أو Firebase عند الحاجة."
---

# التثبيت

يتطلب Strata Storage 5.0.0 ‏Node 24.13 أو أحدث في أدوات البناء، ويُنشر بصيغة ESM. ولا اعتماديات وقت التشغيل في الحزمة الأساسية. وتكاملات أطر العمل وFirebase وCapacitor مسارات استيراد فرعية اختيارية لها متطلباتها من الاعتماديات النظيرة. وتستهدف إضافتها الأصلية Capacitor 9. و5.x هو الخط الذي تجري صيانته: لن تصدر إصدارات أخرى من 4.x وما قبله. للترقية من 4.x، يُقرأ [دليل الترحيل](./migration.md#from-4x-to-50) أولًا.

## إضافة الحزمة {#add-the-package}

```bash
yarn add strata-storage
```

مع مدير حزم آخر، يُستخدم أمر إضافة الحزم المعتاد فيه. ونقطة الدخول الأساسية للمتصفح هي `strata-storage`.

## التحقق من كتابة في المتصفح {#verify-a-browser-write}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('installation-check', 'ready', { storage: 'memory' });
const result = await storage.get<string>('installation-check', {
  storage: 'memory',
});
console.log(result); // ready
```

تسجل `defineStorage()` محوّلات الويب القياسية وتتهيأ عند أول استخدام. يعمل فحص الذاكرة في صفحة متصفح دون طلب تخزين دائم. ثم يُتبع [البدء السريع](./quick-start.md) مع المحوّل الذي سيستخدمه التطبيق.

## إضافة ربط إطار عمل عند الحاجة فقط {#add-a-framework-binding-only-when-needed}

تصدّر الحزمة `strata-storage/react` و`strata-storage/vue` و`strata-storage/angular`. تُثبَّت الاعتمادية النظيرة لإطار العمل المقابل في التطبيق ويُتبع [مثال التكامل](./examples/README.md) الخاص به. ولا يحتاج استدعاء `defineStorage()` الأساسي إلى Provider ولا إضافة من إطار العمل.

## إضافة محوّلات Capacitor في تطبيقات Capacitor فقط {#add-capacitor-adapters-only-in-a-capacitor-app}

تُثبَّت الاعتمادية النظيرة الاختيارية `@capacitor/core` عبر مدير الحزم في التطبيق، ويُزامَن المشروع الأصلي بعد تثبيت الحزمة. وتُسجَّل المحوّلات قبل اختيار مكان تخزين أصلي:

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage();
await registerCapacitorAdapters(storage);
await storage.set('device-setting', 'ready', { storage: 'preferences' });
const result = await storage.get<string>('device-setting', {
  storage: 'preferences',
});
```

يتطلب هذا المقتطف تطبيق Capacitor يعمل على iOS أو Android. وفي علامة تبويب بالمتصفح تعود دالة التسجيل دون إضافة محوّلات أصلية. يُنفَّذ [تسلسل التحقق على الجهاز](./guides/platforms/device-verification.md)، بما فيه قراءة بعد إعادة تشغيل التطبيق. يستخدم محوّل Secure تخزين المنصة لكنه لا يتيح خيارًا لنافذة مصادقة حيوية؛ فلا ينبغي إضافة نص استخدام Face ID من أجل هذه الحزمة وحدها.

## تكامل Firebase الاختياري {#optional-firebase-integration}

لا تُثبَّت الاعتمادية النظيرة `firebase` إلا إذا كان التطبيق يستخدم [تكامل Firebase](./guides/platforms/firebase.md). ويبقى إعدادها والمصادقة فيها من مسؤولية التطبيق. ولا توفر الحزمة الأساسية حسابًا مستضافًا ولا مزامنة تلقائية بين الأجهزة.

## كلمات مرور التشفير {#encryption-passwords}

لا ينبغي وضع كلمة مرور تشفير في ملف `.env` للمتصفح ولا في إعدادات مبنية ضمن الحزمة: فقد تضمّنها أدوات البناء في JavaScript علنية. تحتاج الكتابة المشفّرة إلى مثيل مفعّل فيه التشفير **وإلى** كلمة مرور يدخلها المستخدم أو يوفرها مسار مناسب آخر وقت التشغيل. الخيارات الدقيقة وما يترتب عليها في الاسترداد في [دليل التشفير](./guides/features/encryption.md). ومكان سر الخادم هو الخادم وحده.

## استكشاف الأخطاء وإصلاحها {#troubleshooting}

- تعني رسالة “No available storage adapters” عادةً أن مثيل `new Strata()` منشأ يدويًا بلا محوّلات مسجلة. تُستخدم `defineStorage()` لمجموعة المتصفح القياسية، أو يُسجَّل المحوّل صراحةً.
- لا يمكن اختيار محوّل أصلي من صفحة متصفح عادية. ينبغي فحص تسجيل Capacitor وبيئة تشغيل الجهاز.
- إذا رمت كتابة مشفّرة خطأ لغياب كلمة المرور، تُوفَّر كلمة المرور عبر مسار التطبيق؛ ولا يُعطَّل الخطأ ولا تُضمَّن كلمة مرور ثابتة في الحزمة.

مسارات أخطاء أخرى في [استكشاف الأخطاء وإصلاحها](./reference/troubleshooting.md).
