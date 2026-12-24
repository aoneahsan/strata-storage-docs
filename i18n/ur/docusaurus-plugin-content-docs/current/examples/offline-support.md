---
description: "نیٹ ورک بند ہو تو Strata Storage سے لکھائیاں IndexedDB کی قطار میں رکھیں، پھر idempotency key کے ساتھ بھیجیں تاکہ سرور ہر لکھائی عین ایک بار لاگو کرے۔"
---

# آف لائن سپورٹ کی مثالیں

نیٹ ورک دستیاب نہ ہو تو Strata مقامی ڈرافٹ رکھ سکتا ہے۔ اسے سرور تک بھیجنا ایپ کا اپنا طے کیا ہوا کام ہے: سرور کو idempotency key لینی ہوگی اور کامیاب HTTP اسٹیٹس لوٹانا ہوگا، اس کے بعد ہی کلائنٹ قطار میں سے لکھائی ہٹائے۔

## لکھائیوں کی محدود قطار {#a-bounded-write-outbox}

براؤزر کی یہ مثال قطار کی ہر لکھائی کو IndexedDB میں اس کی اپنی کی پر رکھتی ہے۔ قطار بھیجتے وقت نئی لکھائی آ جائے تو موجودہ قطار نہیں مٹتی۔ `/api/notes` کی جگہ اپنا اینڈ پوائنٹ لکھیں، اور سرور ایسا رکھیں کہ دہرائی گئی `Idempotency-Key` کو وہی کام سمجھے۔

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

`replayNotes()` ایپ کے شروع ہونے اور واپس آنے پر بھی کال کریں۔ `online` ایونٹ صرف کنکشن کے امکان کا اشارہ ہے؛ ریکویسٹ پھر بھی ناکام ہو سکتی ہے۔ جو سرور `Idempotency-Key` سے دہرائی نہ پکڑے، وہ دوبارہ کوشش پر ایک ہی نوٹ دو بار بنا سکتا ہے، اس لیے سرور کی اس شرط کے بغیر یہ طریقہ استعمال نہ کریں۔ دو ٹیبز قطار کی ایک ہی کی ایک ساتھ بھیج سکتے ہوں تو ٹیبز کے درمیان تال میل بھی چاہیے۔

## service worker میں جواب کی کیش {#service-worker-response-cache}

service worker براؤزر کے Cache API سے HTTP جواب کیش کر سکتا ہے۔ Strata کے Cache اڈاپٹر کو `window` چاہیے اور یہ service worker میں نہیں چلتا۔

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

کون سے راستے کیش ہوں، یہ سوچ کر چنیں۔ کیش کیا ہوا جواب پرانا ہو سکتا ہے، اور اس مثال میں پرانے اندراج ہٹانے کا کوئی اصول نہیں ہے۔ Strata کے ڈیٹا کے لیے صفحے کے مطابق اڈاپٹر چنیں اور ری لوڈ کے بعد پڑھ کر جانچیں۔
