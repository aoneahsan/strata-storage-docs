---
title: "دليل الترحيل في Strata Storage"
sidebar_position: 9
topics: [migration, capacitor, web]
description: "الترقية إلى إعداد Strata Storage الحالي: ‏defineStorage()‎ على الويب، وتسجيل اختياري لمحوّلات Capacitor، وما يحدث للمفاتيح الموجودة، وكيفية التحقق."
---

# دليل الترحيل في Strata Storage

تصدّر الحزمة الرئيسية فئة `Strata`، لكن `new Strata()` يبدأ **بلا محوّلات مسجلة**. تُستخدم `defineStorage()` لمجموعة الويب القياسية، أو تُسجَّل المحوّلات صراحةً قبل استدعاء دوال التخزين. والمحوّلات الأصلية في نقطة الدخول `strata-storage/capacitor`.

## من 4.x إلى 5.0 {#from-4x-to-50}

**أُغلق 4.x ولن تصدر له إصدارات أخرى.** يُستخدم 5.x.

**القراءة الفاشلة ترمي خطأ.** كانت `get()` على المخازن الأصلية الأربعة و`localStorage` و`sessionStorage` وCache API تجيب بـ `null` عندما لا يكون شيء مخزّنًا وعندما تفشل القراءة أيضًا. أما الآن فيُرفض الفشل بالخطأ الجديد `StorageReadError` ‏(`code: 'STORAGE_READ_FAILED'`)؛ وتعني `null` أنه لا شيء مخزّن. وإذا كان التطبيق يفهم `null` على أنها «لا تسجيل دخول»، فلن يُخرج المستخدمين بعد الآن بسبب مخزن مفاتيح مقفل.

```typescript
import { StorageReadError } from 'strata-storage';

try {
  const session = await storage.get('session', { storage: 'secure' });
  if (session === null) showSignIn();
} catch (error) {
  if (error instanceof StorageReadError) retryLater();
  else throw error;
}
```

**لا يرجع `secure` أبدًا إلى مخزن غير مشفّر.** مع `defaultStorages: ['secure', 'localStorage']` وبلا محوّلات أصلية مسجلة، كان 4.x يكتب القيمة في `localStorage`. أما 5.0 فيرمي خطأ. تُضبط `allowInsecureFallback: 'web'` للسماح بذلك في المتصفحات فقط، أو `true` للسماح به في كل مكان. وأي مخزن آخر في القائمة لم يسجله شيء لا يزال يُتخطى، مع تحذير واحد في وحدة التحكم.

```typescript
const storage = defineStorage({
  defaultStorages: ['secure', 'localStorage'],
  allowInsecureFallback: 'web',
});
await registerCapacitorAdapters(storage);
```

**انتقل المثيل الجاهز `storage` إلى `strata-storage/default`،** مع `ensureInitialized` والتصدير الافتراضي. ولم يعد استيراد `strata-storage` ينشئ مثيلًا. وأخذ تصدير صغير واحد منه يكلف الآن 0.3 kB بعد gzip، بعد أن كان 20.4 kB. ولا يزال التطبيق الذي يستدعي `defineStorage()` يحمل محوّلات الويب، ويكبر بمقدار 0.9 kB.

```diff
- import { storage } from 'strata-storage';
+ import { storage } from 'strata-storage/default';
```

**يستورد `strata-storage/capacitor` ‏`@capacitor/core` بنفسه.** كان يبحث عن الإضافة في `window.Capacitor`، وهذا لا ينجح إلا بعد أن يحمّل التطبيق `@capacitor/core`. وقبل ذلك كان كل مخزن أصلي يعلن أنه غير متاح، بلا رجعة.

**لم تعد نسخة المتصفح من الإضافة تقدم `secure`.** كانت تحفظ تلك القيم في IndexedDB بلا تشفير.

**يستخدم التشفير على Android مفاتيح محفوظة في Android Keystore** ‏(AES-256-GCM للإدخالات وHMAC-SHA256 لأسمائها) بدل `EncryptedSharedPreferences` المهملة من Jetpack. وتنتقل القيم التي كتبها 4.x إلى الملف الجديد عند أول قراءة لكل منها؛ ولا تُزال النسخة القديمة إلا بعد وجود الجديدة على القرص. واختفت ملاحظة الإهمال في Gradle. وإذا كانت شيفرة أصلية في التطبيق تفتح الملف القديم مباشرة، فتُقرأ تلك القيم عبر Strata بدلًا من ذلك.

## إعداد الويب {#web-setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

await storage.set('draft', { title: 'First draft' });
const draft = await storage.get<{ title: string }>('draft');
```

تسجل دالة المصنع محوّلات الويب وتتهيأ عند أول عملية. واستدعاء `initialize()` يدويًا اختياري. أما إعداد `new Strata()` اليدوي فيجب أن يستدعي `registerWebAdapters(storage)` أو `storage.registerAdapter(...)` قبل الاستخدام.

## إعداد Capacitor {#capacitor-setup}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: Capacitor.isNativePlatform()
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
await registerCapacitorAdapters(storage);

await storage.set('draft', { title: 'First draft' });
```

تسجل `registerCapacitorAdapters()` محوّلات Preferences وSQLite وSecure وFilesystem على منصة Capacitor أصلية، ثم تحدّث المثيل. وفي المتصفح لا تسجل أي محوّل أصلي. تُستورد من المسار الفرعي لـ Capacitor، لا من جذر الحزمة.

## المفاتيح الموجودة {#existing-keys}

يكتب محوّلا الويب `localStorage` و`sessionStorage` الآن بالبادئة الفعلية `strata:`. وتستطيع المكتبة تبني أغلفتها الأقدم بلا بادئة عند القراءة. وإذا كان سكربت خارجي يقرأ مفتاحًا فعليًا مباشرة قبل تحميل Strata، تُضبط `keyPrefix: false` ويُختبر ذلك القارئ قبل الترقية؛ وتشرح [الإعدادات](./configuration.md#key-ownership) فحص الملكية.

## التحقق من الترحيل {#verify-the-migration}

1. البناء بصادرات الحزمة الحالية وفحص التسجيل في كل مثيل `new Strata()` مخصص.
2. قراءة مفتاح معروف من قبل الترقية، وكتابة قيمة جديدة، وإعادة التحميل ثم قراءتها.
3. على iOS وAndroid، مزامنة المشروع الأصلي واتباع [دليل التحقق على الجهاز](./guides/platforms/device-verification.md). فاختبارات المتصفح لا تستطيع إثبات الدوام الأصلي.
