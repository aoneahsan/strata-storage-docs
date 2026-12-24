---
description: "حفظ إعدادات التطبيق الصغيرة في التفضيلات الأصلية مع Strata Storage: ‏UserDefaults على iOS وSharedPreferences على Android. الإعداد والضبط وفحوص الجهاز."
---

# محوّل Preferences

تخزين إعدادات التطبيق الصغيرة في تفضيلات iOS وAndroid الأصلية عبر Capacitor.

## الإعداد {#setup}

```typescript
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const storage = defineStorage({ namespace: 'myapp' });
await registerCapacitorAdapters(storage);

await storage.set('theme', 'dark', { storage: 'preferences' });
const theme = await storage.get<string>('theme', { storage: 'preferences' });
```

في تطبيق Capacitor أصلي، ينبغي استدعاء `registerCapacitorAdapters` قبل أول عملية تخزين أصلية. وفي المتصفح تعود دالة التسجيل دون تسجيل محوّلات أصلية.

## الإعدادات {#configuration}

يقبل `StrataConfig.adapters.preferences` قيمة منطقية. ولا يتيح خيار App Group أو بادئة مفتاح أو مزامنة iCloud. وللفصل بين مجموعات المفاتيح منطقيًا يُستخدم `namespace` في المثيل.

```typescript
const storage = defineStorage({
  namespace: 'settings',
  defaultStorages: ['preferences', 'memory'],
  adapters: { preferences: true },
});
await registerCapacitorAdapters(storage);
```

للسجلات الأكبر يُستخدم [محوّل SQLite](./sqlite.md) أو [محوّل Filesystem](./filesystem.md). وللقيم الحساسة يُستخدم [محوّل Secure](./secure.md).

## التحقق {#verification}

لا تزال القراءة والكتابة والدوام والتوفر على المستوى الأصلي بحاجة إلى فحوص على أجهزة iOS وAndroid. التفاصيل في [دليل التحقق على الجهاز](../../../guides/platforms/device-verification.md).
