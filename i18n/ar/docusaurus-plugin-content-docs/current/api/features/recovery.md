---
description: "استرداد اختياري في Strata Storage لبيانات لا يصح أن تضيع بصمت: مجاميع اختبارية للسلامة، وكتابة متينة، ونسخ مرآتي مع إصلاح عند القراءة، ونسخ احتياطية باللقطات."
---

# الاسترداد والسلامة

## نظرة عامة {#overview}

يتضمن Strata Storage مجموعة ميزات استرداد اختيارية لبيانات لا يصح أن تضيع بصمت: مجاميع اختبارية للسلامة، وكتابة متينة، ونسخ مرآتي مع إصلاح عند القراءة، ولقطات يمكن التحقق من سلامتها. أُضيفت في `2.5.0`. **كل ميزة هنا متوقفة افتراضيًا**؛ فلكل منها كلفة، فلا يُفعَّل إلا ما تحتاجه مجموعة البيانات.

## الميزات {#features}

- **مجاميع السلامة الاختبارية**: تكشف التلف العارض عند القراءة بمجموع FNV-1a سريع.
- **الكتابة المتينة**: قراءة كل كتابة بعد إتمامها والمحاولة من جديد حتى تتأكد.
- **النسخ المرآتي**: نسخ الكتابات إلى محوّلات احتياطية والاسترداد منها (الإصلاح عند القراءة) عند التلف أو غياب القيمة في المكان الأساسي.
- **اللقطات والنسخ الاحتياطي التلقائي**: إنتاج نسخ محمولة يُتحقق منها بمجموع اختباري، وجدولتها.

## مجاميع السلامة الاختبارية {#integrity-checksums}

تُفعَّل بـ `integrity: true` على المثيل، أو لكل استدعاء بـ `{ verify: true }`. يحسب Strata مجموع FNV-1a لكل قيمة مخزّنة ويتحقق منه عند كل قراءة.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ integrity: true });

await storage.set('config', settings);     // checksum stored alongside the value
const config = await storage.get('config'); // verified on read
```

عندما يفشل التحقق من قراءة، يستجيب Strata بهذا الترتيب:

1. إذا كان `mirror` مضبوطًا، يحاول الإصلاح من نسخة مرآتية (انظر أدناه).
2. وإلا، إذا مُرر `{ ignoreCorruption: true }`، يعيد `null`.
3. وإلا، يرمي خطأ محدد النوع هو `IntegrityError`.

```typescript
import { IntegrityError } from 'strata-storage';

try {
  const value = await storage.get('config');
} catch (error) {
  if (error instanceof IntegrityError) {
    // The stored value did not match its checksum.
  }
}

// Or degrade gracefully:
const value = await storage.get('config', { ignoreCorruption: true }); // null if corrupted
```

> **ملاحظة صريحة:** هذه المجاميع هي **FNV-1a، وهي ليست تشفيرية**. تكشف بكلفة قليلة التلف *العارض*: كتابات مبتورة، وبتات مقلوبة، وتخزين ناقص. وهي **لا** تقاوم العبث المتعمد: فالمهاجم القادر على تعديل القيمة يستطيع إعادة حساب المجموع. لمقاومة العبث تُستخدم [ميزة التشفير](../../guides/features/encryption.md).

### دوال مستقلة للمجموع الاختباري {#standalone-checksum-helpers}

دوال المجموع الاختباري مصدَّرة للاستخدام المباشر:

```typescript
import { computeChecksum, verifyChecksum } from 'strata-storage';

const sum = computeChecksum({ a: 1 });          // 8-char hex string
const ok = verifyChecksum({ a: 1 }, sum);        // true
verifyChecksum({ a: 1 }, undefined);             // true — nothing to verify
```

تعيد `verifyChecksum` القيمة `true` عندما لا يُمرر مجموع، فاستدعاؤها آمن دون شروط.

## الكتابة المتينة {#durable-writes}

تُفعَّل بـ `durableWrites: true` على المثيل، أو لكل استدعاء بـ `{ durable: true }`. بعد الكتابة يعيد Strata قراءة القيمة ويقارن المجاميع، ويحاول من جديد عند الاختلاف. وإذا لم يستطع تأكيد الكتابة بعد عدة محاولات، يرمي `StorageError`.

```typescript
const storage = defineStorage({ durableWrites: true });
await storage.set('order', order); // confirmed written, or throws StorageError
```

يضيف ذلك قراءة لكل كتابة. يناسب الكتابات التي يجب ألا تضيع، لا المسارات كثيرة التكرار.

## النسخ المرآتي (الإصلاح عند القراءة) {#mirroring-read-repair}

تنسخ `mirror: [storageType, ...]` كل كتابة وإزالة إلى أنواع التخزين الاحتياطية المذكورة. وعند غياب القيمة في المكان الأساسي أو كشف تلف في فحص السلامة، يسترد Strata القيمة من أول نسخة مرآتية لا تزال سليمة، ويصلح المكان الأساسي في موضعه.

```typescript
const storage = defineStorage({
  defaultStorages: ['localStorage'],
  integrity: true,        // needed for corruption detection
  mirror: ['indexedDB'],  // localStorage is primary; indexedDB is the backup
});

await storage.set('profile', profile); // written to localStorage AND indexedDB
const profile = await storage.get('profile'); // repaired from indexedDB if localStorage is corrupt
```

يجب أن تكون محوّلات النسخ المرآتي مسجلة على المثيل (تشمل محوّلات الويب الافتراضية `localStorage` و`indexedDB`). تُسجَّل إخفاقات النسخ المرآتي لكنها لا تعطل العملية الأساسية أبدًا.

## اللقطات والنسخ الاحتياطي التلقائي {#snapshots--auto-backup}

### snapshot() / restore() {#snapshot--restore}

تصدّر `snapshot()` كل البيانات (مع البيانات الوصفية) في نص محمول يتضمن بيان مجموع اختباري. وتتحقق `restore()` من ذلك المجموع وترمي `IntegrityError` إذا كانت النسخة تالفة. وتقبل `restore()` أيضًا نص `export()` خامًا (بلا بيان).

```typescript
const backup = await storage.snapshot();   // store/download this string
await storage.restore(backup);             // validates checksum, then restores
```

تُستعاد محتويات اللقطة مع أغلفة القيم كاملة، فتبقى TTL والوسوم وأعلام التشفير والمجاميع بعد الاستعادة (بخلاف `import()`، التي تعيد تغليف القيم عبر `set()`).

### نسخ احتياطي تلقائي مجدول {#scheduled-auto-backup}

تجدول `autoBackup` لقطات دورية إلى محوّل متين:

```typescript
const storage = defineStorage({
  autoBackup: {
    interval: 5 * 60_000,   // every 5 minutes
    storage: 'indexedDB',   // where to write the snapshot
    key: '__strata_backup__', // optional, this is the default
  },
});
```

يُلغى المؤقت تلقائيًا عند استدعاء `storage.close()`.

## مرجع الإعدادات {#configuration-reference}

| حقل الإعدادات | خيار لكل استدعاء | الافتراضي | الأثر |
|--------------|-----------------|---------|--------|
| `integrity: boolean` | `verify: boolean` | متوقف | حساب مجموع FNV-1a لكل قيمة والتحقق منه. |
| `durableWrites: boolean` | `durable: boolean` | متوقف | قراءة كل كتابة والتحقق منها، مع إعادة المحاولة عند الاختلاف. |
| `mirror: StorageType[]` | — | لا شيء | نسخ الكتابات والإزالات إلى النسخ الاحتياطية؛ وإصلاح عند القراءة عند التلف أو الغياب. |
| `autoBackup: { interval, storage, key? }` | — | لا شيء | `snapshot()` دورية إلى محوّل متين. |
| — | `ignoreCorruption: boolean` | متوقف | عند فشل فحص السلامة (بعد محاولة الإصلاح من المرآة)، إعادة `null` بدل رمي خطأ. |

## الكلفة والمفاضلات {#cost--trade-offs}

- تضيف السلامة حساب تجزئة صغيرًا لكل قيمة عند القراءة والكتابة.
- تضيف الكتابة المتينة قراءة إضافية لكل كتابة.
- يضاعف النسخ المرآتي كلفة الكتابة بعدد النسخ.
- يحوّل النسخ الاحتياطي التلقائي كل البيانات في كل فترة؛ فينبغي اختيار فترة ومحوّل متين يناسبان حجم البيانات.

تُفعَّل هذه الميزات لكل مجموعة بيانات لا على مستوى المثيل كله، إلا إذا كان الاسترداد حاسمًا للمخزن بأكمله.

## انظر أيضًا {#see-also}

- [واجهة فئة Strata](../core/strata.md): ‏`snapshot()` و`restore()` وإعدادات الاسترداد
- [فئات الأخطاء](../core/errors.md): ‏`IntegrityError` و`StorageError`
- [التشفير](../../guides/features/encryption.md): لمقاومة العبث (المجاميع الاختبارية ليست تشفيرية)
