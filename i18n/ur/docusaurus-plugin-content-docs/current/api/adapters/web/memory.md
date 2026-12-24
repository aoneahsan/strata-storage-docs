---
description: "Strata Storage کا memory اڈاپٹر ویلیوز JavaScript کے Map میں رکھتا ہے، جو ری لوڈ پر خالی ہو جاتا ہے۔ پری ویو، ٹیسٹ اور سرور کوڈ کے لیے؛ ضرورت ہو تو حد مقرر کریں۔"
---

# Memory اڈاپٹر

memory اڈاپٹر ویلیوز کو JavaScript کے `Map` میں رکھتا ہے۔ صفحہ یا پروسیس ری لوڈ ہونے پر وہ مٹ جاتی ہیں۔ اسے ایسے ڈیٹا کے لیے رکھیں جو دوبارہ بن سکے، اور تھوڑی دیر کے پری ویو اور ٹیسٹ کے لیے۔

## استعمال کریں {#use-it}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage();
await storage.set('draft', { title: 'First pass' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

`defineStorage()` براؤزر کے معیاری اڈاپٹرز کے ساتھ memory کو بھی رجسٹر کرتا ہے۔ `new Strata()` سے خود بنائے ہوئے انسٹنس میں استعمال سے پہلے `MemoryAdapter` رجسٹر کرنا ہوتا ہے۔

## حد مقرر کریں {#configure-a-limit}

```typescript
const limitedStorage = defineStorage({
  adapters: { memory: { maxSize: 50 * 1024 * 1024 } },
});
```

`maxSize` آپ کی مقرر کی ہوئی بائٹس کی حد ہے، پہلے سے ملی ہوئی جگہ یا ناپی ہوئی گنجائش نہیں۔ اس سے زیادہ لکھنے پر ایرر آتا ہے؛ اڈاپٹر پرانے اندراج نہیں ہٹاتا۔ حد مقرر نہ ہو تو عملی حد JavaScript کی دستیاب ہیپ میموری ہے۔

## میعاد اور کوئریز {#expiry-and-queries}

```typescript
await storage.set('report:1', {
  tags: ['important'],
  score: 85,
}, {
  storage: 'memory',
  ttl: 300_000,
});

const matches = await storage.query<{ tags: string[]; score: number }>({
  tags: { $in: ['important'] },
  score: { $gte: 80 },
}, { storage: 'memory' });
```

`query()` ڈی کوڈ کی ہوئی ویلیو سے ملان کرتا ہے، Strata کے اندرونی میٹا ڈیٹا سے نہیں۔ شرط میں فیلڈز کے نام آپ کی محفوظ کی ہوئی ویلیو کے فیلڈز ہیں۔ آپریٹرز [کوئری API](../../features/query.md) میں دیکھیں۔

کیز کا صرف ایک گروپ ہٹانا ہو تو `clear` کا کوئی سپورٹ شدہ فلٹر استعمال کریں:

```typescript
await storage.clear({ storage: 'memory', prefix: 'report:' });
```

اڈاپٹر کی سطح پر میموری سے پڑھنا اور لکھنا سنکرونس ہے، اور Strata اے سنکرونس میتھڈز بھی دیتا ہے۔ کارکردگی ویلیو کے سائز اور باقی ایپ پر منحصر ہے؛ کوئی مقررہ وقت فرض کرنے کے بجائے اپنے اصل کام کو ناپیں۔

## حدود {#limits}

- ری لوڈ کرنے یا دوبارہ شروع کرنے پر اڈاپٹر خالی ہو جاتا ہے۔
- الگ ٹیب یا پروسیس کا میموری میپ بھی الگ ہوتا ہے۔
- اڈاپٹر میں نہ ایک ساتھ مکمل ہونے والی ٹرانزیکشن کا API ہے، نہ خود بخود اندراج ہٹانے کا کوئی اصول۔
- ویلیو کو ری لوڈ کے بعد بھی رہنا ہو تو مستقل اڈاپٹر استعمال کریں۔
