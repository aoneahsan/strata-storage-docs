---
description: "تخزين قيم منظمة أكبر في IndexedDB بالمتصفح مع محوّل indexedDB في Strata Storage: الإعداد، وعمليات المفتاح/القيمة المدعومة، والقيود."
---

# محوّل IndexedDB

تخزين بيانات مفتاح/قيمة منظمة في قاعدة بيانات IndexedDB بالمتصفح.

## الإعداد {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: {
    indexedDB: { dbName: 'MyAppDB', version: 1 },
  },
});

await storage.set('draft:123', { title: 'First draft' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

يقبل `StrataConfig.adapters.indexedDB` الخيارين `dbName` و`version`. ويدير المحوّل بنية المخزن. ولا يقبل مخططًا مخصصًا لمخزن الكائنات ولا دالة استدعاء للترقية ولا دالة `onBlocked`.

## عمليات المفتاح/القيمة {#key-value-operations}

```typescript
await storage.set('draft:124', { title: 'Second draft' }, {
  storage: 'indexedDB',
  ttl: 86_400_000,
});

const draftKeys = await storage.keys(/^draft:/, {
  storage: 'indexedDB',
});

for (const key of draftKeys) {
  const value = await storage.get(key, { storage: 'indexedDB' });
  // Use the value in your application.
}
```

لا يتيح مثيل `Strata` دالة `transaction()`. ولا تشكل استدعاءات `set()` المتتابعة مجموعة ذرية. للتحديثات الذرية عبر عدة سجلات، أو الفهارس المخصصة، أو أحداث الترقية المحجوبة، تُستخدم واجهة IndexedDB في المتصفح مباشرة.

يتحكم المتصفح في حصص IndexedDB وقرارات التخزين الدائم. وتستطيع التطبيقات فحص `navigator.storage.estimate()` وطلب الدوام عبر `navigator.storage.persist()` حيث يكون مدعومًا.

## انظر أيضًا {#see-also}

- [محوّلات التخزين](../README.md)
- [دليل الاستعلام](../../../guides/features/queries.md)
- [أمثلة تعدد أماكن التخزين](../../../examples/multi-storage.md)
