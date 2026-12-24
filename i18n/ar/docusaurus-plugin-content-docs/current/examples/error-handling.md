---
title: "معالجة أخطاء التخزين"
topics: [examples, errors]
description: "معالجة إخفاقات Strata Storage: التقاط كتابة فاشلة، وتجربة المحوّلات الدائمة بالترتيب، والتعافي من أخطاء التشفير بفئات الأخطاء العامة."
---

# معالجة أخطاء التخزين

تعيد `get()` القيمة `null` عندما يكون المفتاح غير موجود. وقد ترفض عملية التخزين مع ذلك لأن المحوّل غير متاح أو القيمة غير صالحة أو الحصة نفدت أو تعذرت قراءة قيمة مشفّرة. ينبغي التقاط الخطأ حيث تستطيع الواجهة عرض إعادة المحاولة أو مسار استرداد.

- [معالجة كتابة فاشلة](#write)
- [تجربة المحوّلات الدائمة بالترتيب](#fallback)
- [إخفاقات التشفير](#encryption)

<a id="write"></a>
## ⚠️ معالجة كتابة فاشلة {#write}

```typescript
import {
  defineStorage,
  QuotaExceededError,
  ValidationError,
} from 'strata-storage';

const storage = defineStorage();

async function saveDraft(title: string): Promise<'saved' | 'retry'> {
  try {
    await storage.set('draft', { title }, { storage: 'indexedDB' });
    return 'saved';
  } catch (error) {
    if (error instanceof QuotaExceededError) {
      // Offer a way to free space or export the draft.
      return 'retry';
    }
    if (error instanceof ValidationError) {
      // Fix the invalid key or value at the call site.
      throw error;
    }
    throw error;
  }
}
```

قراءة `null` ليست خطأ كتابة، ولا ينبغي عرض كتابة فاشلة على أنها حُفظت. ولا تُخزَّن المسودة في الذاكرة إلا إذا كان ضياعها عند إعادة التحميل مقبولًا.

<a id="fallback"></a>
## 🗂️ تجربة المحوّلات الدائمة بالترتيب {#fallback}

يستطيع خيار `storage` سرد محوّلات حسب التوفر، لكن فشل الكتابة بعد الاختيار ليس وعدًا بتجربة المكان التالي. ولمعالجة فشل الكتابة، تُجرَّب المحوّلات واحدًا واحدًا في شيفرة التطبيق:

```typescript
import type { StorageType } from 'strata-storage';

async function saveWithFallback(value: string): Promise<StorageType> {
  const choices: StorageType[] = ['indexedDB', 'localStorage'];
  for (const adapter of choices) {
    try {
      await storage.set('draft', value, { storage: adapter });
      return adapter;
    } catch {
      // Try the next persistent adapter.
    }
  }
  throw new Error('The draft could not be saved in this browser.');
}
```

يُسجَّل المحوّل المعاد إذا كان يجب أن تستهدف القراءات اللاحقة المكان نفسه. وقد يمنع المتصفح المسارين كليهما.

<a id="encryption"></a>
## 🔐 إخفاقات التشفير {#encryption}

تحتاج القراءة المشفّرة إلى كلمة المرور نفسها التي أدخلها المستخدم عند الكتابة. يُضبط التشفير على المثيل قبل استخدام `encrypt: true`؛ التفاصيل في [دليل التشفير](../guides/features/encryption.md). ويتيح `EncryptionError` عرض إعادة إدخال كلمة المرور دون اعتبار القيمة غير موجودة.

لا توجد دالة `StrataConfig.onError` ولا يُرمى `NotFoundError` لمفتاح غائب. يُربط الإبلاغ عن الأخطاء في كتلة catch داخل التطبيق، مع تجنب تسجيل القيمة أو كلمة المرور.
