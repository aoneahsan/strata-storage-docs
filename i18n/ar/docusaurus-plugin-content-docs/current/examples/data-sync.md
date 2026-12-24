---
title: "مزامنة صندوق صادر محلي"
topics: [examples, sync]
description: "وضع كتابات المتصفح في طابور داخل Strata Storage وإعادة إرسالها إلى نقطة نهاية لا يضرها التكرار، مع ما يجب أن يتولاه الخادم: المصادقة والتعارض."
---

# مزامنة صندوق صادر محلي

يستطيع Strata Storage حفظ الكتابات المعلّقة. ولا يوفر خادمًا ولا سياسة تعارض ولا ضمان تسليم. يجب أن يتحقق الخادم من الطلب ومن صلاحية المستخدم، وأن يعامل معرّف العملية المتكرر على أنه الكتابة نفسها.

- [الطابور وإعادة الإرسال](#outbox)
- [حدود الاسترداد](#boundaries)

<a id="outbox"></a>
## 🔄 الطابور وإعادة الإرسال {#outbox}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'draft-sync' });

type PendingDraft = {
  id: string;
  draftId: string;
  title: string;
};

async function queueDraft(draftId: string, title: string): Promise<string> {
  const id = crypto.randomUUID();
  const pending: PendingDraft = { id, draftId, title };
  await storage.set(`outbox:${id}`, pending, { storage: 'indexedDB' });
  return id;
}

async function replayDrafts(): Promise<void> {
  const keys = await storage.keys(/^outbox:/, { storage: 'indexedDB' });

  for (const key of keys) {
    const pending = await storage.get<PendingDraft>(key, {
      storage: 'indexedDB',
    });
    if (!pending) continue;

    try {
      const response = await fetch('/api/drafts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': pending.id,
        },
        body: JSON.stringify({
          draftId: pending.draftId,
          title: pending.title,
        }),
      });
      if (!response.ok) continue;
      await storage.remove(key, { storage: 'indexedDB' });
    } catch {
      // Keep this write for the next retry.
    }
  }
}
```

تمثل `/api/drafts` نقطة نهاية خاصة بالتطبيق وتتطلب المصادقة. ويجب أن تزيل تكرار `Idempotency-Key` ولا تعيد 2xx إلا بعد قبول الكتابة؛ أما رد 4xx/5xx فيُبقي السجل المحلي في الطابور. تُستدعى `replayDrafts()` عند بدء التطبيق واستئنافه وعند احتمال عودة الاتصال. والحدث `online` تلميح، لا دليل على أن الطلب سينجح.

<a id="boundaries"></a>
## ⚠️ حدود الاسترداد {#boundaries}

لكل عملية مفتاح تخزين خاص، فلا تستبدل إعادة الإرسال طابورًا كاملًا ولا تمحو كتابات أُضيفت أثناء الحلقة. ومع ذلك قد تعيد علامتا تبويب إرسال المفتاح نفسه، وقد يحدث انهيار بعد نجاح الخادم وقبل الإزالة المحلية. ويعالج الحالتين خادم لا يضره تكرار الطلب. وللتعديلات المتزامنة على المسودة نفسها، تُحدَّد على الخادم سياسة للمراجعات والتعارض؛ وهذا المثال لا يحلها.

تطابق `query()` حقول القيمة بعد فك ترميزها، لا أسماء المفاتيح الفعلية ولا مسارات `value.*`. وللعثور على الصندوق الصادر تُستخدم `keys(/^outbox:/, { storage: 'indexedDB' })`، مع إبقاء رموز الحساب في الجلسة التي يملكها الخادم لا في هذا المخزن لدى العميل.
