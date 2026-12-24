---
description: "وضع الكتابات في طابور على IndexedDB مع Strata Storage أثناء انقطاع الشبكة، ثم إعادة إرسالها بمفتاح عدم تكرار ليطبق الخادم كل كتابة مرة واحدة فقط."
---

# أمثلة العمل دون اتصال

يستطيع Strata الاحتفاظ بمسودة محلية أثناء غياب الشبكة. أما إرسال تلك المسودة إلى خادم فهو بروتوكول في التطبيق: يجب أن يقبل الخادم مفتاح عدم تكرار ويعيد حالة HTTP ناجحة قبل أن يزيل العميل الكتابة من الطابور.

## صندوق صادر محدود للكتابات {#a-bounded-write-outbox}

يحفظ مثال المتصفح هذا كل كتابة في الطابور تحت مفتاح IndexedDB خاص بها. ولا تستبدل إضافة كتابة جديدة أثناء إعادة الإرسال الطابورَ الحالي. تُستبدل `/api/notes` بنقطة النهاية الخاصة بالتطبيق، ويجب أن يعامل الخادم قيم `Idempotency-Key` المتكررة على أنها العملية نفسها.

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();

type PendingNote = {
  id: string;
  title: string;
};

async function queueNote(title: string): Promise<string> {
  const id = crypto.randomUUID();
  await storage.set(`outbox:${id}`, { id, title } satisfies PendingNote, {
    storage: 'indexedDB',
  });
  return id;
}

async function replayNotes(): Promise<void> {
  const keys = await storage.keys(/^outbox:/, { storage: 'indexedDB' });

  for (const key of keys) {
    const note = await storage.get<PendingNote>(key, { storage: 'indexedDB' });
    if (!note) continue;

    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': note.id,
        },
        body: JSON.stringify({ title: note.title }),
      });
      if (!response.ok) continue;
      await storage.remove(key, { storage: 'indexedDB' });
    } catch {
      // Keep the write for a later retry after a network error.
    }
  }
}

window.addEventListener('online', () => { void replayNotes(); });
```

تُستدعى `replayNotes()` عند بدء التطبيق وعند استئنافه أيضًا. ولا يشير الحدث `online` إلا إلى احتمال وجود اتصال؛ فقد يفشل الطلب مع ذلك. والخادم الذي لا يزيل تكرار `Idempotency-Key` قد ينشئ ملاحظات مكررة بعد إعادة المحاولة، فلا ينبغي استخدام هذا النمط من دون ذلك الالتزام من الخادم. وتحتاج الكتابة من عدة علامات تبويب إلى تنسيق أيضًا إذا أمكن إرسال المفتاح نفسه من علامتين في وقت واحد.

## تخزين الردود مؤقتًا في service worker {#service-worker-response-cache}

يستطيع service worker تخزين ردود HTTP مؤقتًا عبر Cache API في المتصفح. أما محوّل Cache في Strata فيتطلب `window` ولا يعمل في service worker.

```javascript
// In a service worker, for same-origin GET requests you choose to cache.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' ||
      new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open('app-responses-v1');
    const cached = await cache.match(event.request);
    if (cached) return cached;

    const response = await fetch(event.request);
    if (response.ok) await cache.put(event.request, response.clone());
    return response;
  })());
});
```

ينبغي اختيار المسارات القابلة للتخزين المؤقت عن قصد. فقد يكون الرد المخزّن قديمًا، وليس في هذا المثال سياسة طرد. ولبيانات Strata، يُستخدم محوّل يناسب صفحة المتصفح ويُختبر مسار القراءة بعد إعادة التحميل.
