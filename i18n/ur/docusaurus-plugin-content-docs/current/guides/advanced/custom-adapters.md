---
title: "کسٹم اڈاپٹر رجسٹر کرنا"
topics: [adapters, advanced]
description: "Strata Storage کے لیے اپنا اڈاپٹر لکھیں: پہلی کال سے پہلے اسے انسٹنس پر رجسٹر کریں، StorageAdapter کی شرائط پوری کریں، اور ریلیز سے پہلے جانچیں۔"
---

# کسٹم اسٹوریج اڈاپٹرز گائیڈ

`Strata.registerAdapter()` ایسا آبجیکٹ لیتا ہے جو `StorageAdapter` کی شرائط پوری کرے۔ کلاس کا کنسٹرکٹر کوئی اڈاپٹر رجسٹر **نہیں** کرتا، اس لیے پہلے کام سے پہلے خود رجسٹر کرنا ضروری ہے۔

## خود رجسٹر کرنا {#manual-registration}

```typescript
import { Strata, MemoryAdapter } from 'strata-storage';

const storage = new Strata({ defaultStorages: ['memory'] });
storage.registerAdapter(new MemoryAdapter());
await storage.initialize();

await storage.set('draft', { title: 'First draft' }, { storage: 'memory' });
const draft = await storage.get<{ title: string }>('draft', {
  storage: 'memory',
});
```

انسٹنس شروع ہو جانے کے بعد کوئی اور اڈاپٹر رجسٹر کریں تو اسے جوڑنے اور ڈیفالٹ چناؤ تازہ کرنے کے لیے `await storage.refreshAdapters()` کال کریں۔

## اڈاپٹر کی شرائط {#adapter-contract}

`BaseAdapter` میں `clear`، `has`، کوئری، تبدیلی پر نظر، TTL اور شروع/بند ہونے کا عام رویہ موجود ہے۔ اس سے بنی کلاس `name`، `capabilities`، `isAvailable`، `initialize`، `get`، `set`، `remove` اور `keys` دیتی ہے۔ `get()` اور `set()` پورا `StorageValue<T>` ریپر لیتے دیتے ہیں، جس میں ٹائم اسٹیمپس اور اختیاری میعاد، ٹیگز اور میٹا ڈیٹا ہوتے ہیں؛ سادہ ویلیو اس شرط پر پوری نہیں اترتی۔

شائع شدہ `StorageType` ساتھ آنے والے اڈاپٹرز کے ناموں کا مقررہ union ہے۔ `'redis'` جیسا کوئی نیا نام موجودہ عوامی `StorageType` اور `StorageOptions.storage` کے ساتھ **ٹائپ کے لحاظ سے محفوظ نہیں** ہے۔ اسے cast کر کے union میں نہ ڈالیں اور سپورٹ شدہ نہ بتائیں۔ نئے نام کا اڈاپٹر چاہیے تو پہلے پیکیج کی ٹائپ اور رن ٹائم کی شرائط بڑھائیں؛ یہ گائیڈ انہی ناموں کو رجسٹر کرنا بتاتی ہے جو پیکیج ابھی قبول کرتا ہے۔

## جانچ {#validation}

اڈاپٹر کو نئے `Strata` پر رجسٹر کریں، `set` ← `get` ← `remove` ← `get` چلائیں، پھر `keys`، `clear`، TTL اور `close` جانچیں۔ دستیابی اور ڈیٹا کے برقرار رہنے کی جانچ مطلوبہ پلیٹ فارم پر کریں۔ ساتھ آنے والے نام [اڈاپٹرز کے حوالے](../../api/adapters/README.md) میں ہیں۔
