---
title: "کیش کے طریقے"
topics: [cache, ttl, web]
description: "Strata Storage سے ویلیوز کیش کریں: cache-aside ریڈ، TTL سے تازگی، اصل بدلنے پر کیش باطل کرنا، Cache API اڈاپٹر اور پلیٹ فارم کی حدود۔"
---

# Strata Storage سے کیش کرنے کے طریقے

کیش کے اندراج کو ایک کی، تازہ رہنے کی حد، اور اصل ڈیٹا بدلنے پر باطل کرنے کا طریقہ چاہیے۔ Strata Storage کی/ویلیو کے کام اور TTL دیتا ہے؛ کیش کی ہوئی ویلیو کب استعمال کرنا محفوظ ہے، یہ فیصلہ آپ کی ایپ کا ہے۔

## cache-aside کا طریقہ {#cache-aside-pattern}

```typescript
import { defineStorage } from 'strata-storage';

const cache = defineStorage({
  defaultStorages: ['indexedDB', 'localStorage', 'memory'],
});

async function getCached<T>(
  key: string,
  fetchFresh: () => Promise<T>,
  ttl: number,
): Promise<T> {
  const cached = await cache.get<T>(key);
  if (cached !== null) return cached;

  const value = await fetchFresh();
  await cache.set(key, value, { ttl });
  return value;
}
```

`defineStorage()` ویب اڈاپٹرز رجسٹر کرتا ہے۔ `defaultStorages` کا پہلا دستیاب اندراج ڈیفالٹ بنتا ہے۔ میعاد ختم ہو چکی کی پڑھنے پر `null` آتا ہے؛ اگلی ریکویسٹ `fetchFresh` کال کرتی ہے۔

## کیش باطل کرنا {#invalidation}

```typescript
await cache.remove('product:123');

const keys = await cache.keys(/^product:/);
for (const key of keys) {
  await cache.remove(key);
}
```

ایک Strata انسٹنس پر کئی اڈاپٹرز رجسٹر ہوں اور آپ کو عین وہی اسٹوریج چاہیے ہو، تو ہر کال پر `{ storage: 'indexedDB' }` دیں۔ کی کا namespace اور اصل کی کا سابقہ، کیش باطل کرنے کے پیٹرن سے الگ چیزیں ہیں۔

## Cache API اڈاپٹر {#cache-api-adapter}

Strata کا `cache` اڈاپٹر براؤزر کی Cache اسٹوریج کو **سٹرنگ کیز والی، JSON میں بدلی جا سکنے والی ویلیوز** کے لیے استعمال کرتا ہے۔ اس میں براؤزر کے اپنے `Request` یا `Response` آبجیکٹس لکھ کر واپس نہیں پڑھے جا سکتے۔ HTTP ریکویسٹ/جواب کے ملان کے لیے براؤزر کا Cache API براہِ راست استعمال کریں، یا جواب کا متن سیریلائز ہو سکنے والی ویلیو بنا کر Strata میں رکھیں۔

```typescript
await cache.set('api:/items', { items: ['one', 'two'] }, {
  storage: 'cache',
  ttl: 300_000,
});
```

اڈاپٹر ایسے سپورٹ شدہ براؤزر کے صفحے پر دستیاب ہے جس میں `window.caches` ہو؛ موجودہ کوڈ service worker کے گلوبل اسکوپ میں نہیں چلتا۔

## پلیٹ فارم کی حدود {#platform-limits}

یہ پیکیج کلائنٹ کی طرف کی/ویلیو اسٹوریج ہے۔ یہ نہ سرور کی مشترکہ کیش دیتا ہے، نہ Node میں SQLite۔ Capacitor ایپ میں `sqlite` یا `preferences` چننے سے پہلے نیٹو اڈاپٹرز رجسٹر کریں؛ [Capacitor گائیڈ](../platforms/capacitor.md) دیکھیں۔

## یہ بھی دیکھیں {#see-also}

- [TTL گائیڈ](../features/ttl.md)
- [Cache اڈاپٹر](../../api/adapters/web/cache.md)
- [اسٹوریج کا کام ناپیں](../../examples/performance.md)
