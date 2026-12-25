---
title: "دليل منصة Capacitor"
topics: [capacitor, ios, android]
description: "استخدام Strata Storage في تطبيق Capacitor: تسجيل محوّلات preferences وsqlite وsecure وfilesystem الأصلية من strata-storage/capacitor، ثم اختبارها."
---

# دليل منصة Capacitor

يأتي Strata Storage بمحوّلات الويب في نقطة دخوله الرئيسية. أما المحوّلات الأصلية `preferences` و`sqlite` و`secure` و`filesystem` فاختيارية عبر `strata-storage/capacitor`.

يستهدف Strata Storage 5.x ‏Capacitor 9. وتتطلب الإضافة الأصلية Android API 26 أو أحدث وiOS 16 أو أحدث.

## التثبيت {#installation}

```bash
yarn add strata-storage @capacitor/core
yarn cap sync
```

تُبنى المشاريع الأصلية للتطبيق المضيف وتُزامَن بعد تثبيت الحزمة. ولا تعمل الإضافة الأصلية إلا داخل تطبيق Capacitor على iOS أو Android.

## إعداد أساسي {#basic-setup}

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
const draft = await storage.get<{ title: string }>('draft');
```

تسجل `defineStorage()` محوّلات الويب. وتضيف `registerCapacitorAdapters()` المحوّلات الأصلية وتحدّث المثيل على منصة أصلية؛ وفي المتصفح تعود دون تسجيلها. تُستدعى قبل أول عملية أصلية. وينبغي استخدام مثيل واحد مجهّز في التطبيق بدل إنشاء مثيل لكل شاشة.

## اكتشاف المنصة {#platform-detection}

```typescript
import { Capacitor } from '@capacitor/core';

const platform = Capacitor.getPlatform(); // 'web', 'ios' or 'android'
const native = Capacitor.isNativePlatform();
```

يُختار محوّل صراحةً عندما تكون للقيمة متطلبات تخزين محددة:

```typescript
await storage.set('theme', 'dark', { storage: 'preferences' });
await storage.set('session_token', token, { storage: 'secure', ttl: 3_600_000 });
```

يختار خيار `storage` محوّلًا مسجلًا. ولا يجعل `preferences` متاحًا في المتصفح. تبقى البدائل الاحتياطية للويب في قائمة `defaultStorages` للشيفرة المشتركة، ويُختبر كل مسار أصلي صريح على جهاز.

## إعدادات المحوّلات الأصلية {#native-adapter-configuration}

يقبل `StrataConfig.adapters.preferences` و`.secure` قيمًا منطقية. ولا يتيح `StorageOptions` على المستوى الأعلى نوافذ مصادقة حيوية ولا مجلدات filesystem لكل استدعاء ولا أسماء ملفات تفضيلات Android. ولقواعد SQLite منفصلة، تُنشأ مثيلات `SqliteAdapter` مختلفة، ويُسجَّل كل منها مع مثيل `Strata` خاص به، ثم تُستدعى `refreshAdapters()`؛ التفاصيل في [مرجع محوّل SQLite](../../api/adapters/capacitor/sqlite.md).

## الاختبار {#testing}

يُستخدم [دليل التحقق على الجهاز](./device-verification.md) على iOS وAndroid معًا. فاختبار المتصفح يجرّب محوّلات الويب والبديل الاحتياطي في الإضافة، لا الدوام الأصلي. وبعد تغيير الشيفرة الأصلية، يُزامَن التطبيق المضيف ويُعاد بناؤه قبل الاختبار.

## انظر أيضًا {#see-also}

- [دليل Android](./android.md)
- [دليل iOS](./ios.md)
- [دليل الويب](./web.md)
- [أمثلة تعدد أماكن التخزين](../../examples/multi-storage.md)
