---
description: "Strata Storage کے indexedDB اڈاپٹر سے بڑی، ساخت والی ویلیوز براؤزر کے IndexedDB میں رکھیں: سیٹ اپ، اس میں چلنے والے کی/ویلیو کے کام اور حدود۔"
---

# IndexedDB اڈاپٹر

ساخت والا کی/ویلیو ڈیٹا براؤزر کے IndexedDB ڈیٹابیس میں رکھیں۔

## سیٹ اپ {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: {
    indexedDB: { dbName: 'MyAppDB', version: 1 },
  },
});

await storage.set('draft:123', { title: 'First draft' }, {
  storage: 'indexedDB',
});
const draft = await storage.get<{ title: string }>('draft:123', {
  storage: 'indexedDB',
});
```

`StrataConfig.adapters.indexedDB` میں `dbName` اور `version` دیے جا سکتے ہیں۔ اسٹور کی بناوٹ اڈاپٹر خود سنبھالتا ہے۔ اس میں اپنا object-store اسکیما، اپ گریڈ کا کال بیک یا `onBlocked` کال بیک نہیں دیا جا سکتا۔

## کی/ویلیو کے کام {#key-value-operations}

```typescript
await storage.set('draft:124', { title: 'Second draft' }, {
  storage: 'indexedDB',
  ttl: 86_400_000,
});

const draftKeys = await storage.keys(/^draft:/, {
  storage: 'indexedDB',
});

for (const key of draftKeys) {
  const value = await storage.get(key, { storage: 'indexedDB' });
  // Use the value in your application.
}
```

`Strata` انسٹنس میں `transaction()` میتھڈ نہیں ہے۔ ایک کے بعد ایک کی گئی `set()` کالز مل کر ایک اٹوٹ گروپ نہیں بناتیں۔ کئی ریکارڈز ایک ساتھ بدلنے، اپنے انڈیکس بنانے یا رکے ہوئے اپ گریڈ کے ایونٹس کے لیے براؤزر کا IndexedDB API براہِ راست استعمال کریں۔

IndexedDB کا کوٹہ اور مستقل اسٹوریج کا فیصلہ براؤزر کے ہاتھ میں ہے۔ جہاں سپورٹ ہو، وہاں ایپس `navigator.storage.estimate()` سے حالت دیکھ سکتی ہیں اور `navigator.storage.persist()` سے مستقل اسٹوریج مانگ سکتی ہیں۔

## یہ بھی دیکھیں {#see-also}

- [اسٹوریج اڈاپٹرز](../README.md)
- [کوئری گائیڈ](../../../guides/features/queries.md)
- [کئی اسٹوریجز کی مثالیں](../../../examples/multi-storage.md)
