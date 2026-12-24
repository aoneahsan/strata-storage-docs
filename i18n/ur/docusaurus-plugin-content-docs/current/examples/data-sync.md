---
title: "مقامی قطار سنک کریں"
topics: [examples, sync]
description: "براؤزر کی لکھائیاں Strata Storage کی قطار میں رکھیں اور سرور کے ایسے اینڈ پوائنٹ کو بھیجیں جو دہرائی سنبھال لے؛ ریکوری کی حدود، تصدیق اور ٹکراؤ سرور کے ذمے ہیں۔"
---

# مقامی قطار سنک کریں

Strata Storage باقی رہ جانے والی لکھائیاں رکھ سکتا ہے۔ یہ نہ سرور دیتا ہے، نہ ٹکراؤ حل کرنے کا اصول، نہ پہنچنے کی ضمانت۔ آپ کے سرور کو ریکویسٹ جانچنی ہوگی، صارف کی اجازت دیکھنی ہوگی، اور دہرائی گئی آپریشن ID کو وہی لکھائی سمجھنا ہوگا۔

- [قطار بنانا اور بھیجنا](#outbox)
- [ریکوری کی حدود](#boundaries)

<a id="outbox"></a>
## 🔄 قطار بنانا اور بھیجنا {#outbox}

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

`/api/drafts` آپ کے اپنے، تصدیق والے اینڈ پوائنٹ کی جگہ لکھا ہے۔ اسے `Idempotency-Key` سے دہرائی پکڑنی ہوگی اور 2xx تبھی لوٹانا ہوگا جب وہ لکھائی قبول کر لے؛ 4xx/5xx جواب پر مقامی ریکارڈ قطار میں رہتا ہے۔ `replayDrafts()` ایپ کے شروع ہونے، واپس آنے اور کنکشن بحال ہونے کے امکان پر کال کریں۔ `online` ایونٹ ایک اشارہ ہے، اس بات کا ثبوت نہیں کہ ریکویسٹ کامیاب ہوگی۔

<a id="boundaries"></a>
## ⚠️ ریکوری کی حدود {#boundaries}

ہر آپریشن کی اپنی اسٹوریج کی ہے، اس لیے بھیجتے وقت پوری قطار دوبارہ نہیں لکھی جاتی اور لوپ کے دوران آنے والی لکھائیاں نہیں مٹتیں۔ پھر بھی دو ٹیبز ایک ہی کی بھیج سکتے ہیں، اور سرور پر کامیابی کے بعد، مقامی ریکارڈ ہٹنے سے پہلے، کریش ہو سکتا ہے۔ سرور دہرائی سنبھالتا ہو تو دونوں صورتیں ٹھیک رہتی ہیں۔ ایک ہی ڈرافٹ میں ایک ساتھ تبدیلیوں کے لیے ریویژن اور ٹکراؤ کا اصول سرور پر طے کریں؛ یہ مثال انہیں حل نہیں کرتی۔

`query()` ڈی کوڈ کی ہوئی ویلیو کے فیلڈز سے ملان کرتا ہے، اصل کیز کے ناموں یا `value.*` پاتھ سے نہیں۔ قطار ڈھونڈنے کے لیے `keys(/^outbox:/, { storage: 'indexedDB' })` استعمال کریں، اور اکاؤنٹ کے ٹوکن اس کلائنٹ اسٹور کے بجائے سرور کے سیشن میں رکھیں۔
