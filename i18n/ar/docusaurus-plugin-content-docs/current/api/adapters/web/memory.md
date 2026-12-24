---
description: "يحفظ محوّل memory في Strata Storage القيم في Map من JavaScript تفرغ عند إعادة التحميل. يناسب المعاينات والاختبارات وشيفرة الخادم؛ مع حد للحجم عند الحاجة."
---

# محوّل Memory

يحفظ محوّل memory القيم في `Map` من JavaScript. وتختفي قيمه عند إعادة تحميل الصفحة أو العملية. يناسب البيانات التي يمكن إعادة توليدها والمعاينات القصيرة والاختبارات.

## الاستخدام {#use-it}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', { title: 'First pass' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

تسجل `defineStorage()` محوّل memory مع محوّلات المتصفح القياسية. أما المثيل المنشأ يدويًا عبر `new Strata()` فيحتاج إلى تسجيل `MemoryAdapter` قبل الاستخدام.

## ضبط حد {#configure-a-limit}

```typescript
const limitedStorage = defineStorage({
  adapters: { memory: { maxSize: 50 * 1024 * 1024 } },
});
```

`maxSize` هو حد مضبوط بالبايت، وليس حجزًا افتراضيًا ولا سعة مقيسة. والكتابة التي تتجاوزه ترمي خطأ؛ ولا يطرد المحوّل الإدخالات القديمة. وبلا حد مضبوط، تكون ذاكرة heap المتاحة في JavaScript هي الحد العملي.

## مدة الصلاحية والاستعلامات {#expiry-and-queries}

```typescript
await storage.set('report:1', {
  tags: ['important'],
  score: 85,
}, {
  storage: 'memory',
  ttl: 300_000,
});

const matches = await storage.query<{ tags: string[]; score: number }>({
  tags: { $in: ['important'] },
  score: { $gte: 80 },
}, { storage: 'memory' });
```

تطابق `query()` القيمة بعد فك ترميزها، لا بيانات Strata الوصفية الداخلية. وأسماء الحقول في الشرط هي حقول القيمة المخزّنة. المعاملات مذكورة في [واجهة الاستعلام](../../features/query.md).

لإزالة عائلة مفاتيح واحدة فقط، يُستخدم أحد مرشحات `clear` المدعومة:

```typescript
await storage.clear({ storage: 'memory', prefix: 'report:' });
```

قراءة الذاكرة وكتابتها متزامنتان على مستوى المحوّل، ويوفر Strata دوال غير متزامنة أيضًا. ويعتمد الأداء على حجم القيمة والتطبيق المحيط؛ فينبغي قياس الحمل الفعلي بدل افتراض زمن استجابة ثابت.

## القيود {#limits}

- تُفرغ إعادةُ التحميل أو إعادةُ التشغيل المحوّلَ.
- لكل علامة تبويب أو عملية منفصلة خريطة ذاكرة منفصلة.
- لا يملك المحوّل واجهة معاملات ذرية ولا سياسة طرد تلقائي.
- يُستخدم محوّل دائم عندما يجب أن تبقى القيمة بعد إعادة التحميل.
