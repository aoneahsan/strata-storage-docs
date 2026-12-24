---
title: "اجازت کے بعد اینالیٹکس ایونٹس کی قطار"
topics: [examples, analytics]
description: "اینالیٹکس ایونٹس کی چھوٹی قطار Strata Storage میں رکھیں جب تک آپ کا اینڈ پوائنٹ انہیں لے نہ لے: ایونٹ لکھنا، قطار بھیجنا، پھر مقامی ریکارڈز پر کوئری اور صفائی۔"
---

# اجازت کے بعد اینالیٹکس ایونٹس کی قطار

Strata Storage مقامی کی/ویلیو پرت ہے، اینالیٹکس کی سروس نہیں۔ اس میں ایونٹس کی چھوٹی قطار تب تک رکھی جا سکتی ہے جب تک آپ کا اپنا اینڈ پوائنٹ انہیں قبول نہ کر لے۔ ایونٹس تبھی جمع کریں جب صارف وہ اجازت دے چکا ہو جو آپ کی پروڈکٹ کے لیے ضروری ہے، اور حساس ویلیوز کو ایونٹ کی تفصیل میں نہ ڈالیں۔

- [ایونٹ لکھنا](#record)
- [قطار بھیجنا](#replay)
- [مقامی ریکارڈز پر کوئری اور صفائی](#query)

<a id="record"></a>
## 📝 ایونٹ لکھنا {#record}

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

ایونٹ میں کوئری پیرامیٹرز والا پورا URL نہیں، صرف پاتھ رکھا جاتا ہے۔ 7 دن کا TTL مقامی قطار کی حد طے کرتا ہے؛ جو ایونٹ پہنچنے سے پہلے ختم ہو جائے وہ ضائع ہو جاتا ہے۔ ڈیٹا کتنے عرصے رکھنا ہے، یہ اپنی پروڈکٹ کی پرائیویسی پالیسی اور کام کی ضرورت سے طے کریں۔

<a id="replay"></a>
## 📤 قطار بھیجنا {#replay}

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

`/api/analytics` آپ کا اپنا اینڈ پوائنٹ ہے۔ قبول کرنے سے پہلے اسے ایونٹ جانچنا، اجازت لاگو کرنا اور آپریشن ID سے دہرائے گئے ایونٹس چھانٹنا ہوگا۔ HTTP اسٹیٹس ناکام ہو تو ایونٹ قطار میں ہی رہتا ہے۔ گنتی اور چارٹس کا حساب سرور پر لگائیں؛ کلائنٹ پر مقامی ایونٹس دیکھنے سے تمام صارفین کی تصویر نہیں بنتی۔

<a id="query"></a>
## 🔎 مقامی ریکارڈز پر کوئری اور صفائی {#query}

```typescript
const docsViews = await storage.query<PageEvent>({
  name: 'page_view',
  path: '/docs',
}, { storage: 'indexedDB' });

// When consent is withdrawn, stop tracking and clear this local outbox.
await storage.clear({ storage: 'indexedDB', prefix: 'event:' });
```

`query()`، `name` اور `path` سے ملان کرتا ہے کیونکہ دونوں فیلڈز محفوظ ویلیو میں ہیں۔ نتیجے میں صرف اسی براؤزر کے مقامی ریکارڈز آتے ہیں۔ آپ کی ایپ دوسری سروسز کو بھی ایونٹس بھیجتی ہے تو اجازت واپس لینے کا اثر ان راستوں پر بھی ہونا چاہیے۔
