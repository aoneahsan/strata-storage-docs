---
title: "حفظ مسودة نموذج"
topics: [examples, forms]
description: "حفظ مسودة نموذج صغيرة واستعادتها والتخلي عنها مع Strata Storage، وجدولة الحفظ، وإبقاء كلمات المرور وبيانات الدفع خارج مسودات المتصفح."
---

# حفظ مسودة نموذج

تستطيع المسودة المحلية استعادة حقول نصية صغيرة بعد إعادة التحميل. وهي لا ترسل النموذج ولا تحفظ ملفات على خادم. ينبغي إبقاء كلمات المرور وبيانات الدفع وغيرها من الحقول الحساسة خارج مسودات المتصفح.

- [عمليات المسودة](#draft)
- [جدولة الحفظ](#schedule)
- [حدود الاسترداد](#boundary)

<a id="draft"></a>
## 📝 عمليات المسودة {#draft}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'profile-form' });
const draftOptions = { storage: 'localStorage' as const };

type Fields = { displayName: string; bio: string };
type Draft = { fields: Fields; updatedAt: number };

async function saveDraft(fields: Fields): Promise<void> {
  await storage.set('draft', {
    fields,
    updatedAt: Date.now(),
  } satisfies Draft, draftOptions);
}

async function loadDraft(): Promise<Draft | null> {
  return storage.get<Draft>('draft', draftOptions);
}

async function discardDraft(): Promise<void> {
  await storage.remove('draft', draftOptions);
}
```

تُستدعى `loadDraft()` قبل ملء حقول النموذج. وتعني `null` أنه لا توجد مسودة محفوظة. ويجب انتظار `saveDraft()` قبل إخبار المستخدم بأن المسودة حُفظت.

<a id="schedule"></a>
## ⏱️ جدولة الحفظ {#schedule}

```typescript
let saveTimer: ReturnType<typeof setTimeout> | undefined;
let writes: Promise<void> = Promise.resolve();

function scheduleDraftSave(
  fields: Fields,
  onFailure: (error: unknown) => void,
): void {
  clearTimeout(saveTimer);
  const snapshot = { ...fields };
  saveTimer = setTimeout(() => {
    writes = writes.then(() => saveDraft(snapshot)).catch(onFailure);
  }, 500);
}

function stopDraftAutoSave(): void {
  clearTimeout(saveTimer);
}
```

تُستدعى `scheduleDraftSave()` بعد تغيّر حقل، و`stopDraftAutoSave()` عند إغلاق عرض النموذج. يرتب Promise الموضوع في الطابور عمليات الكتابة واحدة تلو الأخرى، فلا ينتهي حفظ أقدم بعد حفظ أحدث. وقد تفشل الكتابة مع ذلك؛ فيبقى النموذج ظاهرًا وتُعرض إعادة المحاولة بدل ادعاء النجاح.

<a id="boundary"></a>
## ⚠️ حدود الاسترداد {#boundary}

تختلف حصة `localStorage` وتوفره حسب المتصفح. ينبغي اختبار الاستعادة بعد إعادة التحميل وبعد كتابة فاشلة. الخادم هو الذي يؤكد إرسال النموذج، ويحتاج رفع الملفات إلى معرّف رفع يصدره الخادم وبروتوكول لإعادة المحاولة؛ فنسبة التقدم المخزّنة لا تستطيع وحدها استئناف نقل البايتات.
