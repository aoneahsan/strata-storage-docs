---
title: "تسجيل محوّل مخصص"
topics: [adapters, advanced]
description: "كتابة محوّل مخصص لـ Strata Storage: تسجيله على مثيل قبل أول استدعاء، وتنفيذ عقد StorageAdapter، والتحقق منه قبل النشر."
---

# دليل محوّلات التخزين المخصصة

تقبل `Strata.registerAdapter()` كائنًا ينفذ عقد `StorageAdapter`. و**لا** يسجل مُنشئ الفئة أي محوّلات، فيجب أن يحدث التسجيل اليدوي قبل أول عملية.

## تسجيل يدوي {#manual-registration}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();

await storage.set('draft', { title: 'First draft' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

عند تسجيل محوّل آخر بعد التهيئة، تُستدعى `await storage.refreshAdapters()` لربطه وتحديث الاختيار الافتراضي.

## عقد المحوّل {#adapter-contract}

تنفذ `BaseAdapter` السلوك المشترك لـ `clear` و`has` والاستعلام والمراقبة وTTL ودورة الحياة. وتوفر الفئة الفرعية `name` و`capabilities` و`isAvailable` و`initialize` و`get` و`set` و`remove` و`keys`. وتتبادل `get()` و`set()` غلاف `StorageValue<T>` كاملًا، بما فيه الطوابع الزمنية ومدة الصلاحية والوسوم والبيانات الوصفية الاختيارية؛ ولا تفي القيمة المجردة بالعقد.

النوع `StorageType` المنشور اتحاد ثابت من أسماء المحوّلات المدمجة. واسم جديد مثل `'redis'` **ليس آمن الأنواع** مع التعريفين العامين الحاليين `StorageType` و`StorageOptions.storage`. لا ينبغي فرضه على الاتحاد بتحويل النوع وتقديمه على أنه مدعوم. وعند الحاجة إلى محوّل باسم جديد، يُوسَّع أولًا عقد الأنواع ووقت التشغيل في الحزمة؛ فهذا الدليل يوثّق التسجيل للأسماء التي تقبلها الحزمة حاليًا.

## التحقق من الإعدادات {#validation}

يُسجَّل المحوّل على `Strata` جديد، ويُشغَّل `set` → `get` → `remove` → `get`، ثم تُفحص `keys` و`clear` وTTL و`close`. وتُجرى فحوص التوفر والدوام على المنصة المستهدفة. والأسماء المدمجة مذكورة في [مرجع المحوّلات](../../api/adapters/README.md).
