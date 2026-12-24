---
title: "طابور لأحداث التحليلات بعد الموافقة"
topics: [examples, analytics]
description: "الاحتفاظ بصندوق صادر صغير لأحداث التحليلات في Strata Storage حتى تقبلها نقطة النهاية: تسجيل حدث، وإعادة إرسال الصندوق، ثم الاستعلام والمسح محليًا."
---

# طابور لأحداث التحليلات بعد الموافقة

Strata Storage طبقة مفتاح/قيمة محلية، وليس مزود تحليلات. ويمكن استخدامه لحفظ صندوق صادر صغير من الأحداث حتى تقبلها نقطة النهاية الخاصة بالتطبيق. لا ينبغي جمع الأحداث إلا بعد أن يعطي المستخدم الموافقة التي يتطلبها المنتج، مع إبقاء القيم الحساسة خارج خصائص الأحداث.

- [تسجيل حدث](#record)
- [إعادة إرسال الصندوق الصادر](#replay)
- [الاستعلام في السجلات المحلية ومسحها](#query)

<a id="record"></a>
## 📝 تسجيل حدث {#record}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({ namespace: 'analytics-example' });

type PageEvent = {
  id: string;
  name: 'page_view';
  path: string;
  occurredAt: number;
};

async function trackPageView(hasConsent: boolean): Promise<void> {
  if (!hasConsent) return;

  const event: PageEvent = {
    id: crypto.randomUUID(),
    name: 'page_view',
    path: window.location.pathname,
    occurredAt: Date.now(),
  };
  await storage.set(`event:${event.id}`, event, {
    storage: 'indexedDB',
    ttl: 7 * 24 * 60 * 60 * 1000,
  });
}
```

يخزّن الحدث مسارًا، لا العنوان الكامل بمعاملات الاستعلام. وتحدّ TTL البالغة 7 أيام من حجم الطابور المحلي؛ والحدث الذي تنتهي صلاحيته قبل التسليم يضيع. تُختار مدة الاحتفاظ وفق سياسة خصوصية المنتج وحاجات التشغيل.

<a id="replay"></a>
## 📤 إعادة إرسال الصندوق الصادر {#replay}

```typescript
async function sendPendingEvents(): Promise<void> {
  const keys = await storage.keys(/^event:/, { storage: 'indexedDB' });

  for (const key of keys) {
    const event = await storage.get<PageEvent>(key, { storage: 'indexedDB' });
    if (!event) continue;

    try {
      const response = await fetch('/api/analytics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': event.id,
        },
        body: JSON.stringify(event),
      });
      if (response.ok) await storage.remove(key, { storage: 'indexedDB' });
    } catch {
      // Keep the event for a later attempt.
    }
  }
}
```

`/api/analytics` هي نقطة النهاية الخاصة بالتطبيق. ويجب أن تتحقق من الحدث وتفرض الموافقة وتزيل تكرار معرّف العملية قبل قبوله. تُبقي حالة HTTP الفاشلة الحدث في الطابور. وتُجمع الأعداد والرسوم البيانية على الخادم؛ فمسح الأحداث المحلية في جهة العميل لا يمكن أن يمثل كل المستخدمين.

<a id="query"></a>
## 🔎 الاستعلام في السجلات المحلية ومسحها {#query}

```typescript
const docsViews = await storage.query<PageEvent>({
  name: 'page_view',
  path: '/docs',
}, { storage: 'indexedDB' });

// When consent is withdrawn, stop tracking and clear this local outbox.
await storage.clear({ storage: 'indexedDB', prefix: 'event:' });
```

تطابق `query()` الحقلين `name` و`path` لأنهما داخل القيمة المخزّنة. والنتيجة هي السجلات المحلية لهذا المتصفح فقط. وإذا كان التطبيق يرسل الأحداث إلى مزودين آخرين أيضًا، فيجب أن يشمل سحب الموافقة تلك المسارات كذلك.
