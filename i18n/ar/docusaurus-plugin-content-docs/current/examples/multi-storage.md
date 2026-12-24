---
description: "استخدام عدة محوّلات في مثيل Strata Storage واحد: سلسلة بدائل، ومحوّل لكل استدعاء، وتوجيه حسب المنصة، ولماذا لا تُعاد كتابة فاشلة في مكان آخر."
---

# أمثلة تعدد أماكن التخزين

يستطيع مثيل Strata الاختيار من محوّلاته المسجلة. تختار القائمة الافتراضية أول محوّل متاح عند التهيئة؛ ولا يُعاد تلقائيًا في مكان آخر ما فشلت كتابته لاحقًا.

## سلسلة البدائل الاحتياطية {#storage-fallback-chain}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'sessionStorage', 'memory'],
});
await storage.set('draft', { title: 'First pass' });
```

تُستخدم مصفوفة صريحة في العملية عندما يحتاج المستدعي إلى ترتيب توفر خاص به:

```typescript
await storage.set('draft', draft, {
  storage: ['indexedDB', 'localStorage'],
});
```

## عمليات حسب مكان التخزين {#storage-specific-operations}

```typescript
await storage.set('profile', profile, { storage: 'indexedDB' });
await storage.set('tab', 'details', { storage: 'sessionStorage' });
await storage.set('temporary-filter', filter, { storage: 'memory', ttl: 300_000 });
```

يُختار المحوّل وفق عمر القيمة وحصتها. تضيع `memory` عند انتهاء الصفحة؛ وتخص `sessionStorage` علامة تبويب واحدة.

## تخزين يتكيف مع المنصة {#platform-adaptive-storage}

```typescript
import { Capacitor } from '@capacitor/core';
import { defineStorage } from 'strata-storage';
import { registerCapacitorAdapters } from 'strata-storage/capacitor';

const native = Capacitor.isNativePlatform();
const storage = defineStorage({
  defaultStorages: native
    ? ['sqlite', 'preferences', 'memory']
    : ['indexedDB', 'localStorage', 'memory'],
});
if (native) await registerCapacitorAdapters(storage);
```

تحتاج المخازن الأصلية إلى تسجيل المحوّلات والتحقق على الجهاز. وليس `secure` بديلًا احتياطيًا للمتصفح.

## نقل البيانات بين أماكن التخزين {#storage-migration}

```typescript
const keys = await storage.keys(/^draft:/, { storage: 'localStorage' });
for (const key of keys) {
  const value = await storage.get(key, { storage: 'localStorage' });
  if (value === null) continue;
  await storage.set(key, value, { storage: 'indexedDB' });
  const copied = await storage.get(key, { storage: 'indexedDB' });
  if (copied !== null) await storage.remove(key, { storage: 'localStorage' });
}
```

ينبغي اختبار الترحيل على بيانات حقيقية قبل إزالة المفتاح القديم. والقراءة التي لا تعيد null لا تثبت وحدها تساوي الكائنين؛ فيُضاف تحقق خاص بالتطبيق عندما يهم ذلك.

## توزيع الحمل بين أماكن التخزين {#storage-load-balancing}

لا ينقل Strata القيم بين المحوّلات حسب استخدامها الحالي. يُختار المحوّل صراحةً وفق قواعد الحصة والاحتفاظ في التطبيق.

## أسلوب مزامنة التخزين {#storage-sync-strategy}

لإشعارات بين علامات التبويب، يُضبط `sync` ويُشترك في التغييرات. وهذا ليس دمجًا ذريًا للكتابات المتزامنة. التفاصيل في [دليل المزامنة بين علامات التبويب](../guides/features/sync.md).

## التوجيه حسب نوع التخزين {#storage-type-routing}

```typescript
function storageForKey(key: string): 'indexedDB' | 'memory' {
  return key.startsWith('draft:') ? 'indexedDB' : 'memory';
}

await storage.set(key, value, { storage: storageForKey(key) });
```

لا ينبغي توجيه قيمة في المتصفح إلى محوّل أصلي غير مسجل، ولا اعتبار التخزين المحلي مرجع المصادقة بدل الخادم.

## انظر أيضًا {#see-also}

- [محوّلات التخزين](../api/adapters/README.md)
- [دليل الإعدادات](../configuration.md)
