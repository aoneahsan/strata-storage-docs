---
title: "قياس عمل التخزين"
topics: [examples, performance]
description: "قياس كلفة القراءة والكتابة والاستعلام المحلي في Strata Storage داخل التطبيق نفسه، بعينة محدودة لكل محوّل وجهاز، لا بقياس أجراه طرف آخر."
---

# قياس عمل التخزين

تعتمد سرعة التخزين على المحوّل والمتصفح أو الجهاز وحجم القيمة وبقية التطبيق. ينبغي قياس الكتابة ثم القراءة كما يستخدمهما التطبيق فعلًا. وليس في واجهة Strata دالة `setMany()` ولا إعداد `indexedDB.indexes`.

- [قياس عينة محدودة](#measure)
- [اختيار مسار التخزين](#path)
- [كلفة الاستعلام](#query)

<a id="measure"></a>
## ⏱️ قياس عينة محدودة {#measure}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const samples = Array.from({ length: 20 }, (_, index) => ({
  id: index,
  title: `Draft ${index}`,
}));

const started = performance.now();
for (const item of samples) {
  await storage.set(`draft:${item.id}`, item, { storage: 'indexedDB' });
}
const writeMilliseconds = performance.now() - started;

const readStarted = performance.now();
const first = await storage.get<{ id: number; title: string }>(
  'draft:0', { storage: 'indexedDB' },
);
const readMilliseconds = performance.now() - readStarted;
```

يُشغَّل هذا في كل متصفح مستهدف بقيم ممثلة. و`writeMilliseconds` و`readMilliseconds` قياسان لذلك التشغيل، لا ادعاء سرعة للحزمة كلها. وتُنظَّف مفاتيح العينة عند انتهاء القياس.

<a id="path"></a>
## 🗂️ اختيار مسار التخزين {#path}

تفقد `memory` القيم عند إعادة التحميل. وتكتب `localStorage` بشكل متزامن في المتصفح. و`indexedDB` مكان تخزين غير متزامن في المتصفح. يُحدَّد المحوّل صراحةً عندما يهم دوام البيانات:

```typescript
await storage.set('preview', { open: true }, { storage: 'memory' });
await storage.set('draft', { title: 'Working copy' }, {
  storage: 'indexedDB',
});
```

الضغط اختياري. لا يعمل إلا عندما يكون المثيل مضبوطًا له، وقد يُبقي القيمة بلا ضغط إذا كان الناتج لن يصغر:

```typescript
const compressedStorage = defineStorage({
  compression: { enabled: true, threshold: 1024 },
});
const articleText = 'A representative paragraph. '.repeat(100);
await compressedStorage.set('article', articleText, {
  storage: 'indexedDB',
  compress: true,
});
```

يُستبدل `articleText` النموذجي بقيمة من التطبيق. وتُقارن كتابة وقراءة ممثلتان مع الضغط ومن دونه قبل تفعيله لحمل عمل ما.

<a id="query"></a>
## 🔎 كلفة الاستعلام {#query}

تمسح `storage.query()` مفاتيح المحوّل المختار وتفك ترميز كل قيمة قبل المطابقة. ولا يتيح Strata فهارس IndexedDB ولا فهارس SQL عبر واجهة المفتاح/القيمة. لمجموعات البيانات الكبيرة أو المشتركة يُستخدم استعلام على الخادم؛ وتبقى الاستعلامات المحلية محدودة وتُقاس على الجهاز المستهدف.
