---
description: "يحفظ محوّل SQLite في Strata Storage سجلات مفتاح/قيمة في قاعدة بيانات أصلية على iOS وAndroid. لا يتيح SQL الخام؛ وتشمل هذه الصفحة الإعداد والقيود."
---

# محوّل SQLite

يخزّن محوّل Capacitor SQLite الاختياري سجلات Strata من نوع مفتاح/قيمة في قاعدة بيانات SQLite أصلية على iOS وAndroid. وتبقى واجهة Strata العامة قائمة على المفتاح/القيمة: لا تتيح SQL الخام ولا الفهارس ولا معاملات SQL الذرية عبر `storage`.

## التسجيل والتحقق {#register-and-verify}

```typescript
import { defineStorage } from 'strata-storage';
import { SqliteAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({ defaultStorages: ['sqlite'] });
storage.registerAdapter(new SqliteAdapter());
await storage.refreshAdapters();

await storage.set('user:1', { age: 32, city: 'Lahore' }, {
  storage: 'sqlite',
});
const user = await storage.get<{ age: number; city: string }>('user:1', {
  storage: 'sqlite',
});
```

يحتاج ذلك إلى تطبيق Capacitor يعمل على iOS أو Android ومشروع أصلي متزامن. ولا يمكن إثبات قراءة أصلية من علامة تبويب في المتصفح. ينبغي تكرار القراءة بعد إعادة تشغيل التطبيق واتباع [دليل التحقق على الجهاز](../../../guides/platforms/device-verification.md).

## فصل المخازن الأصلية {#separate-native-stores}

يقبل `SqliteAdapter` خياري المُنشئ `database` و`table`. تُستخدم مثيلات منفصلة عندما تحتاج المجالات المختلفة إلى مخازن فعلية مختلفة:

```typescript
const settings = defineStorage({ defaultStorages: ['sqlite'] });
settings.registerAdapter(new SqliteAdapter({
  database: 'settings',
  table: 'preferences',
}));
await settings.refreshAdapters();

await settings.set('theme', 'dark', { storage: 'sqlite' });
```

يُتحقق من معرّفات قاعدة البيانات والجدول. ولا ينبغي تمرير مدخلات المستخدم كما هي في أي من الاسمين. ولا تزال تغييرات التنفيذ الأصلي الخاصة بتعدد المخازن وغلاف القيمة بحاجة إلى مصفوفة أجهزة المشروع قبل الادعاء بجاهزيتها للإنتاج.

## الاستعلام في القيم بعد فك ترميزها {#query-decoded-values}

تفحص `storage.query()` حقول القيمة التي تعيدها `get()`. ولا تستعلم في المفتاح الفعلي ولا في البيانات الوصفية لغلاف Strata ولا في مسار `value.*`:

```typescript
const adultsInLahore = await storage.query<{ age: number; city: string }>({
  age: { $gte: 18 },
  city: 'Lahore',
}, { storage: 'sqlite' });
```

للعثور على المفاتيح بالاسم، تُستخدم `storage.keys(/^user:/, { storage: 'sqlite' })`. وللسجل المعلّق، يُخزَّن `syncStatus` داخل القيمة ويُستعلم عن `{ syncStatus: 'pending' }`. يقرأ الاستعلام عبر Strata السجلات بعد فك ترميزها ويقيّمها؛ وليس استعلام SQL أصليًا مفهرسًا. وإذا احتاج التطبيق إلى استعلامات SQL مفهرسة، تُستخدم واجهة قاعدة بيانات أصلية مباشرة.

## الحجم ومدة الصلاحية {#size-and-expiry}

تعيد `SqliteAdapter.size(true)` في التنفيذ الأصلي تفصيلًا بالبايت للمفاتيح والقيم والبيانات الوصفية. وتعتمد الأرقام على السجلات الفعلية والمنصة. تجعل TTL في Strata القيم المنتهية تُقرأ كأنها غير موجودة، وتستطيع `cleanupExpired()` استرداد مساحتها. ينبغي التحقق من هذه السلوكيات على الجهاز المستهدف قبل الاعتماد عليها.

## حدود المعاملات {#transaction-boundary}

يوفر المحوّل داخليًا دفعة متسلسلة على أساس أفضل جهد؛ وقيمة `capabilities.transactional` هي false. إذا فشلت عملية لاحقة فلن تتراجع كتابة سابقة تم تثبيتها. وعندما يجب أن تنجح عدة عمليات كتابة معًا، ينبغي بناء مسار استرداد على مستوى التطبيق.

يُتابَع النظام الأصلي والعزل ومدة الصلاحية ومسارات الحجم في [التحقق على الجهاز](../../../guides/platforms/device-verification.md). ولا تدّعي هذه الصفحة أي نتيجة على محاكٍ أو جهاز فعلي.
