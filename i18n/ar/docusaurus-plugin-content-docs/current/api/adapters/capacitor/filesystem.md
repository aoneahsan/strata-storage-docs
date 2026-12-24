---
description: "يحفظ محوّل filesystem في Strata Storage القيم كملفات أصلية على iOS وAndroid عبر Capacitor: الإعداد والقدرات ومرجع دوال المحوّل."
---

# محوّل Filesystem

تخزين في نظام الملفات الأصلي على iOS وAndroid عبر Capacitor.

> **v2.6.0:** أصبح لدى `FilesystemAdapter` تنفيذ أصلي حقيقي على iOS وAndroid. تعيد `isAvailable()` القيمة `true` على المنصتين. لم يكن للإصدارات السابقة تنفيذ أصلي، وكان المحوّل غير متاح فعليًا على الجهاز.
>
> **بانتظار التحقق على الجهاز:** الشيفرة الأصلية مكتملة وخضعت لمراجعة. ويُتابَع اعتمادها على المحاكي والجهاز الحقيقي في [`docs/guides/platforms/device-verification.md`](../../../guides/platforms/device-verification.md).

## نظرة عامة {#overview}

يُخزَّن كل مفتاح في ملف JSON واحد داخل مجلد فرعي مخصص في منطقة التخزين المعزولة للتطبيق:

- **iOS:** ‏`<NSDocumentsDirectory>/strata_storage/<sanitised-key>.json`
- **Android:** ‏`<Context.getFilesDir()>/strata_storage/<sanitised-key>.json`

محتوى الملف هو غلاف `StorageValue` الكامل بصيغة JSON، فتبقى TTL والوسوم والبيانات الوصفية بعد الكتابة ثم القراءة. تمر عمليات الكتابة بخطوة تجهيز تضمن الاستبدال دفعة واحدة: تُكتب القيمة في ملف مؤقت داخل مجلد فرعي محجوز هو `strata_storage/.strata-staging/`، ثم يُعاد تسميته إلى مكانه. صُمم ذلك لتجنب استبدال قيمة مخزّنة بكتابة ناقصة؛ ولا يزال مسار الانهيار بحاجة إلى التحقق على الجهاز المشار إليه أعلاه.

على منصة الويب (دون Capacitor) تعيد `isAvailable()` القيمة `false` وتُوجَّه كل الاستدعاءات إلى البديل الاحتياطي في الذاكرة.

### القدرات {#capabilities}

| الميزة | الدعم |
|---------|---------|
| الدوام | ✅ نعم (نظام ملفات معزول للتطبيق) |
| التزامن | ❌ لا (إدخال/إخراج غير متزامن) |
| قابلية المراقبة | ✅ نعم |
| قابلية البحث | ✅ محدودة (مسح بادئة المفتاح) |
| قابلية السرد (`keys()`) | ✅ نعم |
| السعة | تحدها مساحة تخزين التطبيق المتاحة على الجهاز |
| الأداء | سرعة إدخال/إخراج الملفات (متغيرة؛ أبطأ من SQLite مع مفاتيح صغيرة كثيرة) |
| دعم TTL | ✅ نعم (تُخزَّن في غلاف القيمة) |
| دعم الدفعات | ✅ نعم |
| دعم المعاملات | ❌ لا |
| `size(true)` | ✅ نعم (v2.6.0+) |

## الاستخدام {#usage}

```typescript
import { defineStorage } from 'strata-storage';
import { FilesystemAdapter } from 'strata-storage/capacitor';

const storage = defineStorage({
  defaultStorages: ['filesystem'],
});
storage.registerAdapter(new FilesystemAdapter());
await storage.refreshAdapters();

// Write a value
await storage.set('report_q1', { lines: 42, status: 'final' }, {
  storage: 'filesystem',
});

// Read it back
const report = await storage.get<{ lines: number; status: string }>('report_q1', {
  storage: 'filesystem',
});
console.log(report?.lines);  // 42
```

## مرجع API {#api-reference}

تتبع كل الدوال عقد `BaseAdapter` القياسي. وفيما يلي السلوكيات الخاصة بهذا المحوّل.

### `isAvailable(): Promise<boolean>` {#isavailable-promiseboolean}

تعيد `true` عند العمل داخل تطبيق Capacitor على iOS أو Android. وتعيد `false` في المتصفح.

```typescript
const fsAdapter = new FilesystemAdapter();
const available = await fsAdapter.isAvailable();
// true on device, false in browser
```

### `get<T>(key: string): Promise<StorageValue<T> | null>` {#gettkey-string-promisestoragevaluet--null}

تقرأ `strata_storage/<sanitised-key>.json` وتعيد بناء غلاف `StorageValue<T>` المخزّن. تعيد `null` عندما لا يوجد الملف. وتعيد `null` أيضًا (كأن القيمة غير موجودة) عندما لا يكون محتوى الملف JSON صالحًا؛ فالملفات القديمة التالفة لا ترمي خطأ.

### `set<T>(key: string, value: StorageValue<T>): Promise<void>` {#settkey-string-value-storagevaluet-promisevoid}

تحوّل `value` إلى JSON وتكتبها عبر إعادة تسمية دفعة واحدة:

1. الكتابة إلى `strata_storage/.strata-staging/<sanitised-key>.tmp`
2. إعادة التسمية إلى `strata_storage/<sanitised-key>.json`

يمنع ذلك ظهور ملفات ناقصة إذا انقطعت العملية.

### `remove(key: string): Promise<void>` {#removekey-string-promisevoid}

تحذف `strata_storage/<sanitised-key>.json`. ولا تفعل شيئًا إذا لم يكن الملف موجودًا.

### `clear(): Promise<void>` {#clear-promisevoid}

تحذف كل ملف `.json` في `strata_storage/`. وتزيل أيضًا الملفات في مجلد التجهيز الفرعي. ولا تحذف المجلد نفسه.

### `keys(pattern?: string): Promise<string[]>` {#keyspattern-string-promisestring}

تسرد `strata_storage/`، وتعكس تنقية اسم كل ملف `.json`، وتعيد نصوص المفاتيح الأصلية. ولا تدخل الملفات المؤقتة في `.strata-staging/` هذه القائمة أبدًا؛ فالمفتاح الذي يشبه اسمه ملفًا مؤقتًا (مثل `"backup.tmp"`) يُخزَّن بأمان وتعيده `keys()`.

إذا مُرر `pattern`، تُصفّى المصفوفة المعادة حسب البادئة أو نمط glob.

### `size(detailed?: boolean): Promise<StorageSize>` {#sizedetailed-boolean-promisestoragesize}

تجمع أحجام كل ملفات `.json` في `strata_storage/` بالبايت.

```typescript
// Basic size
const basic = await fsAdapter.size();
// { total: 4096, count: 12 }

// Detailed breakdown (v2.6.0+)
const detail = await fsAdapter.size(true);
// {
//   total: 4096,
//   count: 12,
//   detailed: { keys: 240, values: 3600, metadata: 256 }
// }
```

`detailed.keys` هو مجموع بايتات كل نصوص المفاتيح، و`detailed.values` مجموع بايتات القيم بعد تحويلها، ويغطي `detailed.metadata` الطوابع الزمنية والوسوم وحقول البيانات الوصفية.

## الإعدادات {#configuration}

لا يقبل `FilesystemAdapter` حاليًا أي خيارات في المُنشئ. اسم المجلد الفرعي للتخزين (`strata_storage`) ومجلد التجهيز (`strata_storage/.strata-staging`) ثابتان.

```typescript
// No options — just instantiate
const fsAdapter = new FilesystemAdapter();
```

## ملاحظات المنصات {#platform-notes}

### iOS {#ios}

توضع الملفات في `NSDocumentsDirectory` الخاص بالتطبيق، فتدخل في نسخ iCloud الاحتياطية افتراضيًا. عند تخزين بيانات كبيرة أو يمكن إعادة بنائها (ذاكرات مؤقتة أو بيانات مشتقة)، ينبغي استثناء الملفات من النسخ الاحتياطي بضبط قيمة المورد `NSURLIsExcludedFromBackupKey` على المجلد؛ لا يفعل المحوّل ذلك تلقائيًا.

### Android {#android}

توضع الملفات في `Context.getFilesDir()`، وهي منطقة التخزين الخاصة الداخلية للتطبيق. لا يلزم أي إذن لنظام الملفات (لا `READ_EXTERNAL_STORAGE` ولا `WRITE_EXTERNAL_STORAGE`).

يخزّن محوّل Filesystem القيم بصيغة JSON عادية بلا تشفير خاص به. للبيانات الحساسة يُستخدم [محوّل Secure](./secure.md)، الذي يشفّر كل إدخال بمفتاح محفوظ في Android Keystore.

## حالات الاستخدام {#use-cases}

### حفظ المستندات الكبيرة {#persisting-large-documents}

يكون محوّل Filesystem عمليًا أكثر ما يكون للقيم الأكبر من أن توضع في Preferences (المخصص للقيم الصغيرة) أو التي تقابل ملفًا واحدًا بطبيعتها، مثل ردود API المخزّنة مؤقتًا أو المسودات التي يكتبها المستخدم أو التقارير المصدّرة.

```typescript
async function cacheApiResponse(endpoint: string, data: unknown) {
  // Use a hash of the endpoint as the key to avoid filesystem-illegal chars
  const key = `cache_${btoa(endpoint).replace(/[^A-Za-z0-9]/g, '_')}`;

  await storage.set(key, data, {
    storage: 'filesystem',
    ttl: 3_600_000, // 1 hour
  });
}
```

### مخزن مستندات دون اتصال {#offline-document-store}

```typescript
class DocumentStore {
  async save(id: string, content: string) {
    await storage.set(`doc_${id}`, { content, savedAt: Date.now() }, {
      storage: 'filesystem',
    });
  }

  async list(): Promise<string[]> {
    const keys = await storage.keys(undefined, { storage: 'filesystem' });
    return keys.filter(k => k.startsWith('doc_')).map(k => k.slice(4));
  }
}
```

## القيود {#limitations}

- **لا تسلسل للمجلدات الفرعية**: توجد كل الملفات في مجلد `strata_storage/` مسطح. تُستبدل الشرطات المائلة في أسماء المفاتيح بشرطات سفلية؛ ولا توجد مجلدات متداخلة لكل مفتاح.
- **لا معاملات**: بخلاف SQLite، قد تتسابق عمليات الكتابة المتزامنة على المفتاح نفسه. ينبغي استخدام المحوّل من سياق تنفيذ واحد في كل مرة أو إضافة قفل خاص.
- **أبطأ من SQLite مع مفاتيح صغيرة كثيرة**: يحتاج كل مفتاح إلى عملية إدخال/إخراج ملف مستقلة. ولقراءة قيم صغيرة وكتابتها بكثرة، يفضَّل [محوّل SQLite](./sqlite.md).
- **غير متاح في المتصفح**: تعيد `isAvailable()` القيمة `false` خارج بيئة تشغيل Capacitor.

## انظر أيضًا {#see-also}

- [نظرة عامة على محوّلات التخزين](../README.md)
- [محوّل SQLite](./sqlite.md): خيار أفضل لأزواج مفتاح وقيمة صغيرة وكثيرة
- [دليل المنصة: iOS](../../../guides/platforms/ios.md)
- [دليل المنصة: Android](../../../guides/platforms/android.md)
- [دليل التحقق على الجهاز](../../../guides/platforms/device-verification.md)
