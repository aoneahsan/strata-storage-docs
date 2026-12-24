---
description: "Strata Storage کے cache اڈاپٹر سے JSON ویلیوز براؤزر کے Cache Storage میں رکھیں: سیٹ اپ، دستیابی، کیش کے نام، اور ریکویسٹ کیش کرنے سے اس کا فرق۔"
---

# Cache اڈاپٹر

Strata کا کی/ویلیو ڈیٹا براؤزر کے Cache API میں رکھیں۔

## سیٹ اپ {#setup}

```typescript
import { defineStorage } from 'strata-storage';

const storage = defineStorage({
  adapters: { cache: { cacheName: 'myapp-data-v1' } },
});

await storage.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});

const cached = await storage.get<{ items: string[] }>('api:/items', {
  storage: 'cache',
});
```

یہ اڈاپٹر **سٹرنگ کیز اور JSON میں بدلی جا سکنے والی ویلیوز** استعمال کرتا ہے۔ ڈیٹا Cache API کے جوابوں کے اندر JSON بن کر رہتا ہے؛ `storage.get()` سے ملنے والی ویلیو کے طور پر `Request` یا `Response` محفوظ نہیں ہوتا۔ HTTP ریکویسٹ کا ملان یا `Response` آبجیکٹ چاہیے تو براؤزر کا Cache API براہِ راست استعمال کریں۔

## دستیابی اور رویہ {#availability-and-behavior}

موجودہ اڈاپٹر کو `window` اور `window.caches` چاہییں۔ یہ سپورٹ والے براؤزر کے صفحے سے دستیاب ہے، service worker کے گلوبل اسکوپ سے نہیں۔ Cache API کی دستیابی اور اسٹوریج کا کوٹہ براؤزر اور اوریجن پر منحصر ہے۔ ویلیوز کی میعاد Strata کا TTL سنبھالتا ہے؛ میعاد ختم ہو چکی ویلیو پرانے جواب والا متبادل نہیں ہے۔

`StrataConfig.adapters.cache` میں `cacheName` دیا جا سکتا ہے۔ ہر کال کے `StorageOptions` میں Cache API کے ملان والے فلیگز، جیسے `ignoreSearch`، `ignoreMethod` یا `ignoreVary`، نہیں چلتے۔

```typescript
const keys = await storage.keys(/^api:/, { storage: 'cache' });
for (const key of keys) {
  await storage.remove(key, { storage: 'cache' });
}
```

## یہ بھی دیکھیں {#see-also}

- [آف لائن سپورٹ کی مثال](../../../examples/offline-support.md)
- [TTL گائیڈ](../../../guides/features/ttl.md)
