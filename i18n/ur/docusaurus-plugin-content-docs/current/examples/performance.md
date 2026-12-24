---
title: "اسٹوریج کا کام ناپیں"
topics: [examples, performance]
description: "Strata Storage کے ریڈ، رائٹ اور مقامی کوئری کا وقت اپنی ہی ایپ میں ناپیں: ہر اڈاپٹر اور ڈیوائس پر محدود نمونے کے ساتھ، کسی اور کے بینچ مارک سے نہیں۔"
---

# اسٹوریج کا کام ناپیں

اسٹوریج کی رفتار اڈاپٹر، براؤزر یا ڈیوائس، ویلیو کے سائز اور باقی ایپ پر منحصر ہے۔ لکھ کر واپس پڑھنے کا وہی کام ناپیں جو آپ واقعی کرتے ہیں۔ Strata کے API میں نہ `setMany()` کا میتھڈ ہے، نہ `indexedDB.indexes` کی کنفیگریشن۔

- [محدود نمونہ ناپیں](#measure)
- [اسٹوریج کا راستہ چنیں](#path)
- [کوئری کا خرچ](#query)

<a id="measure"></a>
## ⏱️ محدود نمونہ ناپیں {#measure}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
const samples = Array.from({ length: 20 }, (_, index) => ({
  id: index,
  title: `Draft ${index}`,
}));

const started = performance.now();
for (const item of samples) {
  await storage.set(`draft:${item.id}`, item, { storage: 'indexedDB' });
}
const writeMilliseconds = performance.now() - started;

const readStarted = performance.now();
const first = await storage.get<{ id: number; title: string }>(
  'draft:0', { storage: 'indexedDB' },
);
const readMilliseconds = performance.now() - readStarted;
```

اسے ہر مطلوبہ براؤزر میں اصل جیسی ویلیوز کے ساتھ چلائیں۔ `writeMilliseconds` اور `readMilliseconds` اسی ایک بار کی پیمائش ہیں، پورے پیکیج کی رفتار کا دعویٰ نہیں۔ پیمائش ختم ہونے پر نمونے کی کیز صاف کر دیں۔

<a id="path"></a>
## 🗂️ اسٹوریج کا راستہ چنیں {#path}

`memory` کی ویلیوز ری لوڈ پر مٹ جاتی ہیں۔ `localStorage` براؤزر میں سنکرونس لکھتا ہے۔ `indexedDB` براؤزر کی اے سنکرونس اسٹوریج ہے۔ ڈیٹا کا برقرار رہنا اہم ہو تو اڈاپٹر کا نام خود دیں:

```typescript
await storage.set('preview', { open: true }, { storage: 'memory' });
await storage.set('draft', { title: 'Working copy' }, {
  storage: 'indexedDB',
});
```

کمپریشن اختیاری ہے۔ یہ تبھی چلتا ہے جب انسٹنس پر کنفیگر ہو، اور نتیجہ چھوٹا نہ ہو تو ویلیو کمپریس کیے بغیر رکھ سکتا ہے:

```typescript
const compressedStorage = defineStorage({
  compression: { enabled: true, threshold: 1024 },
});
const articleText = 'A representative paragraph. '.repeat(100);
await compressedStorage.set('article', articleText, {
  storage: 'indexedDB',
  compress: true,
});
```

نمونے کے `articleText` کی جگہ اپنی ایپ کی ویلیو رکھیں۔ کسی کام کے لیے کمپریشن آن کرنے سے پہلے اصل جیسے رائٹ اور ریڈ کو کمپریشن کے ساتھ اور اس کے بغیر ناپ کر دیکھیں۔

<a id="query"></a>
## 🔎 کوئری کا خرچ {#query}

`storage.query()` چنے ہوئے اڈاپٹر کی کیز ایک ایک کر کے دیکھتا ہے اور ملان سے پہلے ہر ویلیو ڈی کوڈ کرتا ہے۔ Strata اپنے کی/ویلیو API میں IndexedDB یا SQL کے انڈیکس نہیں دیتا۔ ڈیٹا بہت یا مشترکہ ہو تو کوئری سرور پر کریں؛ مقامی کوئری محدود رکھیں اور اسے مطلوبہ ڈیوائس پر ناپیں۔
