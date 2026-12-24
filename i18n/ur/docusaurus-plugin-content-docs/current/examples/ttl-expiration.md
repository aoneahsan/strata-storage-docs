---
title: "مقامی ویلیوز کی میعاد"
topics: [examples, ttl]
description: "Strata Storage میں میعاد کی مثالیں: نسبتی اور مقررہ TTL، کھسکتی میعاد، اور کی کی میعاد دیکھنا یا بدلنا؛ یہ میعاد سرور کے سیشن کا اصول نہیں ہے۔"
---

# مقامی ویلیوز کی میعاد

TTL محفوظ ویلیو کو ختم ہونے کا وقت دیتا ہے۔ اس وقت کے بعد Strata `null` لوٹاتا ہے اور میعاد ختم ہو چکے ریکارڈز اڈاپٹرز سے صاف کر سکتا ہے۔ یہ میعاد مقامی کیش کا اصول ہے، سرور کے سیشن یا رسائی کی حد نہیں۔

- [نسبتی اور مقررہ میعاد](#expiry)
- [کھسکتی میعاد](#sliding)
- [میعاد دیکھنا اور بدلنا](#inspect)

<a id="expiry"></a>
## ⏱️ نسبتی اور مقررہ میعاد {#expiry}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const options = { storage: 'memory' as const };

await storage.set('preview', { title: 'Working copy' }, {
  ...options,
  ttl: 5 * 60 * 1000,
});

await storage.set('event-data', { count: 3 }, {
  ...options,
  expireAt: Date.now() + 60 * 60 * 1000,
});

const preview = await storage.get<{ title: string }>('preview', options);
// After its expiry, preview is null.
```

`ttl` لکھنے کے وقت سے ملی سیکنڈ میں مدت ہے۔ `expireAt` آنے والے وقت کی `Date` ہے یا epoch ملی سیکنڈ کا ٹائم اسٹیمپ۔ گزرا ہوا `expireAt` آگے کی میعاد نہیں بناتا؛ مثال کو اگلے سال بھی چلنا ہو تو نسبتی وقت لکھیں۔

<a id="sliding"></a>
## 🔄 کھسکتی میعاد {#sliding}

```typescript
const slidingStorage = defineStorage({
  defaultStorages: ['memory'],
  ttl: {
    defaultTTL: 30 * 60 * 1000,
    slidingTTL: true,
  },
});

await slidingStorage.set('draft', 'In progress', {
  storage: 'memory',
});
const draft = await slidingStorage.get<string>('draft', {
  storage: 'memory',
});
```

`slidingTTL` آن ہو اور `defaultTTL` کنفیگر ہو تو ایسی ویلیو کا ہر کامیاب ریڈ، جس کی میعاد ختم نہ ہوئی ہو، میعاد نئے سرے سے شروع کرتا ہے۔ صرف لکھتے وقت `sliding: true` دینے سے وہ مدت نہیں ملتی جو بعد کے ریڈ کو میعاد بڑھانے کے لیے چاہیے۔

<a id="inspect"></a>
## 🔎 میعاد دیکھنا اور بدلنا {#inspect}

```typescript
const remainingMs = await storage.getTTL('preview', options);
const soon = await storage.getExpiring(10 * 60 * 1000, options);
for (const item of soon) {
  const key = item.key;
  const expiresInMs = item.expiresIn;
  // Use key and expiresInMs in your UI.
}

await storage.extendTTL('preview', 5 * 60 * 1000, options);
await storage.persist('preview', options);
```

جس کی کی میعاد نہ ہو یا جو موجود ہی نہ ہو، اس پر `getTTL()`، `null` لوٹاتا ہے۔ `getExpiring()`، `{ key, expiresIn }` لوٹاتا ہے، `{ key, ttl }` نہیں۔ `extendTTL()` موجودہ میعاد میں وقت جوڑتا ہے؛ `persist()` میعاد ہٹا دیتا ہے، مگر میموری کی ویلیو ری لوڈ پر پھر بھی مٹ جاتی ہے۔ میعاد ختم ہو چکے ریکارڈز فوراً ہٹانے ہوں تو اگلے ریڈ یا مقررہ صفائی کا انتظار کرنے کے بجائے `cleanupExpired(options)` چلائیں۔

کنفیگریشن اور اڈاپٹرز کا رویہ [TTL گائیڈ](../guides/features/ttl.md) میں دیکھیں۔
